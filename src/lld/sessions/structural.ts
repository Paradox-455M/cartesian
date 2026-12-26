import { defineAlgorithm, type ArchInput } from "../../engine/types";
import { scene } from "./scene";

const decoratorSource = `class Coffee:
    def cost(self):
        return 50

    def name(self):
        return "coffee"

class Milk:
    def __init__(self, drink):
        self.drink = drink

    def cost(self):
        return self.drink.cost() + 10

    def name(self):
        return self.drink.name() + " + milk"

class Syrup:
    def __init__(self, drink):
        self.drink = drink

    def cost(self):
        return self.drink.cost() + 15

    def name(self):
        return self.drink.name() + " + syrup"`;

const SPOTS = [
  { x: 87, y: 46 },
  { x: 87, y: 27 },
  { x: 87, y: 8 },
  { x: 50, y: 8 },
  { x: 50, y: 27 },
];
const EXTRA: Record<string, { cls: string; price: number }> = {
  m: { cls: "Milk", price: 10 },
  s: { cls: "Syrup", price: 15 },
};

/** `l0` is the coffee; `l1`, `l2`… wrap the layer before. */
const layers = (extras: string): ArchInput => {
  const names = ["Coffee", ...[...extras].map((e) => EXTRA[e].cls)];
  return {
    nodes: [
      { id: "caller", label: "Caller", x: 12, y: 46, kind: "client" },
      ...names.map((label, i) => ({ id: `l${i}`, label, ...SPOTS[i] })),
    ],
    links: names.map((_, i): [string, string] =>
      i === names.length - 1 ? ["caller", `l${i}`] : [`l${i + 1}`, `l${i}`],
    ),
  };
};

export const decorator = defineAlgorithm<{ extras: string }>({
  id: "lld-decorator",
  title: "Decorator: wrap to add behaviour",
  blurb:
    "Each extra wraps a drink and looks like a drink. Any stack of extras works without a class per combination.",
  badges: ["decorator"],
  source: decoratorSource,
  fields: [
    {
      key: "extras",
      label: "Extras, in order",
      kind: "text",
      maxLen: 4,
      allowed: /^[ms]*$/,
      hint: "m milk, s syrup",
    },
  ],
  defaultInput: { extras: "msm" },
  arch: ({ extras }) => layers(extras),
  trace({ extras }) {
    const s = scene(decoratorSource);
    const n = extras.length;
    for (let i = 1; i <= n; i++) s.absent.add(`l${i}`);
    s.step("class Coffee:", "Start with a plain coffee.", { on: ["l0"] });
    [...extras].forEach((e, i) => {
      s.absent.delete(`l${i + 1}`);
      s.step("self.drink = drink", `${EXTRA[e].cls} wraps what was there and keeps hold of it.`, {
        call: [`l${i + 1}`, `l${i}`],
        on: [`l${i + 1}`],
        after: `class ${EXTRA[e].cls}`,
      });
    });
    for (let i = n; i >= 1; i--) {
      const e = EXTRA[extras[i - 1]];
      s.step(
        `return self.drink.cost() + ${e.price}`,
        `${e.cls} first asks the layer inside what it costs.`,
        { call: [i === n ? "caller" : `l${i + 1}`, `l${i}`], on: [`l${i}`] },
      );
    }
    let cost = 50;
    s.fields.l0 = "cost 50";
    s.step("return 50", "The innermost drink answers without asking anyone.", {
      call: [n ? "l1" : "caller", "l0"],
      on: ["l0"],
      vars: { cost },
    });
    [...extras].forEach((e, i) => {
      cost += EXTRA[e].price;
      s.fields[`l${i + 1}`] = `cost ${cost}`;
      s.step(
        `return self.drink.cost() + ${EXTRA[e].price}`,
        `On the way out, ${EXTRA[e].cls} adds ${EXTRA[e].price}.`,
        { call: [`l${i + 1}`, i === n - 1 ? "caller" : `l${i + 2}`], vars: { cost } },
      );
    });
    const name = ["coffee", ...[...extras].map((e) => EXTRA[e].cls.toLowerCase())].join(" + ");
    s.output.push(`${name}: ${cost}`);
    s.step('return "coffee"', "The name is built the same way, from the inside out.", {
      on: ["l0"],
      vars: { cost },
    });
    return s.frames;
  },
});

const adapterSource = `class OldBank:
    # A library you cannot change: whole rupees in, a status code out.
    def make_payment(self, rupees):
        return 0 if rupees <= 1000 else 7

class BankAdapter:
    def __init__(self, bank):
        self.bank = bank

    def pay(self, paise):
        if paise % 100:
            return False
        code = self.bank.make_payment(paise // 100)
        return code == 0

class Checkout:
    def __init__(self, gateway):
        self.gateway = gateway

    def buy(self, paise):
        if self.gateway.pay(paise):
            return f"paid {paise}"
        return f"declined {paise}"`;

const adapterArch: ArchInput = {
  nodes: [
    { id: "checkout", label: "Checkout", x: 12, y: 28, kind: "client" },
    { id: "adapter", label: "BankAdapter", x: 50, y: 28 },
    { id: "bank", label: "OldBank", x: 87, y: 28, kind: "store" },
  ],
  links: [
    ["checkout", "adapter"],
    ["adapter", "bank"],
  ],
};

export const adapter = defineAlgorithm<{ amounts: number[] }>({
  id: "lld-adapter",
  title: "Adapter: fit an interface you cannot change",
  blurb:
    "Checkout works in paise and true or false. The old bank wants rupees and returns codes. The adapter translates.",
  badges: ["adapter"],
  source: adapterSource,
  fields: [
    { key: "amounts", label: "Amounts (paise)", kind: "numbers", maxLen: 4, min: 100, max: 200000 },
  ],
  defaultInput: { amounts: [5000, 150, 120000] },
  arch: () => adapterArch,
  trace({ amounts }) {
    const s = scene(adapterSource);
    s.step("self.bank = bank", "The adapter holds the old object.", {
      call: ["adapter", "bank"],
      on: ["adapter"],
    });
    for (const paise of amounts as number[]) {
      const vars = { paise };
      s.step("self.gateway.pay(paise)", "Checkout speaks its own language: pay(paise).", {
        call: ["checkout", "adapter"],
        vars,
      });
      let ok = false;
      if (paise % 100) {
        s.step("return False", "The bank cannot take part of a rupee, so the adapter says no.", {
          on: ["adapter"],
          vars,
        });
      } else {
        const rupees = paise / 100;
        const code = rupees <= 1000 ? 0 : 7;
        s.step("code = self.bank.make_payment", "Convert to rupees and call the old method.", {
          call: ["adapter", "bank"],
          vars,
        });
        s.step("return 0 if rupees", `The bank answers with code ${code}.`, {
          on: ["bank"],
          vars: { rupees, code },
        });
        ok = code === 0;
        s.step("return code == 0", "The code becomes true or false.", {
          call: ["adapter", "checkout"],
          vars: { ...vars, code },
        });
      }
      s.output.push(`${ok ? "paid" : "declined"} ${paise}`);
      s.step(ok ? 'return f"paid' : 'return f"declined', "Checkout never learnt about codes.", {
        on: ["checkout"],
        vars,
      });
    }
    return s.frames;
  },
});
