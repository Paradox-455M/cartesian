import { defineAlgorithm, type ArchInput } from "../../engine/types";
import { scene } from "./scene";

const factorySource = `class JsonParser:
    def parse(self, name):
        return f"{name}: read as JSON"

class CsvParser:
    def parse(self, name):
        return f"{name}: read as CSV"

class ParserFactory:
    def __init__(self):
        self.types = {"json": JsonParser, "csv": CsvParser}

    def create(self, name):
        kind = name.split(".")[-1]
        if kind not in self.types:
            return None
        return self.types[kind]()

def load(factory, names):
    log = []
    for name in names:
        parser = factory.create(name)
        if parser is None:
            log.append(f"{name}: unsupported")
        else:
            log.append(parser.parse(name))
    return log`;

const factoryArch: ArchInput = {
  nodes: [
    { id: "load", label: "load()", x: 12, y: 28, kind: "client" },
    { id: "factory", label: "ParserFactory", x: 50, y: 28 },
    { id: "json", label: "JsonParser", x: 87, y: 10 },
    { id: "csv", label: "CsvParser", x: 87, y: 46 },
  ],
  links: [
    ["load", "factory"],
    ["factory", "json"],
    ["factory", "csv"],
  ],
};

const EXT: Record<string, string> = { j: "json", c: "csv", x: "xml" };

export const factory = defineAlgorithm<{ files: string }>({
  id: "lld-factory",
  title: "Factory: decide which class in one place",
  blurb:
    "The caller asks for a parser by file name. Only the factory knows the concrete classes, so a new format changes one dictionary.",
  badges: ["factory"],
  source: factorySource,
  fields: [
    {
      key: "files",
      label: "File types",
      kind: "text",
      maxLen: 5,
      allowed: /^[jcx]*$/,
      hint: "j JSON, c CSV, x XML",
    },
  ],
  defaultInput: { files: "jcxj" },
  arch: () => factoryArch,
  trace({ files }) {
    const s = scene(factorySource);
    s.absent.add("json").add("csv");
    s.step("self.types = {", "The factory keeps a table from file type to class.", {
      on: ["factory"],
    });
    [...files].forEach((f, i) => {
      const kind = EXT[f];
      const name = `f${i + 1}.${kind}`;
      const vars = { name };
      s.step("parser = factory.create(name)", `load() asks for a parser for ${name}.`, {
        call: ["load", "factory"],
        vars,
      });
      if (kind === "xml") {
        s.step("return None", "No class is registered for xml.", {
          on: ["factory"],
          vars: { ...vars, kind },
        });
        s.output.push(`${name}: unsupported`);
        s.step("unsupported", "The caller handles the missing case.", { on: ["load"], vars });
        return;
      }
      s.absent.delete(kind);
      s.step("return self.types[kind]()", "The factory creates the object.", {
        call: ["factory", kind],
        on: [kind],
        vars: { ...vars, kind },
      });
      s.output.push(`${name}: read as ${kind.toUpperCase()}`);
      s.step(
        "log.append(parser.parse(name))",
        "load() uses it without knowing which class it got.",
        { on: [kind], vars },
      );
    });
    return s.frames;
  },
});

const builderSource = `class Pizza:
    def __init__(self, size, toppings):
        self.size = size
        self.toppings = toppings

    def describe(self):
        return f"{self.size} pizza: {', '.join(self.toppings) or 'plain'}"

class PizzaBuilder:
    def __init__(self):
        self.chosen_size = None
        self.toppings = []

    def size(self, size):
        self.chosen_size = size
        return self

    def add(self, topping):
        if len(self.toppings) == 3:
            raise ValueError("too many toppings")
        self.toppings.append(topping)
        return self

    def build(self):
        if self.chosen_size is None:
            raise ValueError("pick a size")
        return Pizza(self.chosen_size, list(self.toppings))`;

const builderArch: ArchInput = {
  nodes: [
    { id: "caller", label: "Caller", x: 12, y: 28, kind: "client" },
    { id: "builder", label: "PizzaBuilder", x: 50, y: 28 },
    { id: "pizza", label: "Pizza", x: 87, y: 28 },
  ],
  links: [
    ["caller", "builder"],
    ["builder", "pizza"],
  ],
};

const TOPPINGS: Record<string, string> = { c: "cheese", m: "mushroom", o: "olive" };

export const builder = defineAlgorithm<{ size: string; toppings: string }>({
  id: "lld-builder",
  title: "Builder: assemble, then check",
  blurb:
    "Options are collected one call at a time and the object is only created once they make sense together.",
  badges: ["builder"],
  source: builderSource,
  fields: [
    {
      key: "size",
      label: "Size",
      kind: "choice",
      options: [
        { value: "small", label: "Small" },
        { value: "large", label: "Large" },
        { value: "none", label: "Not chosen" },
      ],
    },
    {
      key: "toppings",
      label: "Toppings",
      kind: "text",
      maxLen: 5,
      allowed: /^[cmo]*$/,
      hint: "c cheese, m mushroom, o olive",
    },
  ],
  defaultInput: { size: "large", toppings: "cm" },
  arch: () => builderArch,
  trace({ size, toppings }) {
    const s = scene(builderSource);
    s.absent.add("pizza");
    const chosen: string[] = [];
    let picked: string | null = null;
    const show = () => (s.fields.builder = `${picked ?? "no size"}, ${chosen.length} topping(s)`);
    show();
    s.step("self.chosen_size = None", "The builder starts empty. No pizza exists yet.", {
      on: ["builder"],
    });
    if (size !== "none") {
      picked = size;
      show();
      s.step("self.chosen_size = size", "Each call records one choice and returns the builder.", {
        call: ["caller", "builder"],
        vars: { size },
      });
    }
    for (const t of toppings) {
      const vars = { topping: TOPPINGS[t] };
      s.step("def add", `Ask for ${TOPPINGS[t]}.`, { call: ["caller", "builder"], vars });
      if (chosen.length === 3) {
        s.output.push("error: too many toppings");
        s.step('raise ValueError("too many toppings")', "A rule is broken, so stop here.", {
          on: ["builder"],
          vars,
        });
        return s.frames;
      }
      chosen.push(TOPPINGS[t]);
      show();
      s.step("self.toppings.append(topping)", "Recorded.", { on: ["builder"], vars });
    }
    s.step("def build", "Now ask for the finished object.", { call: ["caller", "builder"] });
    if (picked === null) {
      s.output.push("error: pick a size");
      s.step(
        'raise ValueError("pick a size")',
        "A half made pizza is never handed out: build() refuses.",
        { on: ["builder"] },
      );
      return s.frames;
    }
    s.absent.delete("pizza");
    s.fields.pizza = `${chosen.length} topping(s)`;
    s.step("return Pizza(", "Everything is valid, so the Pizza is created with a copy.", {
      call: ["builder", "pizza"],
      on: ["pizza"],
    });
    s.output.push(`${picked} pizza: ${chosen.join(", ") || "plain"}`);
    s.step('return f"{self.size}', "The finished object describes itself.", { on: ["pizza"] });
    return s.frames;
  },
});
