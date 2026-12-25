import { defineAlgorithm, type ArchInput, type ArchState } from "../../engine/types";
import { recorder } from "./recorder";

const genArch: ArchInput = {
  nodes: [
    { id: "app", label: "App", x: 20, y: 22, kind: "client" },
    { id: "gen", label: "ID generator", x: 75, y: 22 },
  ],
  links: [["app", "gen"]],
};

const snowSource = `def next_id(now):
    if now < last:
        raise ClockMovedBackwards
    if now == last:
        seq += 1
        if seq == SEQ_PER_MS:
            now = wait_next_ms()  # sequence used up
            seq = 0
    else:
        seq = 0
    last = now
    return compose(now, MACHINE, seq)`;

export const snowflake = defineAlgorithm<{
  machine: number;
  perMs: number;
  requests: number[];
  clock: string;
}>({
  id: "hld-snowflake",
  title: "Time-ordered ids",
  blurb:
    "Build an id from the time, a machine number and a per-millisecond counter. Ids are shown as time-machine-sequence.",
  source: snowSource,
  fields: [
    { key: "machine", label: "Machine", kind: "number", min: 0, max: 31 },
    { key: "perMs", label: "Ids per millisecond", kind: "number", min: 1, max: 4 },
    { key: "requests", label: "Requests in each ms", kind: "numbers", maxLen: 5, min: 0, max: 6 },
    {
      key: "clock",
      label: "Clock",
      kind: "choice",
      options: [
        { value: "ok", label: "Steady" },
        { value: "back", label: "Jumps back at the end" },
      ],
    },
  ],
  defaultInput: { machine: 7, perMs: 3, requests: [2, 5, 1], clock: "ok" },
  arch: () => genArch,
  trace({ machine, perMs, requests, clock }) {
    const { frames, snap } = recorder(snowSource);
    let last = -1;
    let seq = 0;
    const issued: string[] = [];
    const vars = { now: 0, last: -1, seq: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, { arch, aux: [{ label: "Issued", items: [...issued] }] });

    step("def next_id", "No id has been issued yet.");
    const calls = requests.flatMap((n, ms) => Array.from({ length: n }, () => ms));
    for (const at of calls) {
      let now = Math.max(at, last); // a waiting generator is already in a later millisecond
      vars.now = now;
      step("def next_id", `A request arrives in millisecond ${now}.`, {
        status: { app: "active" },
        hop: ["app", "gen"],
      });
      if (now === last) {
        seq += 1;
        vars.seq = seq;
        step("seq += 1", "Same millisecond as the previous id: bump the counter.", {
          status: { gen: "active" },
        });
        if (seq === perMs) {
          now += 1;
          seq = 0;
          vars.now = now;
          vars.seq = seq;
          step("wait_next_ms", `All ${perMs} ids of that millisecond are used: wait.`, {
            status: { gen: "miss" },
          });
        }
      } else {
        seq = 0;
        vars.seq = 0;
        step("    else:", "A new millisecond restarts the counter.", { status: { gen: "active" } });
      }
      last = now;
      vars.last = last;
      issued.push(`${now}-${machine}-${seq}`);
      step(
        "return compose",
        `Issued ${issued[issued.length - 1]}. Later ids always sort after earlier ones.`,
        { status: { gen: "hit" }, hop: ["gen", "app"] },
      );
    }
    if (clock === "back" && last > 0) {
      vars.now = last - 1;
      step(
        "raise ClockMovedBackwards",
        "The clock was corrected backwards. Issuing now could repeat an id, so refuse.",
        { status: { gen: "down" } },
      );
    } else {
      step("def next_id", `${issued.length} unique id(s), with no call to any shared database.`);
    }
    return frames;
  },
});

const blockArch = (servers: number): ArchInput => {
  const ids = Array.from({ length: servers }, (_, i) => `s${i}`);
  return {
    nodes: [
      ...ids.map((id, i) => ({ id, label: `App ${i + 1}`, x: 22, y: 8 + i * 17 })),
      {
        id: "db",
        label: "Counter DB",
        x: 78,
        y: 8 + ((servers - 1) * 17) / 2,
        kind: "store" as const,
      },
    ],
    links: ids.map((id): [string, string] => [id, "db"]),
  };
};

const blockSource = `def next_id(server):
    if server.next == server.end:
        start = db.reserve(BLOCK)  # one round trip
        server.next, server.end = start, start + BLOCK
    server.next += 1
    return server.next - 1

def on_crash(server):
    server.next = server.end = 0  # the rest of the block is lost`;

export const idBlocks = defineAlgorithm<{
  servers: number;
  block: number;
  requests: number;
  crash: string;
}>({
  id: "hld-id-blocks",
  title: "Handing out id blocks",
  blurb:
    "Each server reserves a block of numbers and serves ids from memory. Bigger blocks mean fewer database calls and bigger gaps.",
  source: blockSource,
  fields: [
    { key: "servers", label: "Servers", kind: "number", min: 2, max: 3 },
    { key: "block", label: "Block size", kind: "number", min: 1, max: 10 },
    { key: "requests", label: "Ids requested", kind: "number", min: 1, max: 14 },
    {
      key: "crash",
      label: "Server 1 crashes halfway",
      kind: "choice",
      options: [
        { value: "yes", label: "Yes" },
        { value: "no", label: "No" },
      ],
    },
  ],
  defaultInput: { servers: 2, block: 5, requests: 10, crash: "yes" },
  arch: ({ servers }) => blockArch(servers),
  trace({ servers, block, requests, crash }) {
    const { frames, snap } = recorder(blockSource);
    const state = Array.from({ length: servers }, () => ({ next: 0, end: 0 }));
    let counter = 1;
    const issued: string[] = [];
    const vars = { db_calls: 0, issued: 0, wasted: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, {
        arch: {
          ...arch,
          notes: Object.fromEntries(
            state.map((s, i) => [
              `s${i}`,
              s.next === s.end ? "no block" : `${s.next}–${s.end - 1} left`,
            ]),
          ),
        },
        aux: [{ label: "Issued", items: [...issued] }],
      });

    step("def next_id", "No server holds a block yet.");
    for (let r = 0; r < requests; r++) {
      if (crash === "yes" && r === Math.floor(requests / 2)) {
        vars.wasted += state[0].end - state[0].next;
        state[0] = { next: 0, end: 0 };
        step(
          "server.next = server.end = 0",
          `App 1 restarts. ${vars.wasted} reserved id(s) will never be used.`,
          { status: { s0: "down" } },
        );
      }
      const i = r % servers;
      const s = state[i];
      step("if server.next == server.end", `Request ${r + 1} goes to App ${i + 1}.`, {
        status: { [`s${i}`]: "active" },
      });
      if (s.next === s.end) {
        vars.db_calls += 1;
        step("db.reserve", "Block is empty: reserve the next one.", {
          status: { db: "active" },
          hop: [`s${i}`, "db"],
        });
        s.next = counter;
        s.end = counter + block;
        counter += block;
        step("server.next, server.end =", `It now owns ${s.next}–${s.end - 1}.`, {
          hop: ["db", `s${i}`],
        });
      }
      issued.push(String(s.next));
      s.next += 1;
      vars.issued += 1;
      step("return server.next - 1", `Id ${s.next - 1}, served from memory.`, {
        status: { [`s${i}`]: "hit" },
      });
    }
    step(
      "return server.next - 1",
      `${vars.issued} ids with ${vars.db_calls} database call(s). Unique, but not in global time order.`,
    );
    return frames;
  },
});
