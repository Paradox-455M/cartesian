import {
  defineAlgorithm,
  type ArchInput,
  type ArchState,
  type NodeStatus,
} from "../../engine/types";
import { recorder } from "./recorder";

const SERVICES = [
  { id: "orders", label: "Orders", call: "orders.create", y: 8 },
  { id: "payments", label: "Payments", call: "payments.charge", y: 23 },
  { id: "stock", label: "Stock", call: "stock.reserve", y: 38 },
  { id: "shipping", label: "Shipping", call: "shipping.book", y: 53 },
];

const sagaArch: ArchInput = {
  nodes: [
    { id: "saga", label: "Coordinator", x: 22, y: 30 },
    ...SERVICES.map((s) => ({ id: s.id, label: s.label, x: 78, y: s.y })),
  ],
  links: SERVICES.map((s): [string, string] => ["saga", s.id]),
};

const sagaSource = `def place_order(order):
    orders.create(order)
    payments.charge(order)
    stock.reserve(order)
    shipping.book(order)

def compensate(done):
    for step in reversed(done):
        step.undo()`;

export const saga = defineAlgorithm<{ fail: string }>({
  id: "hld-saga",
  title: "A saga across services",
  blurb: "No single transaction spans four services, so each step has an undo. Make one fail.",
  source: sagaSource,
  fields: [
    {
      key: "fail",
      label: "Step that fails",
      kind: "choice",
      options: [
        { value: "stock", label: "Stock" },
        { value: "payments", label: "Payments" },
        { value: "shipping", label: "Shipping" },
        { value: "none", label: "None" },
      ],
    },
  ],
  defaultInput: { fail: "stock" },
  arch: () => sagaArch,
  trace({ fail }) {
    const { frames, snap } = recorder(sagaSource);
    const done: typeof SERVICES = [];
    const state: Record<string, string> = Object.fromEntries(SERVICES.map((s) => [s.id, "-"]));
    const vars = { completed: 0, undone: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, { arch: { ...arch, notes: { ...state } } });

    step("def place_order", "Each service has its own database.", { status: { saga: "active" } });
    for (const s of SERVICES) {
      if (fail === s.id) {
        state[s.id] = "failed";
        step(s.call, `${s.label} fails.`, { status: { [s.id]: "miss" }, hop: ["saga", s.id] });
        step("def compensate", "Undo the finished steps, newest first.", {
          status: { saga: "active" },
        });
        for (const d of [...done].reverse()) {
          state[d.id] = "undone";
          vars.undone += 1;
          step("step.undo", d.id === "payments" ? "Refund the payment." : `Cancel in ${d.label}.`, {
            status: { [d.id]: "active" },
            hop: ["saga", d.id],
          });
        }
        step(
          "step.undo",
          "The order is cancelled. Others could briefly see the earlier steps: a saga gives up isolation.",
        );
        return frames;
      }
      done.push(s);
      state[s.id] = "done";
      vars.completed += 1;
      step(s.call, `${s.label} commits its own local transaction.`, {
        status: { [s.id]: "hit" },
        hop: ["saga", s.id],
      });
    }
    step("shipping.book", "All four steps committed.", { status: { saga: "hit" } });
    return frames;
  },
});

const outboxArch: ArchInput = {
  nodes: [
    { id: "app", label: "Order service", x: 16, y: 12 },
    { id: "db", label: "Database", x: 52, y: 12, kind: "store" },
    { id: "relay", label: "Relay", x: 52, y: 40 },
    { id: "broker", label: "Broker", x: 86, y: 26, kind: "queue" },
  ],
  links: [
    ["app", "db"],
    ["app", "broker"],
    ["db", "relay"],
    ["relay", "broker"],
  ],
};

const outboxSource = `def create_order_naive(order):
    db.insert(order)
    broker.publish(order)

def create_order_outbox(order):
    with db.transaction():
        db.insert_order(order)
        db.insert_outbox(order)

def relay():
    for event in db.unsent():
        broker.send(event)
        db.mark_sent(event)`;

export const outbox = defineAlgorithm<{ method: string; crash: string }>({
  id: "hld-outbox",
  title: "Saving and publishing together",
  blurb: "An order must be stored and announced. See what a crash between the two does.",
  source: outboxSource,
  fields: [
    {
      key: "method",
      label: "Method",
      kind: "choice",
      options: [
        { value: "naive", label: "Write, then publish" },
        { value: "outbox", label: "Outbox table" },
      ],
    },
    {
      key: "crash",
      label: "Crash",
      kind: "choice",
      options: [
        { value: "between", label: "After saving" },
        { value: "after-send", label: "Relay, after sending" },
        { value: "none", label: "None" },
      ],
    },
  ],
  defaultInput: { method: "naive", crash: "between" },
  arch: () => outboxArch,
  trace({ method, crash }) {
    const { frames, snap } = recorder(outboxSource);
    const vars = { orders: 0, events: 0, unsent: 0 };
    const step = (
      snippet: string,
      note: string,
      status: Record<string, NodeStatus> = {},
      hop?: [string, string],
    ) =>
      snap(snippet, vars, note, {
        arch: {
          status,
          hop,
          notes: { db: `${vars.orders} order(s)`, broker: `${vars.events} event(s)` },
        },
      });

    if (method === "naive") {
      step("def create_order_naive", "Two systems, two separate writes.", { app: "active" });
      vars.orders = 1;
      step("db.insert(order)", "The order is saved.", { db: "active" }, ["app", "db"]);
      if (crash === "between") {
        step(
          "broker.publish",
          "The service crashes before publishing. Nobody will ever hear of this order.",
          { app: "down" },
        );
      } else {
        vars.events = 1;
        step("broker.publish", "The event is published.", { broker: "hit" }, ["app", "broker"]);
      }
      step("broker.publish", `${vars.orders} order, ${vars.events} event.`, {
        broker: vars.events === 1 ? "hit" : "miss",
      });
      return frames;
    }
    step("def create_order_outbox", "Write the order and the event in one database.", {
      app: "active",
    });
    vars.orders = 1;
    vars.unsent = 1;
    step("db.insert_order", "Order row, inside the transaction.", { db: "active" }, ["app", "db"]);
    step(
      "db.insert_outbox",
      "Event row, in the same transaction: both exist or neither does.",
      { db: "active" },
      ["app", "db"],
    );
    if (crash === "between")
      step(
        "db.insert_outbox",
        "The service crashes now. The event is already safe in the database.",
        { app: "down" },
      );
    step("for event in db.unsent", "A separate relay reads unsent events.", { relay: "active" }, [
      "db",
      "relay",
    ]);
    vars.events = 1;
    step("broker.send", "Publish it.", { broker: "active" }, ["relay", "broker"]);
    if (crash === "after-send") {
      step("db.mark_sent", "The relay crashes before marking it sent.", { relay: "down" });
      step(
        "for event in db.unsent",
        "After restarting, the event still looks unsent.",
        { relay: "active" },
        ["db", "relay"],
      );
      vars.events = 2;
      step(
        "broker.send",
        "It is published again. Consumers must ignore duplicates.",
        { broker: "miss" },
        ["relay", "broker"],
      );
    }
    vars.unsent = 0;
    step(
      "db.mark_sent",
      `${vars.orders} order, ${vars.events} event(s): at least once, never zero.`,
      { db: "hit" },
      ["relay", "db"],
    );
    return frames;
  },
});
