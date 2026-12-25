import { defineAlgorithm, type ArchInput, type ArchState } from "../../engine/types";
import { recorder } from "./recorder";

const requestArch: ArchInput = {
  nodes: [
    { id: "client", label: "Client", x: 11, y: 32, kind: "client" },
    { id: "dns", label: "DNS", x: 37, y: 9 },
    { id: "lb", label: "Load balancer", x: 37, y: 32 },
    { id: "app", label: "App server", x: 63, y: 32 },
    { id: "db", label: "Database", x: 89, y: 32, kind: "store" },
  ],
  links: [
    ["client", "dns"],
    ["client", "lb"],
    ["lb", "app"],
    ["app", "db"],
  ],
};

const requestSource = `def get_profile(url):
    if not pool.has_connection(url.host):
        ip = dns.lookup(url.host)
        conn = tcp.connect(ip)
        tls.handshake(conn)
    conn.send("GET /users/42")
    server = load_balancer.pick()
    row = database.query(42)
    return 200, row`;

export const requestLifecycle = defineAlgorithm<{ connection: string; rtt: number; dbMs: number }>({
  id: "hld-request",
  title: "Life of a request",
  blurb: "Count the round trips a single read costs, with and without an open connection.",
  badges: ["TLS 1.3", "DNS counted as 1 round trip"],
  source: requestSource,
  fields: [
    {
      key: "connection",
      label: "Connection",
      kind: "choice",
      options: [
        { value: "new", label: "New" },
        { value: "reused", label: "Reused" },
      ],
    },
    { key: "rtt", label: "Round trip (ms)", kind: "number", min: 1, max: 500 },
    { key: "dbMs", label: "Database time (ms)", kind: "number", min: 1, max: 1000 },
  ],
  defaultInput: { connection: "new", rtt: 80, dbMs: 12 },
  arch: () => requestArch,
  trace({ connection, rtt, dbMs }) {
    const { frames, snap } = recorder(requestSource);
    let elapsed = 0;
    const step = (snippet: string, note: string, arch: ArchState, cost = 0) => {
      elapsed += cost;
      snap(snippet, { elapsed_ms: elapsed }, note, { arch });
    };
    step("def get_profile", "The clock starts when the client wants the data.", {
      status: { client: "active" },
    });
    step(
      "if not pool",
      connection === "new"
        ? "No open connection, so pay for the setup."
        : "A connection is already open: skip DNS, TCP and TLS.",
      { status: { client: connection === "new" ? "miss" : "hit" } },
    );
    if (connection === "new") {
      step(
        "dns.lookup",
        "Resolve the host name to an address.",
        { status: { dns: "active" }, hop: ["client", "dns"] },
        rtt,
      );
      step(
        "tcp.connect",
        "TCP handshake: one round trip before any data.",
        { status: { lb: "active" }, hop: ["client", "lb"] },
        rtt,
      );
      step(
        "tls.handshake",
        "TLS 1.3 adds one more round trip.",
        { status: { lb: "active" }, hop: ["client", "lb"] },
        rtt,
      );
    }
    step(
      "conn.send",
      "The request travels to the edge of the system.",
      { status: { lb: "active" }, hop: ["client", "lb"] },
      rtt / 2,
    );
    step("load_balancer.pick", "The balancer forwards to a healthy server inside the datacentre.", {
      status: { app: "active" },
      hop: ["lb", "app"],
    });
    step(
      "database.query",
      "The server reads the row.",
      { status: { db: "active" }, hop: ["app", "db"] },
      dbMs,
    );
    step(
      "return 200",
      `The response travels back. Total: ${elapsed + rtt / 2} ms.`,
      { status: { client: "hit" }, hop: ["lb", "client"] },
      rtt / 2,
    );
    return frames;
  },
});

const retryArch: ArchInput = {
  nodes: [
    { id: "client", label: "Client", x: 12, y: 28, kind: "client" },
    { id: "api", label: "Payment API", x: 50, y: 28 },
    { id: "keys", label: "Key store", x: 88, y: 9, kind: "cache" },
    { id: "ledger", label: "Payments DB", x: 88, y: 46, kind: "store" },
  ],
  links: [
    ["client", "api"],
    ["api", "keys"],
    ["api", "ledger"],
  ],
};

const retrySource = `def create_payment(request):
    key = request.headers.get("Idempotency-Key")
    if key and key in results:
        return results[key]
    charge = payments.insert(request.amount)
    if key:
        results[key] = charge
    return 201, charge

response = send(request)  # first try
if response is None:  # timed out
    response = send(request)  # retry`;

export const idempotentRetry = defineAlgorithm<{ key: string; network: string; amount: number }>({
  id: "hld-retry",
  title: "Retry with an idempotency key",
  blurb:
    "A lost response looks the same as a lost request. See what a retry does with and without a key.",
  source: retrySource,
  fields: [
    {
      key: "key",
      label: "Idempotency key",
      kind: "choice",
      options: [
        { value: "on", label: "Sent" },
        { value: "off", label: "Not sent" },
      ],
    },
    {
      key: "network",
      label: "First response",
      kind: "choice",
      options: [
        { value: "lost", label: "Lost" },
        { value: "ok", label: "Arrives" },
      ],
    },
    { key: "amount", label: "Amount", kind: "number", min: 1, max: 100_000 },
  ],
  defaultInput: { key: "on", network: "lost", amount: 500 },
  arch: () => retryArch,
  trace({ key, network, amount }) {
    const { frames, snap } = recorder(retrySource);
    const vars = { charges: 0, charged_total: 0 };
    let stored = false;
    const step = (snippet: string, note: string, arch: ArchState) =>
      snap(snippet, vars, note, {
        arch: {
          ...arch,
          notes: { ledger: `${vars.charges} charge(s)`, keys: stored ? "1 key" : "empty" },
        },
      });

    const attempt = (first: boolean) => {
      step(
        first ? "# first try" : "# retry",
        first
          ? "The client asks for one payment."
          : "The client cannot know what happened, so it retries the same request.",
        { status: { client: "active" }, hop: ["client", "api"] },
      );
      step(
        "headers.get",
        key === "on"
          ? "The same key is sent on every attempt."
          : "No key: the server cannot tell a retry from a new payment.",
        { status: { api: "active" } },
      );
      step(
        "if key and key in results",
        key !== "on"
          ? "Nothing to look up."
          : stored
            ? "The key is known: this is a repeat."
            : "First time this key is seen.",
        {
          status: { keys: key !== "on" ? "active" : stored ? "hit" : "miss" },
          hop: ["api", "keys"],
        },
      );
      if (key === "on" && stored) {
        step("return results[key]", "Return the saved result. No second charge.", {
          status: { client: "hit" },
          hop: ["api", "client"],
        });
        return;
      }
      vars.charges += 1;
      vars.charged_total += amount;
      step(
        "payments.insert",
        vars.charges > 1 ? "The customer has now been charged twice." : "Money moves.",
        { status: { ledger: vars.charges > 1 ? "miss" : "active" }, hop: ["api", "ledger"] },
      );
      step("    if key:", "Remember the outcome if there is a key.", { status: { api: "active" } });
      if (key === "on") {
        stored = true;
        step(
          "results[key] = charge",
          "Real systems write the key and the charge atomically, so two racing retries cannot both pass the check.",
          { status: { keys: "active" }, hop: ["api", "keys"] },
        );
      }
      step("return 201", "The server sends the response.", {
        status: { api: "active" },
        hop: ["api", "client"],
      });
    };

    attempt(true);
    const lost = network === "lost";
    step(
      "if response is None",
      lost
        ? "The response never arrives: timeout."
        : "The response arrived, so there is nothing to retry.",
      { status: { client: lost ? "miss" : "hit" } },
    );
    if (lost) attempt(false);
    return frames;
  },
});
