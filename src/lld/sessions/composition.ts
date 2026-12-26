import { defineAlgorithm, type ArchInput, type Field } from "../../engine/types";
import { scene } from "./scene";

const FORMATS = [
  { value: "text", label: "Text" },
  { value: "csv", label: "CSV" },
];
const TARGETS = [
  { value: "screen", label: "Screen" },
  { value: "email", label: "Email" },
];
const fields: Field[] = [
  { key: "format", label: "Format", kind: "choice", options: FORMATS },
  { key: "delivery", label: "Send to", kind: "choice", options: TARGETS },
  { key: "ids", label: "Report numbers", kind: "numbers", maxLen: 3, min: 1, max: 9 },
];
type Input = { format: string; delivery: string; ids: number[] };
const defaultInput: Input = { format: "csv", delivery: "email", ids: [1, 2] };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

const beforeSource = `class Report:
    def __init__(self, title):
        self.title = title

class TextScreenReport(Report):
    def publish(self):
        return f"screen: {self.title}"

class TextEmailReport(Report):
    def publish(self):
        return f"email: {self.title}"

class CsvScreenReport(Report):
    def publish(self):
        return f"screen: title,{self.title}"

class CsvEmailReport(Report):
    def publish(self):
        return f"email: title,{self.title}"`;

const COMBOS = ["TextScreen", "TextEmail", "CsvScreen", "CsvEmail"];
const comboArch: ArchInput = {
  nodes: [
    { id: "caller", label: "Caller", x: 14, y: 28, kind: "client" },
    ...COMBOS.map((c, i) => ({ id: c, label: c, x: 78, y: 7 + i * 15 })),
  ],
  links: COMBOS.map((c): [string, string] => ["caller", c]),
};

export const reportBefore = defineAlgorithm<Input>({
  id: "lld-report-before",
  title: "Before: a class for every combination",
  blurb:
    "Two formats and two destinations already need four subclasses. A third format would add two more.",
  badges: ["inheritance", "not DRY"],
  source: beforeSource,
  fields,
  defaultInput,
  arch: () => comboArch,
  trace({ format, delivery, ids }) {
    const s = scene(beforeSource);
    const combo = cap(format) + cap(delivery);
    s.step("class Report:", "Each pairing of format and destination has its own subclass.");
    for (const id of ids) {
      const vars = { title: `R${id}` };
      s.fields[combo] = `title = R${id}`;
      s.step("self.title = title", `The caller has to pick the exact class: ${combo}Report.`, {
        call: ["caller", combo],
        vars,
      });
      const body = format === "csv" ? `title,R${id}` : `R${id}`;
      s.output.push(`${delivery}: ${body}`);
      s.step(
        "return f",
        "Formatting and sending are welded into one line, copied between siblings.",
        {
          call: [combo, "caller"],
          on: [combo],
          vars,
          after: `class ${combo}Report`,
        },
      );
    }
    return s.frames;
  },
});

const afterSource = `class Text:
    def render(self, title):
        return title

class Csv:
    def render(self, title):
        return f"title,{title}"

class Screen:
    def send(self, body):
        return f"screen: {body}"

class Email:
    def send(self, body):
        return f"email: {body}"

class Report:
    def __init__(self, title, format, delivery):
        self.title = title
        self.format = format
        self.delivery = delivery

    def publish(self):
        body = self.format.render(self.title)
        return self.delivery.send(body)`;

const afterArch = (format: string, delivery: string): ArchInput => ({
  nodes: [
    { id: "caller", label: "Caller", x: 12, y: 28, kind: "client" },
    { id: "report", label: "Report", x: 48, y: 28 },
    { id: "format", label: cap(format), x: 86, y: 10 },
    { id: "delivery", label: cap(delivery), x: 86, y: 46 },
  ],
  links: [
    ["caller", "report"],
    ["report", "format"],
    ["report", "delivery"],
  ],
});

export const reportAfter = defineAlgorithm<Input>({
  id: "lld-report-after",
  title: "After: compose the parts",
  blurb:
    "A report has a format and a destination. Any format works with any destination, so nothing multiplies.",
  badges: ["composition", "DRY"],
  source: afterSource,
  fields,
  defaultInput,
  arch: ({ format, delivery }) => afterArch(format, delivery),
  trace({ format, delivery, ids }) {
    const s = scene(afterSource);
    s.step("class Report:", "One Report class, handed the two parts it needs.", { on: ["report"] });
    for (const id of ids) {
      const vars = { title: `R${id}` };
      s.fields.report = `title = R${id}`;
      s.step("def publish", "The caller only ever talks to Report.", {
        call: ["caller", "report"],
        vars,
      });
      const body = format === "csv" ? `title,R${id}` : `R${id}`;
      s.step(
        format === "csv" ? 'return f"title,' : "return title$",
        "The format turns the title into a body.",
        { call: ["report", "format"], on: ["format"], vars: { ...vars, body } },
      );
      s.output.push(`${delivery}: ${body}`);
      s.step(`return f"${delivery}: `, "The destination sends it, whatever the format was.", {
        call: ["report", "delivery"],
        on: ["delivery"],
        vars: { ...vars, body },
      });
    }
    return s.frames;
  },
});
