import { defineAlgorithm, type ArchInput, type Field } from "../../engine/types";
import { scene } from "./scene";

const fields: Field[] = [
  {
    key: "methods",
    label: "Paid with",
    kind: "text",
    maxLen: 4,
    allowed: /^[cg]*$/,
    hint: "c card, g gift card",
  },
  { key: "amount", label: "Each amount", kind: "number", min: 1, max: 500 },
];

type Input = { methods: string; amount: number };
const defaultInput: Input = { methods: "cgc", amount: 50 };

/** One box per payment, stacked on the right. */
const payments = (methods: string) =>
  [...methods].map((m, i) => ({
    id: `p${i + 1}`,
    label: m === "c" ? "Card" : "GiftCard",
    x: 87,
    y: 8 + i * 15,
  }));

const beforeSource = `class Payment:
    def __init__(self, amount):
        self.amount = amount

    def pay(self):
        return f"paid {self.amount}"

    def refund(self):
        return f"refunded {self.amount}"

class Card(Payment):
    pass

class GiftCard(Payment):
    def refund(self):
        raise RuntimeError("no refunds")

def cancel_order(payments, log):
    for p in payments:
        log.append(p.pay())
    for p in payments:
        log.append(p.refund())`;

const beforeArch = (methods: string): ArchInput => ({
  nodes: [
    { id: "caller", label: "cancel_order", x: 24, y: 28, kind: "client" },
    ...payments(methods),
  ],
  links: [...methods].map((_, i): [string, string] => ["caller", `p${i + 1}`]),
});

export const refundsBefore = defineAlgorithm<Input>({
  id: "lld-refunds-before",
  title: "Before: a subtype that breaks its promise",
  blurb:
    "GiftCard says it is a Payment, but it cannot be refunded. Code that trusts the base class crashes.",
  badges: ["breaks LSP", "breaks ISP"],
  source: beforeSource,
  fields,
  defaultInput,
  arch: ({ methods }) => beforeArch(methods),
  trace({ methods, amount }) {
    const s = scene(beforeSource);
    [...methods].forEach((_, i) => (s.fields[`p${i + 1}`] = `amount = ${amount}`));
    s.step("def cancel_order", "The caller treats every payment the same way.", { on: ["caller"] });
    [...methods].forEach((_, i) => {
      s.output.push(`paid ${amount}`);
      s.step("log.append(p.pay())", "Paying works for every subtype.", {
        call: ["caller", `p${i + 1}`],
        on: [`p${i + 1}`],
      });
    });
    for (let i = 0; i < methods.length; i++) {
      const id = `p${i + 1}`;
      s.step("log.append(p.refund())", "The base class promised that refund() works.", {
        call: ["caller", id],
      });
      if (methods[i] === "g") {
        s.output.push("crash: no refunds");
        s.step(
          "raise RuntimeError",
          "GiftCard cannot keep that promise. Later payments are never refunded.",
          { on: [id] },
        );
        break;
      }
      s.output.push(`refunded ${amount}`);
      s.step('return f"refunded', "A card refunds as promised.", { on: [id] });
    }
    return s.frames;
  },
});

const afterSource = `class Card:
    def __init__(self, amount):
        self.amount = amount

    def pay(self):
        return f"card paid {self.amount}"

    def refund(self):
        return f"card refunded {self.amount}"

class GiftCard:
    def __init__(self, amount):
        self.amount = amount

    def pay(self):
        return f"gift paid {self.amount}"

class Order:
    def __init__(self, notifier):
        self.notifier = notifier
        self.payments = []
        self.refundable = []

    def add_card(self, amount):
        card = Card(amount)
        self.payments.append(card)
        self.refundable.append(card)

    def add_gift(self, amount):
        self.payments.append(GiftCard(amount))

    def pay(self):
        for p in self.payments:
            self.notifier.send(p.pay())

    def cancel(self):
        for p in self.refundable:
            self.notifier.send(p.refund())`;

const afterArch = (methods: string): ArchInput => ({
  nodes: [
    { id: "order", label: "Order", x: 40, y: 28 },
    { id: "notifier", label: "Notifier", x: 11, y: 28, kind: "queue" },
    ...payments(methods),
  ],
  links: [
    ["order", "notifier"],
    ...[...methods].map((_, i): [string, string] => ["order", `p${i + 1}`]),
  ],
});

export const refundsAfter = defineAlgorithm<Input>({
  id: "lld-refunds-after",
  title: "After: small interfaces, passed in",
  blurb:
    "Only refundable payments are asked to refund, and Order is given its notifier instead of creating one.",
  badges: ["LSP", "ISP", "DIP"],
  source: afterSource,
  fields,
  defaultInput,
  arch: ({ methods }) => afterArch(methods),
  trace({ methods, amount }) {
    const s = scene(afterSource);
    const ids = [...methods].map((_, i) => `p${i + 1}`);
    ids.forEach((id) => s.absent.add(id));
    let sent = 0;
    s.fields.notifier = "sent: 0";
    s.step(
      "self.notifier = notifier",
      "Order receives a notifier. Any object with send() will do.",
      {
        on: ["order"],
      },
    );
    let refundable = 0;
    [...methods].forEach((m, i) => {
      const id = ids[i];
      s.absent.delete(id);
      s.fields[id] = `amount = ${amount}`;
      if (m === "c") {
        refundable++;
        s.fields.order = `refundable: ${refundable}`;
        s.step(
          "self.refundable.append(card)",
          "A card goes on both lists: it can do both things.",
          {
            call: ["order", id],
            on: [id],
          },
        );
      } else {
        s.step(
          "self.payments.append(GiftCard(amount))",
          "A gift card only pays, so it is never put where a refund is expected.",
          { call: ["order", id], on: [id] },
        );
      }
    });
    const say = (line: string, note: string) => {
      s.output.push(line);
      s.fields.notifier = `sent: ${++sent}`;
      s.step(note.startsWith("Refund") ? "send(p.refund())" : "send(p.pay())", note, {
        call: ["order", "notifier"],
      });
    };
    [...methods].forEach((m, i) => {
      const kind = m === "c" ? "card" : "gift";
      s.step("for p in self.payments", `Payment ${i + 1} pays.`, { call: ["order", ids[i]] });
      say(`${kind} paid ${amount}`, "Every payment can pay, so any of them fits here.");
    });
    [...methods].forEach((m, i) => {
      if (m !== "c") return;
      s.step("for p in self.refundable", `Payment ${i + 1} is refundable.`, {
        call: ["order", ids[i]],
      });
      say(`card refunded ${amount}`, "Refund only what promised it could be refunded.");
    });
    return s.frames;
  },
});
