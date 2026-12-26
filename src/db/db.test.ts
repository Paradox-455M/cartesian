/// <reference types="node" />
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { Cell, Field } from "../engine/types";
import { hrefFor, parseHash } from "../hooks/useRoute";
import { OPEN } from "../tracks/counts";
import { db } from "../tracks/db";
import { itemsFor } from "../tracks/types";
import { dbChapters } from "./chapters";
import { dbLessons } from "./lessons";
import { questions } from "./questions";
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

/** Each session on its default input, on empty input and on many random ones. */
const cases = sessions.flatMap((s) => {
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
    ...Array.from({ length: 200 }, () =>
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

const results: (Cell[][] | string)[] = JSON.parse(
  execFileSync("python3", [fileURLToPath(new URL("python_check.py", import.meta.url))], {
    input: JSON.stringify([
      ...cases.map((c) => c.run),
      ...questions.map((q) =>
        "ddl" in q
          ? { ddl: q.ddl, accepts: q.accepts, rejects: q.rejects, plans: q.plans }
          : { sql: q.solution, tables: q.tables },
      ),
    ]),
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  }),
);

/** Averages can differ in the last digit between the two languages. */
const rounded = (rows: Cell[][] | string) =>
  typeof rows === "string"
    ? rows
    : rows.map((r) => r.map((v) => (typeof v === "number" ? Number(v.toFixed(9)) : v)));

describe("DB sessions", () => {
  it.each(sessions.map((s) => s.id))("%s: the trace ends with what the code returns", (id) => {
    const s = sessions.find((x) => x.id === id)!;
    cases.forEach((c, i) => {
      if (c.id !== id) return;
      const frames = s.trace(c.input);
      const shown = frames[frames.length - 1].tables!.find((t) => t.name === "Result")!.rows;
      expect(rounded(shown), JSON.stringify(c.input)).toEqual(rounded(results[i]));
    });
  });

  it.each(sessions.map((s) => s.id))("%s: frames point at real lines", (id) => {
    const s = sessions.find((x) => x.id === id)!;
    const lines = s.source.split("\n").length;
    if ("tables" in s) expect(s.source).toContain("ORDER BY");
    for (const f of s.trace(s.defaultInput)) {
      expect(f.line).toBeGreaterThanOrEqual(1);
      expect(f.line).toBeLessThanOrEqual(lines);
      expect(f.note.length).toBeGreaterThan(0);
    }
  });
});

describe("DB content", () => {
  it("matches the open chapter count used by routing", () => {
    expect(dbChapters.filter((c) => c.algorithmIds.length).map((c) => c.n)).toEqual(
      Array.from({ length: OPEN.db }, (_, i) => i + 1),
    );
  });

  it("gives each open chapter a lesson, two sessions, two problems and four questions", () => {
    for (const c of dbChapters.slice(0, OPEN.db)) {
      const lessons = dbLessons.filter((l) => l.n === c.n);
      expect(lessons).toHaveLength(1);
      expect(lessons[0].interview).toHaveLength(4);
      expect(c.algorithmIds).toHaveLength(2);
      for (const id of c.algorithmIds) expect(db.sessionById(id)?.id).toBe(id);
      expect(itemsFor(db, c.n)).toHaveLength(2);
    }
  });

  it("has unique, routable problems whose SQL does what is stated", () => {
    expect(new Set(questions.map((q) => q.slug)).size).toBe(questions.length);
    questions.forEach((q, i) => {
      expect(results[cases.length + i], q.slug).toEqual("ddl" in q ? [] : q.result.rows);
      if ("ddl" in q) {
        if (q.diagram) expect(q.diagram.startsWith("erDiagram"), q.slug).toBe(true);
        expect(q.rejects.length + (q.plans?.length ?? 0), q.slug).toBeGreaterThan(1);
      }
      const route = { track: "db", page: "question", slug: q.slug } as const;
      expect(parseHash(hrefFor(route))).toEqual(route);
    });
  });

  it("routes within the track", () => {
    expect(parseHash("#/db")).toEqual({ track: "db", page: "roadmap" });
    expect(parseHash("#/db/chapter/2")).toEqual({ track: "db", page: "chapter", n: 2 });
    expect(parseHash(`#/db/chapter/${OPEN.db + 1}`)).toEqual({ track: "db", page: "roadmap" });
    expect(hrefFor({ track: "db", page: "practice" })).toBe("#/db/practice");
  });
});
