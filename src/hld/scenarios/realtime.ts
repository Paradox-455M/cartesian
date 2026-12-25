import {
  defineAlgorithm,
  type ArchInput,
  type ArchState,
  type NodeStatus,
} from "../../engine/types";
import { recorder } from "./recorder";

const pushArch: ArchInput = {
  nodes: [
    { id: "client", label: "Client", x: 20, y: 22, kind: "client" },
    { id: "server", label: "Server", x: 78, y: 22 },
  ],
  links: [["client", "server"]],
};

const pollSource = `def short_poll():
    every(INTERVAL):
        response = get("/updates")  # may be empty

def long_poll():
    while True:
        response = get("/updates?wait=true")  # held open

def websocket():
    socket = connect("/ws")  # one handshake
    for event in socket:
        handle(event)`;

const SPAN = 30;

export const polling = defineAlgorithm<{ method: string; events: number[]; interval: number }>({
  id: "hld-polling",
  title: "Polling vs pushing",
  blurb: `Watch for ${SPAN} seconds. Count the requests and how long each event waits before the client hears of it.`,
  badges: ["network delay ignored"],
  source: pollSource,
  fields: [
    {
      key: "method",
      label: "Method",
      kind: "choice",
      options: [
        { value: "short", label: "Short polling" },
        { value: "long", label: "Long polling" },
        { value: "ws", label: "WebSocket" },
      ],
    },
    {
      key: "events",
      label: "Events at second",
      kind: "numbers",
      sorted: true,
      maxLen: 6,
      min: 1,
      max: SPAN,
    },
    { key: "interval", label: "Poll every (s)", kind: "number", min: 1, max: 10 },
  ],
  defaultInput: { method: "short", events: [4, 17, 18], interval: 5 },
  arch: () => pushArch,
  trace({ method, events, interval }) {
    const { frames, snap } = recorder(pollSource);
    const vars = { now: 0, requests: 0, empty: 0, total_delay_s: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, {
        arch,
        array: events.length
          ? {
              values: [...events],
              labels: events.map(() => "event"),
              pointers: {},
              found: events.flatMap((e, i) => (e <= vars.now ? [i] : [])),
            }
          : undefined,
      });
    const ask = (snippet: string, note: string) => {
      vars.requests += 1;
      step(snippet, note, { status: { client: "active" }, hop: ["client", "server"] });
    };

    if (method === "short") {
      step("def short_poll", "The client asks on a timer.");
      let seen = 0;
      for (let t = interval; t <= SPAN; t += interval) {
        vars.now = t;
        ask('get("/updates")', `Second ${t}: anything new?`);
        const fresh = events.slice(seen).filter((e) => e <= t);
        seen += fresh.length;
        if (!fresh.length) vars.empty += 1;
        vars.total_delay_s += fresh.reduce((sum, e) => sum + (t - e), 0);
        step(
          'get("/updates")',
          fresh.length
            ? `${fresh.length} event(s), which waited for this poll.`
            : "Nothing new. The request was wasted.",
          { status: { server: fresh.length ? "hit" : "miss" }, hop: ["server", "client"] },
        );
      }
    } else if (method === "long") {
      step("def long_poll", "The server holds each request until it has something to say.");
      ask('get("/updates?wait=true")', "Ask, and wait.");
      for (const e of [...new Set(events)]) {
        vars.now = e;
        step(
          'get("/updates?wait=true")',
          `Second ${e}: the server answers the waiting request at once.`,
          { status: { server: "hit" }, hop: ["server", "client"] },
        );
        ask('get("/updates?wait=true")', "The client immediately asks again.");
      }
    } else {
      step("def websocket", "One connection stays open in both directions.");
      ask('connect("/ws")', "Upgrade the connection once.");
      for (const e of events) {
        vars.now = e;
        step("handle(event)", `Second ${e}: the server pushes the event with no new request.`, {
          status: { client: "hit" },
          hop: ["server", "client"],
        });
      }
    }
    const end =
      method === "short"
        ? 'get("/updates")'
        : method === "long"
          ? 'get("/updates?wait=true")'
          : "handle(event)";
    step(
      end,
      `${vars.requests} request(s), ${vars.empty} empty, ${vars.total_delay_s} s of total waiting.`,
    );
    return frames;
  },
});

const gatewayArch: ArchInput = {
  nodes: [
    { id: "alice", label: "Alice", x: 11, y: 28, kind: "client" },
    { id: "g1", label: "Gateway 1", x: 36, y: 28 },
    { id: "reg", label: "Who is where", x: 61, y: 8, kind: "cache" },
    { id: "g2", label: "Gateway 2", x: 61, y: 28 },
    { id: "inbox", label: "Inbox", x: 61, y: 48, kind: "store" },
    { id: "bob", label: "Bob", x: 89, y: 28, kind: "client" },
  ],
  links: [
    ["alice", "g1"],
    ["g1", "reg"],
    ["g1", "g2"],
    ["g2", "bob"],
    ["g1", "inbox"],
  ],
};

const gatewaySource = `def send(message):
    gateway = registry.lookup(message.to)
    if gateway is None:
        inbox.save(message)  # offline
        return
    publish(gateway.channel, message)
    gateway.push(message.to, message)

def on_connect(user):
    for message in inbox.take(user):
        socket.push(message)`;

export const gateways = defineAlgorithm<{ bob: string; messages: number }>({
  id: "hld-gateways",
  title: "Finding the right connection",
  blurb:
    "Users are connected to different servers. A registry says which one holds Bob, and an inbox keeps messages while he is away.",
  source: gatewaySource,
  fields: [
    {
      key: "bob",
      label: "Bob is",
      kind: "choice",
      options: [
        { value: "away", label: "Offline, back later" },
        { value: "online", label: "Online" },
      ],
    },
    { key: "messages", label: "Messages", kind: "number", min: 1, max: 4 },
  ],
  defaultInput: { bob: "away", messages: 2 },
  arch: () => gatewayArch,
  trace({ bob, messages }) {
    const { frames, snap } = recorder(gatewaySource);
    const online = bob === "online";
    const vars = { delivered: 0, waiting: 0 };
    const step = (
      snippet: string,
      note: string,
      status: Record<string, NodeStatus> = {},
      hop?: [string, string],
    ) =>
      snap(snippet, vars, note, {
        arch: {
          status: { ...(online ? {} : { bob: "down" as const }), ...status },
          hop,
          notes: { inbox: `${vars.waiting} waiting`, reg: online ? "Bob → G2" : "Bob → none" },
        },
      });

    step("def send", online ? "Bob holds a connection to gateway 2." : "Bob has no connection.");
    for (let m = 1; m <= messages; m++) {
      step("def send", `Alice sends message ${m}.`, { alice: "active" }, ["alice", "g1"]);
      step("registry.lookup", "Which server holds Bob's connection?", { reg: "active" }, [
        "g1",
        "reg",
      ]);
      if (!online) {
        vars.waiting += 1;
        step("inbox.save", "Nowhere: store it durably.", { inbox: "active" }, ["g1", "inbox"]);
        continue;
      }
      step(
        "publish(gateway.channel",
        "Forward it to gateway 2 through pub/sub.",
        { g2: "active" },
        ["g1", "g2"],
      );
      vars.delivered += 1;
      step("gateway.push", "Push it down Bob's open connection.", { bob: "hit" }, ["g2", "bob"]);
    }
    if (!online) {
      snap("def on_connect", vars, "Later, Bob reconnects.", {
        arch: {
          status: { bob: "active" },
          hop: ["bob", "g2"],
          notes: { inbox: `${vars.waiting} waiting`, reg: "Bob → G2" },
        },
      });
      while (vars.waiting) {
        vars.waiting -= 1;
        vars.delivered += 1;
        snap("socket.push", vars, "Deliver a stored message, oldest first.", {
          arch: {
            status: { bob: "hit" },
            hop: ["g2", "bob"],
            notes: { inbox: `${vars.waiting} waiting`, reg: "Bob → G2" },
          },
        });
      }
    }
    snap(
      online ? "gateway.push" : "socket.push",
      vars,
      `All ${vars.delivered} message(s) delivered.`,
      { arch: { status: { bob: "hit" } } },
    );
    return frames;
  },
});
