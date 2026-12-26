import { defineAlgorithm, type ArchInput } from "../../engine/types";
import { scene } from "./scene";

const strategySource = `class Cheapest:
    def choose(self, options):
        return min(options, key=lambda o: o[1])

class Fastest:
    def choose(self, options):
        return min(options, key=lambda o: o[2])

class Shipping:
    def __init__(self, strategy):
        self.strategy = strategy

    def quote(self, options):
        name, price, days = self.strategy.choose(options)
        return f"{name}: {price} for {days} days"`;

const strategyArch = (strategy: string): ArchInput => ({
  nodes: [
    { id: "caller", label: "Caller", x: 12, y: 28, kind: "client" },
    { id: "shipping", label: "Shipping", x: 50, y: 28 },
    { id: "strategy", label: strategy === "cheap" ? "Cheapest" : "Fastest", x: 87, y: 28 },
  ],
  links: [
    ["caller", "shipping"],
    ["shipping", "strategy"],
  ],
});

type Prices = { strategy: string; post: number; courier: number; air: number };

export const strategy = defineAlgorithm<Prices>({
  id: "lld-strategy",
  title: "Strategy: swap the algorithm",
  blurb:
    "Shipping does not know how an option is picked. It is given a strategy and asks it to choose.",
  badges: ["strategy"],
  source: strategySource,
  fields: [
    {
      key: "strategy",
      label: "Strategy",
      kind: "choice",
      options: [
        { value: "cheap", label: "Cheapest" },
        { value: "fast", label: "Fastest" },
      ],
    },
    { key: "post", label: "Post (5 days)", kind: "number", min: 1, max: 999 },
    { key: "courier", label: "Courier (2 days)", kind: "number", min: 1, max: 999 },
    { key: "air", label: "Air (1 day)", kind: "number", min: 1, max: 999 },
  ],
  defaultInput: { strategy: "cheap", post: 40, courier: 90, air: 200 },
  arch: ({ strategy }) => strategyArch(strategy),
  trace({ strategy, post, courier, air }) {
    const s = scene(strategySource);
    const options: [string, number, number][] = [
      ["post", post, 5],
      ["courier", courier, 2],
      ["air", air, 1],
    ];
    const by = strategy === "cheap" ? 1 : 2;
    const cls = strategy === "cheap" ? "Cheapest" : "Fastest";
    s.step("self.strategy = strategy", `Shipping is handed a ${cls} object.`, {
      on: ["shipping"],
    });
    s.step("def quote", "The caller asks for a quote.", { call: ["caller", "shipping"] });
    s.step("self.strategy.choose(options)", "Shipping delegates the decision.", {
      call: ["shipping", "strategy"],
    });
    const [name, price, days] = options.reduce((a, b) => ((b[by] as number) < a[by] ? b : a));
    s.step(
      "return min(options",
      `${cls} compares by ${strategy === "cheap" ? "price" : "days"} and picks ${name}.`,
      { on: ["strategy"], after: `class ${cls}` },
    );
    s.output.push(`${name}: ${price} for ${days} days`);
    s.step('return f"{name}', "The answer goes back. Change the strategy and compare.", {
      call: ["shipping", "caller"],
      vars: { name, price, days },
    });
    return s.frames;
  },
});

const observerSource = `class Stock:
    def __init__(self):
        self.watchers = []

    def subscribe(self, watcher):
        self.watchers.append(watcher)

    def set_price(self, price):
        for watcher in self.watchers:
            watcher.update(price)

class Display:
    def __init__(self, log):
        self.log = log

    def update(self, price):
        self.log.append(f"display: {price}")

class Alert:
    def __init__(self, limit, log):
        self.limit = limit
        self.log = log

    def update(self, price):
        if price > self.limit:
            self.log.append(f"alert: {price} is above {self.limit}")`;

const observerArch: ArchInput = {
  nodes: [
    { id: "feed", label: "Price feed", x: 12, y: 28, kind: "client" },
    { id: "stock", label: "Stock", x: 50, y: 28 },
    { id: "display", label: "Display", x: 87, y: 10 },
    { id: "alert", label: "Alert", x: 87, y: 46 },
  ],
  links: [
    ["feed", "stock"],
    ["stock", "display"],
    ["stock", "alert"],
  ],
};

export const observer = defineAlgorithm<{ limit: number; prices: number[] }>({
  id: "lld-observer",
  title: "Observer: tell whoever is listening",
  blurb:
    "The stock keeps a list of watchers and notifies each. It never needs to know what they do.",
  badges: ["observer"],
  source: observerSource,
  fields: [
    { key: "limit", label: "Alert above", kind: "number", min: 1, max: 100 },
    { key: "prices", label: "Prices", kind: "numbers", maxLen: 5, min: 1, max: 100 },
  ],
  defaultInput: { limit: 50, prices: [40, 55, 48] },
  arch: () => observerArch,
  trace({ limit, prices }) {
    const s = scene(observerSource);
    s.fields.alert = `limit = ${limit}`;
    s.fields.stock = "0 watchers";
    s.step("self.watchers = []", "Nobody is listening yet.", { on: ["stock"] });
    ["display", "alert"].forEach((w, i) => {
      s.fields.stock = `${i + 1} watcher(s)`;
      s.step("self.watchers.append(watcher)", `The ${w} signs up.`, { call: [w, "stock"] });
    });
    for (const price of prices as number[]) {
      const vars = { price };
      s.step("def set_price", `A new price arrives: ${price}.`, {
        call: ["feed", "stock"],
        vars,
      });
      s.step("watcher.update(price)", "Tell the first watcher.", {
        call: ["stock", "display"],
        vars,
      });
      s.output.push(`display: ${price}`);
      s.step('self.log.append(f"display', "The display shows every price.", {
        on: ["display"],
        vars,
      });
      s.step("watcher.update(price)", "Tell the next one.", { call: ["stock", "alert"], vars });
      const high = price > limit;
      s.step("if price > self.limit", `The alert has its own rule: ${price} > ${limit}?`, {
        on: ["alert"],
        vars,
      });
      if (high) {
        s.output.push(`alert: ${price} is above ${limit}`);
        s.step('self.log.append(f"alert', "It is, so it raises an alert.", {
          on: ["alert"],
          vars,
        });
      }
    }
    return s.frames;
  },
});
