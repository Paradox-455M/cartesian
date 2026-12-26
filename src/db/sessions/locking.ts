import type { Cell } from "../../engine/types";
import { pySession } from "./python";
import { table, view } from "./sql";

export const snapshots = pySession<{ values: number[]; snapshot: number; open: number[] }>({
  id: "db-mvcc",
  title: "Which version do I see?",
  blurb:
    "An update adds a version instead of overwriting. Each reader picks the one its snapshot allows.",
  badges: ["MVCC"],
  source: `def visible(versions, snapshot, open_ids):
    seen = None
    for xid, value in versions:            # oldest first
        if xid < snapshot and xid not in open_ids:
            seen = value
    return [[snapshot, seen]]`,
  fields: [
    {
      key: "values",
      label: "Value written by transaction 1, 2, 3…",
      kind: "numbers",
      maxLen: 6,
      min: 1,
      max: 999,
    },
    {
      key: "snapshot",
      label: "Reader's snapshot starts before transaction",
      kind: "number",
      min: 1,
      max: 8,
    },
    { key: "open", label: "Still uncommitted then", kind: "numbers", maxLen: 4, min: 1, max: 8 },
  ],
  defaultInput: { values: [100, 80, 60, 40], snapshot: 4, open: [3] },
  call: ({ values, snapshot, open }) =>
    `visible(${JSON.stringify(values.map((v, i) => [i + 1, v]))}, ${snapshot}, ${JSON.stringify(open)})`,
  run({ values, snapshot, open }, step) {
    const versions = values.map((v, i): Cell[] => [i + 1, v]);
    const found: number[] = [];
    const dim: number[] = [];
    const show = (active?: number) => ({
      tables: [
        view(table("versions of one row", ["written by", "value"], versions), {
          active: active === undefined ? [] : [active],
          found,
          dim,
        }),
      ],
    });
    let seen: number | null = null;
    step(
      "seen = None",
      `The reader may see transactions below ${snapshot} that had committed.`,
      show(),
      { snapshot },
    );
    versions.forEach(([xid, value], i) => {
      const early = (xid as number) < snapshot;
      const committed = !open.includes(xid as number);
      if (early && committed) {
        found.length = 0;
        found.push(i);
        seen = value as number;
        step(
          "seen = value",
          `Transaction ${xid} committed before the snapshot, so ${value} is visible.`,
          show(i),
          { snapshot, seen },
        );
      } else {
        dim.push(i);
        step(
          "if xid < snapshot",
          early
            ? `Transaction ${xid} was still open: its write is invisible.`
            : `Transaction ${xid} started after the snapshot.`,
          show(i),
          { snapshot, seen },
        );
      }
    });
    step("return", "Readers never waited for writers: old versions were still there to read.", {
      tables: [view(table("Result", ["snapshot", "value"], [[snapshot, seen]]))],
    });
  },
});

const ROWS: Record<string, string> = { P: "row 1", D: "row 2", M: "row 3" };

export const deadlock = pySession<{ txns: string; rows: string }>({
  id: "db-deadlock",
  title: "Detecting a deadlock",
  blurb: "A circle of transactions each waiting for the next. The database has to break it.",
  badges: ["locks"],
  source: `def lock_all(requests):
    owner = {}
    waits = {}                      # transaction -> (holder, row wanted)
    victims = []
    for txn, row in requests:
        if txn in waits or txn in victims:
            continue                # blocked, or already rolled back
        holder = owner.setdefault(row, txn)
        if holder == txn:
            continue
        waits[txn] = (holder, row)
        seen = holder
        while seen in waits and seen != txn:
            seen = waits[seen][0]
        if seen == txn:             # a cycle: roll this one back
            del waits[txn]
            victims.append(txn)
            for held in [r for r, who in owner.items() if who == txn]:
                del owner[held]
                for other, (_, wanted) in list(waits.items()):
                    if wanted != held:
                        continue
                    if held in owner:
                        waits[other] = (owner[held], held)
                    else:
                        owner[held] = other
                        del waits[other]
    return [[" ".join(victims), len(waits)]]`,
  fields: [
    {
      key: "txns",
      label: "Transaction asking",
      kind: "text",
      maxLen: 8,
      allowed: /^[ABC]*$/,
      hint: "A, B and C",
    },
    {
      key: "rows",
      label: "Row it wants to lock",
      kind: "text",
      maxLen: 8,
      allowed: /^[PDM]*$/,
      hint: "P = row 1, D = row 2, M = row 3",
    },
  ],
  defaultInput: { txns: "ABCABC", rows: "PDMDMP" },
  call: ({ txns, rows }) =>
    `lock_all(${JSON.stringify([...txns].map((t, i) => [t, ROWS[rows[i] ?? "P"]]))})`,
  run({ txns, rows }, step) {
    const owner = new Map<string, string>();
    const waits = new Map<string, [string, string]>();
    const victims: string[] = [];
    const state = () => ({
      tables: [
        view(table("locks", ["row", "held by"], [...owner])),
        view(
          table(
            "waiting",
            ["transaction", "for", "wants"],
            [...waits].map(([t, [h, r]]) => [t, h, r]),
          ),
        ),
      ],
    });
    step("owner = {}", "Nothing is locked yet.", state());
    [...txns].forEach((txn, i) => {
      const row = ROWS[rows[i] ?? "P"];
      if (waits.has(txn) || victims.includes(txn)) {
        step(
          "# blocked",
          `${txn} is ${victims.includes(txn) ? "rolled back" : "blocked"} and cannot ask for more.`,
          state(),
        );
        return;
      }
      if (!owner.has(row)) owner.set(row, txn);
      const holder = owner.get(row)!;
      if (holder === txn) {
        step("holder = owner.setdefault", `${txn} locks ${row}.`, state());
        return;
      }
      waits.set(txn, [holder, row]);
      step("waits[txn] = (holder, row)", `${row} is held by ${holder}, so ${txn} waits.`, state());
      let seen = holder;
      while (waits.has(seen) && seen !== txn) seen = waits.get(seen)![0];
      if (seen !== txn) return;
      step("# a cycle", `Following who waits for whom leads back to ${txn}: a deadlock.`, state());
      waits.delete(txn);
      victims.push(txn);
      for (const held of [...owner].filter(([, who]) => who === txn).map(([r]) => r)) {
        owner.delete(held);
        for (const [other, [, wanted]] of [...waits]) {
          if (wanted !== held) continue;
          if (owner.has(held)) waits.set(other, [owner.get(held)!, held]);
          else {
            owner.set(held, other);
            waits.delete(other);
          }
        }
        step("del owner[held]", `${txn} is rolled back and ${held} is released.`, state());
      }
    });
    step(
      "return",
      victims.length
        ? `Rolled back: ${victims.join(", ")}. The application should retry.`
        : "No cycle formed.",
      {
        tables: [
          view(table("Result", ["victims", "still waiting"], [[victims.join(" "), waits.size]])),
        ],
      },
    );
  },
});
