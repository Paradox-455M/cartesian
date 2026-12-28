import type { Cell } from "../../engine/types";
import { pySession } from "./python";
import { table, view } from "./sql";

const KEYS: Record<string, string> = { A: "x", B: "y", C: "z" };

type LogRecord = ["write", string, string, number, number] | ["commit", string];

/** A capital writes that transaction's value, a small letter commits it. */
function logOf(ops: string): LogRecord[] {
  const log: LogRecord[] = [];
  const values: Record<string, number> = { x: 0, y: 0, z: 0 };
  const committed = new Set<string>();
  [...ops].forEach((op, i) => {
    const txn = op.toUpperCase();
    if (committed.has(txn)) return;
    if (op === txn) {
      const key = KEYS[txn];
      log.push(["write", txn, key, values[key], i + 1]);
      values[key] = i + 1;
    } else {
      committed.add(txn);
      log.push(["commit", txn]);
    }
  });
  return log;
}

const onDisk = (log: LogRecord[], flushed: number) => {
  const disk: Record<string, number> = { x: 0, y: 0, z: 0 };
  for (const r of log.slice(0, flushed)) if (r[0] === "write") disk[r[2]] = r[4];
  return disk;
};

export const recovery = pySession<{ ops: string; flushed: number }>({
  id: "db-recovery",
  title: "Replaying the log",
  blurb: "After a crash the data pages may hold anything. The log says what they should hold.",
  badges: ["write-ahead log"],
  source: `def recover(log, disk):
    committed = {rec[1] for rec in log if rec[0] == "commit"}
    for kind, txn, *change in log:              # redo: repeat history
        if kind == "write":
            key, old, new = change
            disk[key] = new
    for kind, txn, *change in reversed(log):    # undo the unfinished
        if kind == "write" and txn not in committed:
            key, old, new = change
            disk[key] = old
    return [[key, disk[key]] for key in sorted(disk)]`,
  fields: [
    {
      key: "ops",
      label: "History (A = write, a = commit)",
      kind: "text",
      maxLen: 10,
      allowed: /^[ABCabc]*$/,
      hint: "A, B, C to write and a, b, c to commit",
    },
    {
      key: "flushed",
      label: "Log records already applied on disk",
      kind: "number",
      min: 0,
      max: 10,
    },
  ],
  defaultInput: { ops: "ABaACB", flushed: 2 },
  call: ({ ops, flushed }) => {
    const log = logOf(ops);
    return `recover(${JSON.stringify(log)}, ${JSON.stringify(onDisk(log, flushed))})`;
  },
  run({ ops, flushed }, step) {
    const log = logOf(ops);
    const disk = onDisk(log, flushed);
    const committed = new Set(log.filter((r) => r[0] === "commit").map((r) => r[1]));
    const rows = log.map((r): Cell[] =>
      r[0] === "write" ? [r[1], "write", r[2], r[3], r[4]] : [r[1], "commit", null, null, null],
    );
    const show = (active?: number) => ({
      tables: [
        view(table("log", ["txn", "record", "key", "old", "new"], rows), {
          active: active === undefined ? [] : [active],
        }),
        view(table("disk", ["key", "value"], Object.entries(disk))),
      ],
    });
    step(
      "committed = ",
      `The crash has happened. Committed: ${[...committed].join(", ") || "none"}.`,
      show(),
    );
    log.forEach((r, i) => {
      if (r[0] !== "write") return;
      disk[r[2]] = r[4];
      step(
        "disk[key] = new",
        `Redo: ${r[2]} becomes ${r[4]}, even though ${r[1]} may not have committed.`,
        show(i),
      );
    });
    for (let i = log.length - 1; i >= 0; i--) {
      const r = log[i];
      if (r[0] !== "write" || committed.has(r[1])) continue;
      disk[r[2]] = r[3];
      step(
        "disk[key] = old",
        `Undo: ${r[1]} never committed, so ${r[2]} goes back to ${r[3]}.`,
        show(i),
      );
    }
    step(
      "return",
      "Committed work is there, unfinished work is gone, whatever had reached the disk.",
      {
        tables: [
          view(
            table(
              "Result",
              ["key", "value"],
              Object.keys(disk)
                .sort()
                .map((k) => [k, disk[k]]),
            ),
          ),
        ],
      },
    );
  },
});

export const flushing = pySession<{ commits: number[]; every: number }>({
  id: "db-flush",
  title: "Acknowledged, but not on disk",
  blurb: "Answering before the log is flushed is faster, and loses the newest commits in a crash.",
  badges: ["durability"],
  source: `def crash_after(commits, flush_every):
    memory, disk = [], []
    for commit in commits:
        memory.append(commit)          # acknowledged to the client
        if len(memory) == flush_every:
            disk += memory             # fsync
            memory = []
    return [[len(disk), len(memory)]]  # survived, lost`,
  fields: [
    {
      key: "commits",
      label: "Commits before the crash",
      kind: "numbers",
      maxLen: 10,
      min: 1,
      max: 99,
    },
    { key: "every", label: "Flush after this many commits", kind: "number", min: 1, max: 6 },
  ],
  defaultInput: { commits: [1, 2, 3, 4, 5, 6, 7], every: 3 },
  call: ({ commits, every }) => `crash_after(${JSON.stringify(commits)}, ${every})`,
  run({ commits, every }, step) {
    let memory: number[] = [];
    const disk: number[] = [];
    let flushes = 0;
    const show = () => ({
      tables: [
        view(
          table(
            "log buffer (memory)",
            ["commit"],
            memory.map((c) => [c]),
          ),
        ),
        view(
          table(
            "log on disk",
            ["commit"],
            disk.map((c) => [c]),
          ),
        ),
      ],
    });
    step("memory, disk = [], []", `The log is flushed after every ${every} commit(s).`, show(), {
      flushes,
    });
    for (const commit of commits) {
      memory.push(commit);
      const early =
        every === 1
          ? " This model replies before it flushes. A real durable commit flushes, then replies."
          : "";
      step("# acknowledged", `Commit ${commit} is reported as done.${early}`, show(), { flushes });
      if (memory.length === every) {
        disk.push(...memory);
        memory = [];
        flushes++;
        step("# fsync", "The buffer is forced to disk.", show(), { flushes });
      }
    }
    step(
      "return",
      memory.length
        ? `Power cut: ${memory.length} acknowledged commit(s) are gone.`
        : "Power cut: nothing was waiting.",
      {
        tables: [view(table("Result", ["survived", "lost"], [[disk.length, memory.length]]))],
      },
    );
  },
});
