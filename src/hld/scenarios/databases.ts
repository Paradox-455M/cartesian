import {
  defineAlgorithm,
  type ArchInput,
  type ArchState,
  type ArrayState,
} from "../../engine/types";
import { randInt } from "../../engine/helpers";
import { recorder } from "./recorder";

const indexSource = `def find(target):
    if not HAS_INDEX:
        for row in table:
            if row.id == target:
                return row
        return None  # table has no match
    lo, hi = 0, len(index) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if index[mid].id == target:
            return table[index[mid].row]
        if index[mid].id < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return None  # not in the index`;

export const indexLookup = defineAlgorithm<{ index: string; ids: number[]; target: number }>({
  id: "hld-index",
  title: "Full scan vs index",
  blurb:
    "Find one row by id. A sorted index skips most of the table; real databases use B-trees, which work on the same idea.",
  source: indexSource,
  fields: [
    {
      key: "index",
      label: "Index on id",
      kind: "choice",
      options: [
        { value: "off", label: "No" },
        { value: "on", label: "Yes" },
      ],
    },
    { key: "ids", label: "Row ids, in table order", kind: "numbers", maxLen: 12, min: 1, max: 99 },
    { key: "target", label: "Find id", kind: "number", min: 1, max: 99 },
  ],
  defaultInput: { index: "off", ids: [42, 7, 88, 15, 63, 3, 71, 29, 54, 11, 96, 36], target: 36 },
  randomize(input) {
    const ids = Array.from({ length: randInt(8, 12) }, () => randInt(1, 99));
    return { ...input, ids, target: ids[randInt(0, ids.length - 1)] };
  },
  trace({ index, ids, target }) {
    const { frames, snap } = recorder(indexSource);
    const vars: Record<string, number> = { target, rows_examined: 0 };
    const on = index === "on";
    const values = on ? [...ids].sort((a, b) => a - b) : ids;
    const view = (extra: Partial<ArrayState> = {}) => ({
      array: { values: [...values], pointers: {}, ...extra },
    });
    const step = (snippet: string, note: string, extra: Partial<ArrayState> = {}) =>
      snap(snippet, vars, note, view(extra));

    step(
      "def find",
      on
        ? "The cells show the index: the same ids, kept sorted."
        : "The cells show the table in the order rows were written.",
    );
    if (!on) {
      for (let i = 0; i < values.length; i++) {
        vars.rows_examined += 1;
        step("if row.id == target", `Row ${i} holds ${values[i]}.`, { active: [i] });
        if (values[i] === target) {
          step(
            "return row",
            `Found after examining ${vars.rows_examined} of ${values.length} rows.`,
            { found: [i] },
          );
          return frames;
        }
      }
      step(
        "# table has no match",
        `Not found, and every one of the ${values.length} rows was read.`,
      );
      return frames;
    }
    let lo = 0;
    let hi = values.length - 1;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      vars.rows_examined += 1;
      const window = { pointers: { lo, mid, hi }, active: [mid] };
      step("if index[mid].id == target", `Look in the middle: ${values[mid]}.`, window);
      if (values[mid] === target) {
        step(
          "return table[",
          `Found after ${vars.rows_examined} look(s), then one jump to the row.`,
          { found: [mid] },
        );
        return frames;
      }
      if (values[mid] < target) {
        lo = mid + 1;
        step("lo = mid + 1", "The target is larger: drop the lower half.", window);
      } else {
        hi = mid - 1;
        step("hi = mid - 1", "The target is smaller: drop the upper half.", window);
      }
    }
    snap("        if index[mid].id < target", vars, "The window is empty.", view());
    step("# not in the index", `Not found after only ${vars.rows_examined} look(s).`);
    return frames;
  },
});

const txnArch: ArchInput = {
  nodes: [
    { id: "a", label: "Request A", x: 13, y: 9, kind: "client" },
    { id: "b", label: "Request B", x: 13, y: 42, kind: "client" },
    { id: "db", label: "Database", x: 75, y: 25, kind: "store" },
  ],
  links: [
    ["a", "db"],
    ["b", "db"],
  ],
};

const txnSource = `def deposit(amount):  # read, then write
    begin()
    balance = db.read(account)
    db.write(account, balance + amount)  # no lock
    commit()  # unprotected

def deposit_locked(amount):
    begin()
    balance = db.read(account, for_update=True)
    db.write(account, balance + amount)  # still locked
    commit()  # releases the lock

def deposit_atomic(amount):
    db.execute("balance = balance + ?", amount)`;

export const lostUpdate = defineAlgorithm<{ mode: string; a: number; b: number }>({
  id: "hld-lost-update",
  title: "Two writes at once",
  blurb:
    "Two requests deposit into the same account at the same moment. Without protection one deposit disappears.",
  badges: ["balance starts at 100"],
  source: txnSource,
  fields: [
    {
      key: "mode",
      label: "Protection",
      kind: "choice",
      options: [
        { value: "none", label: "None" },
        { value: "lock", label: "Row lock" },
        { value: "atomic", label: "Atomic update" },
      ],
    },
    { key: "a", label: "A deposits", kind: "number", min: 1, max: 1000 },
    { key: "b", label: "B deposits", kind: "number", min: 1, max: 1000 },
  ],
  defaultInput: { mode: "none", a: 50, b: 30 },
  arch: () => txnArch,
  trace({ mode, a, b }) {
    const { frames, snap } = recorder(txnSource);
    const vars: Record<string, number | null> = { balance: 100, a_read: null, b_read: null };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, { arch: { ...arch, notes: { db: `balance ${vars.balance}` } } });
    const from = (who: "a" | "b"): ArchState => ({ status: { [who]: "active" }, hop: [who, "db"] });

    if (mode === "atomic") {
      step("def deposit_atomic", "Let the database do the arithmetic in one statement.");
      vars.balance! += a;
      step("db.execute", `A adds ${a}. No value is read into the application.`, from("a"));
      vars.balance! += b;
      step("db.execute", `B adds ${b}, on top of whatever is there.`, from("b"));
    } else if (mode === "none") {
      step("def deposit(amount)", "Both requests run the same code, interleaved.");
      vars.a_read = vars.balance;
      step("balance = db.read(account)", `A reads ${vars.a_read}.`, from("a"));
      vars.b_read = vars.balance;
      step(
        "balance = db.read(account)",
        `B reads ${vars.b_read} too, before A has written.`,
        from("b"),
      );
      vars.balance = vars.a_read! + a;
      step("# no lock", `A writes ${vars.balance}.`, from("a"));
      vars.balance = vars.b_read! + b;
      step("# no lock", `B writes ${vars.balance}, overwriting A. A's deposit is gone.`, {
        status: { b: "miss", db: "miss" },
        hop: ["b", "db"],
      });
    } else {
      step("def deposit_locked", "Reading with a lock makes the second request wait.");
      vars.a_read = vars.balance;
      step("for_update=True", `A reads ${vars.a_read} and locks the row.`, from("a"));
      step("for_update=True", "B asks for the same row and has to wait.", {
        status: { b: "miss" },
        hop: ["b", "db"],
      });
      vars.balance = vars.a_read! + a;
      step("# still locked", `A writes ${vars.balance}.`, from("a"));
      step("# releases the lock", "A commits, which releases the lock.", { status: { a: "hit" } });
      vars.b_read = vars.balance;
      step("for_update=True", `B wakes up and reads the new value, ${vars.b_read}.`, from("b"));
      vars.balance = vars.b_read! + b;
      step("# still locked", `B writes ${vars.balance}.`, from("b"));
    }
    const expected = 100 + a + b;
    const ok = vars.balance === expected;
    step(
      mode === "atomic" ? "db.execute" : mode === "lock" ? "# releases the lock" : "# unprotected",
      ok
        ? `Final balance ${vars.balance}: both deposits are there.`
        : `Final balance ${vars.balance}, but it should be ${expected}.`,
      { status: { db: ok ? "hit" : "miss" } },
    );
    return frames;
  },
});
