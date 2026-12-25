import { defineAlgorithm, type ArchInput, type ArchState } from "../../engine/types";
import { recorder } from "./recorder";

const callArch: ArchInput = {
  nodes: [
    { id: "client", label: "Callers", x: 14, y: 24, kind: "client" },
    { id: "svc", label: "Your service", x: 50, y: 24 },
    { id: "dep", label: "Dependency", x: 86, y: 24 },
  ],
  links: [
    ["client", "svc"],
    ["svc", "dep"],
  ],
};

const breakerSource = `def call(request, now):
    if state == "open":
        if now < retry_at:
            return fallback()  # fail fast
        state = "half-open"
    ok = dependency.call(request)
    if ok:
        failures, state = 0, "closed"
        return result
    failures += 1
    if failures >= THRESHOLD or state == "half-open":
        state, retry_at = "open", now + COOLDOWN
    return error`;

export const breaker = defineAlgorithm<{ health: number[]; threshold: number; cooldown: number }>({
  id: "hld-breaker",
  title: "Circuit breaker",
  blurb:
    "After repeated failures, stop calling a sick dependency for a while, then test it with one request.",
  source: breakerSource,
  fields: [
    {
      key: "health",
      label: "Dependency per request (1 = fails)",
      kind: "numbers",
      maxLen: 12,
      min: 0,
      max: 1,
    },
    { key: "threshold", label: "Failures to open", kind: "number", min: 1, max: 5 },
    { key: "cooldown", label: "Cooldown (requests)", kind: "number", min: 1, max: 5 },
  ],
  defaultInput: { health: [0, 1, 1, 1, 1, 1, 1, 0, 0, 0], threshold: 3, cooldown: 3 },
  arch: () => callArch,
  trace({ health, threshold, cooldown }) {
    const { frames, snap } = recorder(breakerSource);
    let retryAt = 0;
    const vars = { state: "closed", failures: 0, calls_made: 0, failed_fast: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, { arch: { ...arch, notes: { svc: vars.state } } });

    step("def call", "Closed means calls pass through.");
    health.forEach((bad, i) => {
      const now = i + 1;
      step("def call", `Request ${now}.`, { status: { client: "active" }, hop: ["client", "svc"] });
      if (vars.state === "open") {
        if (now < retryAt) {
          vars.failed_fast += 1;
          step("return fallback", "Open: answer at once without bothering the dependency.", {
            status: { svc: "miss" },
            hop: ["svc", "client"],
          });
          return;
        }
        vars.state = "half-open";
        step('state = "half-open"', "Cooldown over: let one request through as a test.", {
          status: { svc: "active" },
        });
      }
      vars.calls_made += 1;
      step("dependency.call", "Call it.", { status: { dep: "active" }, hop: ["svc", "dep"] });
      if (!bad) {
        vars.failures = 0;
        vars.state = "closed";
        step("failures, state = 0", "Success: close the circuit.", {
          status: { dep: "hit" },
          hop: ["dep", "svc"],
        });
        return;
      }
      vars.failures += 1;
      step("failures += 1", `The call fails (${vars.failures} in a row).`, {
        status: { dep: "miss" },
      });
      if (vars.failures >= threshold || vars.state === "half-open") {
        vars.state = "open";
        retryAt = now + cooldown;
        step('state, retry_at = "open"', `Open the circuit until request ${retryAt}.`, {
          status: { svc: "miss" },
        });
      }
    });
    step(
      "return error",
      `${vars.calls_made} of ${health.length} requests reached the dependency; ${vars.failed_fast} failed fast.`,
    );
    return frames;
  },
});

const MAX_ATTEMPTS = 8;

const retrySource = `def request_with_retry(call):
    for attempt in range(${MAX_ATTEMPTS}):
        if call():
            return "ok"
        if STRATEGY == "immediate":
            delay = 1
        elif STRATEGY == "backoff":
            delay = 2 ** attempt
        else:
            delay = random_between(1, 2 ** attempt)  # jitter
        sleep(delay)
    return "gave up"`;

/** Repeatable stand-in for a random number, so a trace never changes between renders. */
const pseudo = (client: number, attempt: number, max: number) =>
  1 + ((Math.imul(client * 31 + attempt + 7, 2654435761) >>> 16) % max);

export const backoff = defineAlgorithm<{ strategy: string; clients: number; capacity: number }>({
  id: "hld-backoff",
  title: "Retry storms",
  blurb:
    "Many clients fail at once. How they wait decides whether the retries arrive together again.",
  source: retrySource,
  fields: [
    {
      key: "strategy",
      label: "Waiting",
      kind: "choice",
      options: [
        { value: "immediate", label: "Retry at once" },
        { value: "backoff", label: "Exponential backoff" },
        { value: "jitter", label: "Backoff with jitter" },
      ],
    },
    { key: "clients", label: "Clients", kind: "number", min: 1, max: 8 },
    { key: "capacity", label: "Server handles per tick", kind: "number", min: 1, max: 4 },
  ],
  defaultInput: { strategy: "immediate", clients: 8, capacity: 2 },
  arch: () => callArch,
  trace({ strategy, clients, capacity }) {
    const { frames, snap } = recorder(retrySource);
    let waiting = Array.from({ length: clients }, (_, c) => ({ c, at: 0, attempt: 0 }));
    const load: number[] = [];
    const vars = { tick: 0, requests: 0, succeeded: 0, gave_up: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, {
        arch,
        array: load.length
          ? {
              values: load.slice(-10),
              labels: load.map((_, i) => `t${i}`).slice(-10),
              pointers: {},
            }
          : undefined,
      });
    const line =
      strategy === "immediate"
        ? "delay = 1"
        : strategy === "backoff"
          ? "delay = 2 ** attempt"
          : "random_between";

    step(
      "def request_with_retry",
      `${clients} client(s) send at the same instant. The cells will show requests per tick.`,
    );
    for (let tick = 0; waiting.length; tick++) {
      const due = waiting.filter((w) => w.at === tick);
      load.push(due.length);
      if (!due.length) continue;
      vars.tick = tick;
      vars.requests += due.length;
      step("if call():", `Tick ${tick}: ${due.length} request(s) arrive.`, {
        status: { svc: "active" },
        hop: ["client", "svc"],
      });
      const served = due.slice(0, capacity);
      vars.succeeded += served.length;
      waiting = waiting.filter((w) => !served.includes(w));
      step('return "ok"', `${served.length} succeed.`, {
        status: { svc: "hit" },
        hop: ["svc", "client"],
      });
      const rejected = due.slice(capacity);
      if (!rejected.length) continue;
      for (const w of rejected) {
        const delay =
          strategy === "immediate"
            ? 1
            : strategy === "backoff"
              ? 2 ** w.attempt
              : pseudo(w.c, w.attempt, 2 ** w.attempt);
        w.at = tick + delay;
        w.attempt += 1;
      }
      const quit = rejected.filter((w) => w.attempt >= MAX_ATTEMPTS);
      vars.gave_up += quit.length;
      waiting = waiting.filter((w) => !quit.includes(w));
      step(
        line,
        `${rejected.length} are turned away and schedule a retry${quit.length ? `; ${quit.length} give up` : ""}.`,
        { status: { svc: "miss" } },
      );
    }
    step(
      'return "gave up"',
      `${vars.requests} requests to serve ${vars.succeeded} of ${clients} client(s).`,
    );
    return frames;
  },
});
