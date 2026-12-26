import { defineAlgorithm, type ArchInput, type Field } from "../../engine/types";
import { scene } from "./scene";

const KINDS: Record<string, { name: string; cls: string; percent: number }> = {
  r: { name: "regular", cls: "Regular", percent: 100 },
  m: { name: "member", cls: "Member", percent: 90 },
  s: { name: "staff", cls: "Staff", percent: 70 },
};

const fields: Field[] = [
  {
    key: "orders",
    label: "Customers",
    kind: "text",
    maxLen: 6,
    allowed: /^[rms]*$/,
    hint: "r regular, m member, s staff",
  },
  { key: "amount", label: "Order amount", kind: "number", min: 10, max: 1000 },
];

type Input = { orders: string; amount: number };
const defaultInput: Input = { orders: "rms", amount: 200 };
const total = (kind: string, amount: number) => Math.floor((amount * KINDS[kind].percent) / 100);

const beforeSource = `class Checkout:
    def __init__(self):
        self.saved = []

    def place(self, customer, amount):
        if customer == "regular":
            total = amount
        elif customer == "member":
            total = amount * 90 // 100
        elif customer == "staff":
            total = amount * 70 // 100
        else:
            raise ValueError(customer)
        line = f"{customer}: pay {total}"
        self.save(line)
        return line

    def save(self, line):
        self.saved.append(line)`;

const beforeArch: ArchInput = {
  nodes: [
    { id: "shop", label: "Shop", x: 16, y: 26, kind: "client" },
    { id: "checkout", label: "Checkout", x: 70, y: 26 },
  ],
  links: [["shop", "checkout"]],
};

export const checkoutBefore = defineAlgorithm<Input>({
  id: "lld-checkout-before",
  title: "Before: one class does everything",
  blurb:
    "Pricing, formatting and saving live in one class. A new kind of customer means editing working code.",
  badges: ["breaks SRP", "breaks OCP"],
  source: beforeSource,
  fields,
  defaultInput,
  arch: () => beforeArch,
  trace({ orders, amount }) {
    const s = scene(beforeSource);
    s.fields.checkout = "saved: 0";
    s.step("self.saved = []", "One object holds the rules, the text format and the storage.", {
      on: ["checkout"],
    });
    let saved = 0;
    for (const k of orders) {
      const { name } = KINDS[k];
      const vars = { customer: name, amount };
      s.step("def place", `A ${name} customer checks out.`, { call: ["shop", "checkout"], vars });
      const tests = ["regular", "member", "staff"];
      for (const t of tests.slice(0, tests.indexOf(name) + 1)) {
        s.step(
          `customer == "${t}"`,
          t === name
            ? `This branch matches. Every new kind lengthens this chain.`
            : `Not ${t}, keep looking.`,
          { on: ["checkout"], vars },
        );
      }
      const pay = total(k, amount);
      const all = { ...vars, total: pay };
      const rule =
        k === "r" ? "total = amount$" : k === "m" ? "amount * 90 // 100" : "amount * 70 // 100";
      s.step(rule, "Pricing rule: the first reason this class might change.", {
        on: ["checkout"],
        vars: all,
      });
      s.step('line = f"', "Receipt wording: a second reason to change.", {
        on: ["checkout"],
        vars: all,
      });
      s.fields.checkout = `saved: ${++saved}`;
      s.step("self.saved.append(line)", "Storage: a third reason to change.", {
        on: ["checkout"],
        vars: all,
      });
      s.output.push(`${name}: pay ${pay}`);
      s.step("return line", "The receipt goes back to the shop.", {
        call: ["checkout", "shop"],
        vars: all,
      });
    }
    return s.frames;
  },
});

const afterSource = `class Regular:
    def apply(self, amount):
        return amount

class Member:
    def apply(self, amount):
        return amount * 90 // 100

class Staff:
    def apply(self, amount):
        return amount * 70 // 100

class Receipts:
    def __init__(self):
        self.saved = []

    def save(self, line):
        self.saved.append(line)

class Checkout:
    def __init__(self, rules, receipts):
        self.rules = rules
        self.receipts = receipts

    def place(self, customer, amount):
        rule = self.rules[customer]
        total = rule.apply(amount)
        line = f"{customer}: pay {total}"
        self.receipts.save(line)
        return line`;

const afterArch: ArchInput = {
  nodes: [
    { id: "shop", label: "Shop", x: 12, y: 28, kind: "client" },
    { id: "checkout", label: "Checkout", x: 48, y: 28 },
    { id: "r", label: "Regular", x: 87, y: 8 },
    { id: "m", label: "Member", x: 87, y: 27 },
    { id: "s", label: "Staff", x: 87, y: 46 },
    { id: "receipts", label: "Receipts", x: 48, y: 50, kind: "store" },
  ],
  links: [
    ["shop", "checkout"],
    ["checkout", "r"],
    ["checkout", "m"],
    ["checkout", "s"],
    ["checkout", "receipts"],
  ],
};

export const checkoutAfter = defineAlgorithm<Input>({
  id: "lld-checkout-after",
  title: "After: one job per class",
  blurb:
    "Each pricing rule is its own class and saving has its own too. A new rule is a new class; Checkout does not change.",
  badges: ["SRP", "OCP"],
  source: afterSource,
  fields,
  defaultInput,
  arch: () => afterArch,
  trace({ orders, amount }) {
    const s = scene(afterSource);
    s.fields.receipts = "saved: 0";
    s.step("self.rules = rules", "Checkout is handed its rules instead of containing them.", {
      on: ["checkout"],
    });
    let saved = 0;
    for (const k of orders) {
      const { name, cls } = KINDS[k];
      const vars = { customer: name, amount };
      s.step("def place", `A ${name} customer checks out.`, { call: ["shop", "checkout"], vars });
      s.step("rule = self.rules[customer]", `Look up the rule. No if chain to edit.`, {
        on: [k],
        vars,
      });
      const pay = total(k, amount);
      const all = { ...vars, total: pay };
      const line = k === "r" ? "return amount$" : "return amount * ";
      s.step(line, `${cls} only knows how to price its own kind.`, {
        call: ["checkout", k],
        on: [k],
        vars: all,
        after: `class ${cls}`,
      });
      s.step('line = f"', "Checkout just puts the steps in order.", {
        on: ["checkout"],
        vars: all,
      });
      s.fields.receipts = `saved: ${++saved}`;
      s.step("self.saved.append(line)", "Only Receipts knows how things are stored.", {
        call: ["checkout", "receipts"],
        vars: all,
      });
      s.output.push(`${name}: pay ${pay}`);
      s.step("return line", "The receipt goes back to the shop.", {
        call: ["checkout", "shop"],
        vars: all,
      });
    }
    return s.frames;
  },
});
