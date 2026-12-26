import type { Field } from "../engine/types";
import { sessions } from "./sessions";

let seed = 7;
const rand = (n: number) => (seed = (seed * 48271) % 2147483647) % n;

function random(f: Field): unknown {
  if (f.kind === "numbers")
    return Array.from({ length: rand(f.maxLen + 1) }, () =>
      f.gaps && rand(4) === 0 ? null : f.min + rand(f.max - f.min + 1),
    );
  if (f.kind === "number") return f.min + rand(f.max - f.min + 1);
  if (f.kind === "choice") return f.options[rand(f.options.length)].value;
  const letters = [..."ABCDMP?abc"].filter((c) => f.allowed.test(c));
  return Array.from({ length: rand(f.maxLen + 1) }, () => letters[rand(letters.length)]).join("");
}

/** Each session on its default input, on empty input and on `count` random ones. */
export const casesFor = (count: number) =>
  sessions.flatMap((s) => {
    const empty = Object.fromEntries(
      s.fields.map((f) => [
        f.key,
        f.kind === "numbers"
          ? []
          : f.kind === "choice"
            ? f.options[0].value
            : f.kind === "number"
              ? f.min
              : "",
      ]),
    );
    const inputs = [
      s.defaultInput,
      empty,
      ...Array.from({ length: count }, () =>
        Object.fromEntries(s.fields.map((f) => [f.key, random(f)])),
      ),
    ];
    return inputs.map((input) => ({
      id: s.id,
      input,
      run:
        "tables" in s
          ? { sql: s.source, tables: s.tables(input) }
          : { source: s.source, call: s.call(input) },
    }));
  });
