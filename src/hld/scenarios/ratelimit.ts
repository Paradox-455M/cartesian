import { defineAlgorithm, type ArchInput, type ArchState } from "../../engine/types";
import { recorder } from "./recorder";

const limitArch: ArchInput = {
  nodes: [
    { id: "client", label: "Client", x: 13, y: 24, kind: "client" },
    { id: "limiter", label: "Rate limiter", x: 50, y: 24 },
    { id: "api", label: "API", x: 87, y: 24 },
  ],
  links: [
    ["client", "limiter"],
    ["limiter", "api"],
  ],
};

const bucketSource = `def allow(now):
    global tokens, last
    tokens = min(CAPACITY, tokens + (now - last) * RATE)
    last = now
    if tokens >= 1:
        tokens -= 1
        return True
    return False  # 429 Too Many Requests`;

export const tokenBucket = defineAlgorithm<{ capacity: number; rate: number; requests: number[] }>({
  id: "hld-token-bucket",
  title: "Token bucket",
  blurb:
    "Tokens refill at a steady rate up to a cap. Each request spends one, so short bursts pass and floods do not.",
  source: bucketSource,
  fields: [
    { key: "capacity", label: "Bucket size", kind: "number", min: 1, max: 8 },
    { key: "rate", label: "Refill per second", kind: "number", min: 1, max: 5 },
    {
      key: "requests",
      label: "Requests in each second",
      kind: "numbers",
      maxLen: 8,
      min: 0,
      max: 9,
    },
  ],
  defaultInput: { capacity: 5, rate: 2, requests: [3, 6, 0, 1, 7] },
  arch: () => limitArch,
  trace({ capacity, rate, requests }) {
    const { frames, snap } = recorder(bucketSource);
    let last = 0;
    const vars = { now: 0, tokens: capacity, allowed: 0, rejected: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, {
        arch,
        array: {
          values: Array.from({ length: capacity }, (_, i) => (i < vars.tokens ? "●" : null)),
          labels: Array(capacity).fill("\u00a0"),
          pointers: {},
        },
      });

    step("def allow", "The bucket starts full.");
    requests.forEach((count, now) => {
      vars.now = now;
      for (let k = 0; k < count; k++) {
        vars.tokens = Math.min(capacity, vars.tokens + (now - last) * rate);
        const refilled = now > last;
        last = now;
        step(
          "tokens = min",
          refilled
            ? `Second ${now}: refill, now ${vars.tokens} token(s).`
            : `Request arrives with ${vars.tokens} token(s).`,
          { status: { client: "active" }, hop: ["client", "limiter"] },
        );
        if (vars.tokens >= 1) {
          vars.tokens -= 1;
          vars.allowed += 1;
          step("tokens -= 1", "Spend a token and let it through.", {
            status: { limiter: "hit" },
            hop: ["limiter", "api"],
          });
        } else {
          vars.rejected += 1;
          step("return False", "No token: reject with 429.", {
            status: { limiter: "miss" },
            hop: ["limiter", "client"],
          });
        }
      }
    });
    step("def allow", `${vars.allowed} allowed, ${vars.rejected} rejected.`);
    return frames;
  },
});

export const WINDOW = 10;

const windowSource = `def fixed_window(now):
    window = now // ${WINDOW}
    if count[window] >= LIMIT:
        return False  # window full
    count[window] += 1
    return True  # counted

def sliding_log(now):
    drop_older_than(log, now - ${WINDOW})
    if len(log) >= LIMIT:
        return False  # log full
    log.append(now)
    return True  # logged`;

export const windows = defineAlgorithm<{ method: string; limit: number; times: number[] }>({
  id: "hld-window",
  title: "Fixed vs sliding window",
  blurb: `Allow a number of requests per ${WINDOW} seconds. A fixed window lets twice that through around its boundary.`,
  source: windowSource,
  fields: [
    {
      key: "method",
      label: "Method",
      kind: "choice",
      options: [
        { value: "fixed", label: "Fixed window" },
        { value: "sliding", label: "Sliding log" },
      ],
    },
    { key: "limit", label: "Limit", kind: "number", min: 1, max: 6 },
    {
      key: "times",
      label: "Request times (seconds)",
      kind: "numbers",
      sorted: true,
      maxLen: 12,
      min: 0,
      max: 60,
    },
  ],
  defaultInput: { method: "fixed", limit: 3, times: [8, 9, 9, 11, 12, 12] },
  arch: () => limitArch,
  trace({ method, limit, times }) {
    const { frames, snap } = recorder(windowSource);
    const fixed = method === "fixed";
    const count: Record<number, number> = {};
    let log: number[] = [];
    const passed: number[] = [];
    const rejected: number[] = [];
    const vars = { now: 0, allowed: 0, rejected: 0, most_in_10s: 0 };
    const step = (snippet: string, note: string, i: number, arch: ArchState = {}) =>
      snap(snippet, vars, note, {
        arch,
        array: {
          values: [...times],
          labels: times.map((_, k) =>
            passed.includes(k) ? "ok" : rejected.includes(k) ? "429" : "\u00a0",
          ),
          pointers: {},
          active: i < 0 ? [] : [i],
          found: [...passed],
        },
      });

    step(
      fixed ? "def fixed_window" : "def sliding_log",
      "The cells are request times. Green ones were allowed.",
      -1,
    );
    times.forEach((now, i) => {
      vars.now = now;
      const w = Math.floor(now / WINDOW);
      if (!fixed) log = log.filter((t) => t > now - WINDOW);
      const used = fixed ? (count[w] ?? 0) : log.length;
      step(
        fixed ? `window = now // ${WINDOW}` : "drop_older_than",
        fixed
          ? `Second ${now} is in window ${w}, which has ${used} request(s).`
          : `${used} request(s) in the last ${WINDOW} seconds.`,
        i,
        { status: { client: "active" }, hop: ["client", "limiter"] },
      );
      if (used >= limit) {
        rejected.push(i);
        vars.rejected += 1;
        step(fixed ? "# window full" : "# log full", "Over the limit: reject.", i, {
          status: { limiter: "miss" },
          hop: ["limiter", "client"],
        });
        return;
      }
      if (fixed) count[w] = used + 1;
      else log.push(now);
      passed.push(i);
      vars.allowed += 1;
      vars.most_in_10s = Math.max(
        vars.most_in_10s,
        passed.filter((k) => times[k] > now - WINDOW).length,
      );
      step(fixed ? "# counted" : "# logged", "Under the limit: allow.", i, {
        status: { limiter: "hit" },
        hop: ["limiter", "api"],
      });
    });
    step(
      fixed ? "# counted" : "# logged",
      `Allowed ${vars.allowed}. The busiest ${WINDOW}-second span let ${vars.most_in_10s} through with a limit of ${limit}.`,
      -1,
    );
    return frames;
  },
});
