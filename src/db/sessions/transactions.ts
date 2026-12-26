import { pySession } from "./python";
import { table, view } from "./sql";

const schedule = {
  key: "schedule",
  label: "Whose turn it is",
  kind: "text" as const,
  maxLen: 8,
  allowed: /^[AB]*$/,
  hint: "the letters A and B",
};

export const lostUpdate = pySession<{ schedule: string; mode: string }>({
  id: "db-lost-update",
  title: "Two withdrawals at once",
  blurb: "Each transaction reads the balance, then writes. The order of turns decides the damage.",
  badges: ["isolation"],
  source: `def withdraw(schedule, mode):
    balance, version = 100, 1
    seen = {}                      # what each transaction read
    done = []
    for name in schedule:          # whose turn it is
        if name in done:
            continue
        if name not in seen:
            seen[name] = (balance, version)     # SELECT
            continue
        read, read_version = seen[name]
        if mode == "atomic":
            balance = balance - 30              # SET balance = balance - 30
        elif mode == "plain":
            balance = read - 30                 # SET balance = <computed>
        elif version == read_version:
            balance = read - 30                 # ... WHERE version = <seen>
        else:
            del seen[name]                      # 0 rows updated: start again
            continue
        version += 1
        done.append(name)
    return [[balance, len(done)]]`,
  fields: [
    schedule,
    {
      key: "mode",
      label: "How the write is made",
      kind: "choice",
      options: [
        { value: "plain", label: "write what was computed" },
        { value: "atomic", label: "balance = balance - 30" },
        { value: "version", label: "check a version column" },
      ],
    },
  ],
  defaultInput: { schedule: "ABABAB", mode: "plain" },
  call: ({ schedule, mode }) => `withdraw(${JSON.stringify(schedule)}, ${JSON.stringify(mode)})`,
  run({ schedule, mode }, step) {
    let balance = 100;
    let version = 1;
    const seen = new Map<string, [number, number]>();
    const done: string[] = [];
    const state = () => ({
      tables: [
        view(table("accounts", ["balance", "version"], [[balance, version]])),
        view(
          table(
            "what each transaction read",
            ["transaction", "balance", "version", "committed"],
            ["A", "B"].map((n) => [
              n,
              seen.get(n)?.[0] ?? null,
              seen.get(n)?.[1] ?? null,
              done.includes(n) ? "yes" : "no",
            ]),
          ),
        ),
      ],
    });
    step(
      "balance, version = 100, 1",
      "The account holds 100. A and B each want to take 30.",
      state(),
    );
    for (const name of schedule) {
      if (done.includes(name)) {
        step("if name in done", `${name} has already committed.`, state());
      } else if (!seen.has(name)) {
        seen.set(name, [balance, version]);
        step("# SELECT", `${name} reads ${balance}.`, state());
      } else {
        const [read, readVersion] = seen.get(name)!;
        if (mode === "atomic") {
          balance -= 30;
          step(
            "# SET balance = balance - 30",
            `${name} subtracts from whatever is there now: ${balance}.`,
            state(),
          );
        } else if (mode === "plain") {
          balance = read - 30;
          step(
            "# SET balance = <computed>",
            `${name} writes ${read} - 30 = ${balance}, whatever happened since it read.`,
            state(),
          );
        } else if (version === readVersion) {
          balance = read - 30;
          step(
            "# ... WHERE version",
            `The version is still ${version}, so ${name}'s write applies: ${balance}.`,
            state(),
          );
        } else {
          seen.delete(name);
          step(
            "# 0 rows updated",
            `The row changed since ${name} read it. Nothing is written; ${name} must start again with a new transaction.`,
            state(),
          );
          continue;
        }
        version++;
        done.push(name);
      }
    }
    const expected = 100 - 30 * done.length;
    step(
      "return",
      balance === expected
        ? `${done.length} withdrawal(s) committed and the balance is right.`
        : `${done.length} committed, but the balance is ${balance}, not ${expected}. An update was lost.`,
      { tables: [view(table("Result", ["balance", "committed"], [[balance, done.length]]))] },
    );
  },
});

export const writeSkew = pySession<{ schedule: string; level: string }>({
  id: "db-write-skew",
  title: "Write skew: nobody on call",
  blurb:
    "Two doctors each check that another is on call, then leave. A simplified model of snapshots.",
  badges: ["isolation"],
  source: `def on_call(schedule, level):
    doctors = {"A": True, "B": True}
    version = 0
    snap, status = {}, {}
    for name in schedule:
        if name in status:
            continue
        if name not in snap:
            snap[name] = (dict(doctors), version)   # BEGIN, SELECT
            continue
        seen, read_version = snap[name]
        if level == "serializable" and version != read_version:
            status[name] = "aborted"
        elif sum(seen.values()) >= 2:
            doctors[name] = False                   # UPDATE own row
            version += 1
            status[name] = "committed"
        else:
            status[name] = "committed"              # stays on call
    return [[sum(doctors.values()), list(status.values()).count("aborted")]]`,
  fields: [
    schedule,
    {
      key: "level",
      label: "Isolation level",
      kind: "choice",
      options: [
        { value: "snapshot", label: "snapshot (PostgreSQL repeatable read)" },
        { value: "serializable", label: "serializable" },
      ],
    },
  ],
  defaultInput: { schedule: "ABAB", level: "snapshot" },
  call: ({ schedule, level }) => `on_call(${JSON.stringify(schedule)}, ${JSON.stringify(level)})`,
  run({ schedule, level }, step) {
    const doctors = new Map([
      ["A", true],
      ["B", true],
    ]);
    let version = 0;
    const snap = new Map<string, [number, number]>();
    const status = new Map<string, string>();
    const count = () => [...doctors.values()].filter(Boolean).length;
    const state = () => ({
      tables: [
        view(
          table(
            "doctors",
            ["name", "on_call"],
            [...doctors].map(([n, on]) => [n, on ? "yes" : "no"]),
          ),
        ),
        view(
          table(
            "transactions",
            ["name", "saw on call", "outcome"],
            ["A", "B"].map((n) => [n, snap.get(n)?.[0] ?? null, status.get(n) ?? "open"]),
          ),
        ),
      ],
    });
    step("doctors = ", "Rule: at least one doctor stays on call.", state());
    for (const name of schedule) {
      if (status.has(name)) {
        step("if name in status", `${name} has finished.`, state());
        continue;
      }
      if (!snap.has(name)) {
        snap.set(name, [count(), version]);
        step("# BEGIN, SELECT", `${name} takes a snapshot and sees ${count()} on call.`, state());
        continue;
      }
      const [seen, read] = snap.get(name)!;
      if (level === "serializable" && version !== read) {
        status.set(name, "aborted");
        step(
          'status[name] = "aborted"',
          `What ${name} read has changed. It is aborted and must retry.`,
          state(),
        );
      } else if (seen >= 2) {
        doctors.set(name, false);
        version++;
        status.set(name, "committed");
        step(
          "# UPDATE own row",
          `${name} saw ${seen}, so leaves. It only changes its own row.`,
          state(),
        );
      } else {
        status.set(name, "committed");
        step("# stays on call", `${name} saw only ${seen}, so stays.`, state());
      }
    }
    const aborted = [...status.values()].filter((s) => s === "aborted").length;
    step(
      "return",
      count() === 0
        ? "Both left. Neither wrote a row the other wrote, so a snapshot saw no conflict."
        : `${count()} still on call.`,
      { tables: [view(table("Result", ["on_call", "aborted"], [[count(), aborted]]))] },
    );
  },
});
