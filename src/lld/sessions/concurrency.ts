import { defineAlgorithm, type ArchInput, type Field } from "../../engine/types";
import { scene } from "./scene";

const fields: Field[] = [
  {
    key: "schedule",
    label: "Who runs next",
    kind: "text",
    maxLen: 8,
    allowed: /^[ab]*$/,
    hint: "a or b: which thread takes the next turn",
  },
  { key: "balance", label: "Balance", kind: "number", min: 0, max: 200 },
  { key: "amount", label: "Each withdraws", kind: "number", min: 10, max: 100 },
];
type Input = { schedule: string; balance: number; amount: number };
const defaultInput: Input = { schedule: "abab", balance: 100, amount: 80 };

const arch: ArchInput = {
  nodes: [
    { id: "a", label: "Thread A", x: 14, y: 10, kind: "client" },
    { id: "b", label: "Thread B", x: 14, y: 46, kind: "client" },
    { id: "account", label: "Account", x: 78, y: 28, kind: "store" },
  ],
  links: [
    ["a", "account"],
    ["b", "account"],
  ],
};

const raceSource = `class Account:
    def __init__(self, balance):
        self.balance = balance

    def withdraw(self, amount):
        if self.balance < amount:
            return "refused"
        seen = self.balance
        yield  # another thread may run here
        self.balance = seen - amount
        return "paid"`;

const lockSource = `class Account:
    def __init__(self, balance):
        self.balance = balance
        self.locked = False

    def withdraw(self, amount):
        while self.locked:
            yield  # wait for the lock
        self.locked = True
        if self.balance < amount:
            self.locked = False
            return "refused"
        seen = self.balance
        yield  # the other thread runs, but cannot get in
        self.balance = seen - amount
        self.locked = False
        return "paid"`;

/**
 * Plays two withdrawals turn by turn. A turn runs one thread until it pauses at a `yield`
 * or returns; after the schedule runs out, A and then B are run to the end.
 */
function play(withLock: boolean, { schedule, balance: start, amount }: Input) {
  const source = withLock ? lockSource : raceSource;
  const s = scene(source);
  let balance = start;
  let locked = false;
  const show = () => {
    s.fields.account = `${balance}${withLock ? (locked ? ", locked" : ", free") : ""}`;
  };
  show();
  s.step("self.balance = balance", "Two threads share one account.", { on: ["account"] });

  const threads = { a: { at: "start", seen: 0 }, b: { at: "start", seen: 0 } };
  const turn = (id: "a" | "b") => {
    const t = threads[id];
    const who = id.toUpperCase();
    if (t.at === "done") return;
    const vars = { amount };
    const say = (snippet: string, note: string, after?: string) =>
      s.step(snippet, `${who}: ${note}`, { call: [id, "account"], vars, after });
    const finish = (result: string) => {
      t.at = "done";
      s.fields[id] = result;
      s.output.push(`${who}: ${result}`);
    };
    if (t.at === "paused") {
      balance = t.seen - amount;
      show();
      say("self.balance = seen - amount", `writes ${t.seen} - ${amount} from what it saw earlier.`);
      if (withLock) {
        locked = false;
        show();
        say("self.locked = False", "releases the lock.", "self.balance = seen - amount");
      }
      finish("paid");
      say('return "paid"', "is told the money is paid.");
      return;
    }
    if (withLock) {
      if (locked) {
        s.fields[id] = "waiting";
        say("yield  # wait for the lock", "finds the account locked and has to wait.");
        return;
      }
      locked = true;
      show();
      say("self.locked = True", "takes the lock.");
    }
    say("if self.balance < amount", `checks: is ${balance} below ${amount}?`);
    if (balance < amount) {
      if (withLock) {
        locked = false;
        show();
        say("self.locked = False", "releases the lock.", "if self.balance < amount");
      }
      finish("refused");
      say('return "refused"', "is refused.");
      return;
    }
    t.seen = balance;
    t.at = "paused";
    s.fields[id] = `seen = ${balance}`;
    say("seen = self.balance", `remembers the balance, ${balance}.`);
    say(
      withLock ? "yield  # the other" : "yield  # another",
      "is paused here. The other thread may run.",
    );
  };

  for (const id of schedule) turn(id as "a" | "b");
  for (const id of ["a", "b"] as const)
    for (let i = 0; i < 4 && threads[id].at !== "done"; i++) turn(id);
  // A thread still waiting when its turns ran out gets another go once the lock is free.
  for (const id of ["a", "b"] as const)
    for (let i = 0; i < 4 && threads[id].at !== "done"; i++) turn(id);

  s.output.push(`balance: ${balance}`);
  const paid = s.output.filter((o) => o.endsWith("paid")).length;
  s.sum(`Both are done. ${paid} paid out of ${start}, leaving ${balance}.`, ["account"]);
  return s.frames;
}

export const race = defineAlgorithm<Input>({
  id: "lld-race",
  title: "Before: check, then act",
  blurb:
    "Each thread checks the balance and writes it later. If the other runs in between, money is paid twice.",
  badges: ["race condition"],
  source: raceSource,
  fields,
  defaultInput,
  arch: () => arch,
  trace: (input) => play(false, input),
});

export const lock = defineAlgorithm<Input>({
  id: "lld-lock",
  title: "After: hold a lock",
  blurb:
    "Only the lock holder may check and write, so the two steps cannot be split. Real code writes `with lock:`.",
  badges: ["mutual exclusion"],
  source: lockSource,
  fields,
  defaultInput,
  arch: () => arch,
  trace: (input) => play(true, input),
});
