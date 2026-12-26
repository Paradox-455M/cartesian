/// <reference types="node" />
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { Field } from "../engine/types";
import { hrefFor, parseHash } from "../hooks/useRoute";
import { OPEN } from "../tracks/counts";
import { lld } from "../tracks/lld";
import { itemsFor } from "../tracks/types";
import { lldChapters } from "./chapters";
import { lldLessons } from "./lessons";
import { questions } from "./questions";
import { sessions } from "./sessions";

const CHARACTERS = [..."abcdefghijklmnopqrstuvwxyzABCD123<>"];

/** Values that exercise a field: every option, the ends of a range, and many short strings. */
function samples(f: Field, fallback: unknown): unknown[] {
  if (f.kind === "number") return [f.min, fallback, f.max];
  if (f.kind === "choice") return f.options.map((o) => o.value);
  if (f.kind === "numbers") return [[], [f.min], Array(f.maxLen).fill(f.max), fallback];
  const letters = CHARACTERS.filter((c) => f.allowed.test(c));
  let seed = 1;
  const next = () => (seed = (seed * 48271) % 2147483647);
  const random = Array.from({ length: 80 }, () =>
    Array.from({ length: next() % (f.maxLen + 1) }, () => letters[next() % letters.length]).join(
      "",
    ),
  );
  return ["", letters.join("").slice(0, f.maxLen), fallback, ...random];
}

const cases = sessions.flatMap((s) =>
  s.fields
    .reduce<any[]>(
      (acc, f) =>
        acc.flatMap((input) =>
          samples(f, s.defaultInput[f.key]).map((v) => ({ ...input, [f.key]: v })),
        ),
      [s.defaultInput],
    )
    .map((input) => ({ id: s.id, source: s.source, input })),
);

/** The Python on screen is what people learn from, so it is run as well as displayed. */
const python: { outputs: unknown[]; errors: Record<string, string> } = JSON.parse(
  execFileSync("python3", [fileURLToPath(new URL("python_check.py", import.meta.url))], {
    input: JSON.stringify({
      cases,
      skeletons: Object.fromEntries(questions.map((q) => [q.slug, q.code])),
    }),
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  }),
);

describe("LLD sessions", () => {
  it.each(sessions.map((s) => s.id))("%s: the trace shows what the Python really does", (id) => {
    const s = sessions.find((x) => x.id === id)!;
    cases.forEach((c, i) => {
      if (c.id !== id) return;
      const frames = s.trace(c.input);
      const shown = frames[frames.length - 1].aux![0].items;
      expect(python.outputs[i], JSON.stringify(c.input)).toEqual(shown);
    });
  });

  it.each(sessions.map((s) => s.id))("%s: frames point at real lines and boxes", (id) => {
    const s = sessions.find((x) => x.id === id)!;
    const lines = s.source.split("\n").length;
    for (const { input } of cases.filter((c) => c.id === id)) {
      const ids = new Set(s.arch!(input).nodes.map((n) => n.id));
      for (const f of s.trace(input)) {
        expect(f.line).toBeGreaterThanOrEqual(1);
        expect(f.line).toBeLessThanOrEqual(lines);
        expect(f.note.length).toBeGreaterThan(0);
        for (const node of [
          ...Object.keys(f.arch!.status ?? {}),
          ...Object.keys(f.arch!.notes ?? {}),
          ...(f.arch!.hop ?? []),
        ])
          expect(ids, `${id}: ${node}`).toContain(node);
      }
    }
  });
});

describe("LLD content", () => {
  it("matches the open chapter count used by routing", () => {
    expect(lldChapters.filter((c) => c.algorithmIds.length).map((c) => c.n)).toEqual(
      Array.from({ length: OPEN.lld }, (_, i) => i + 1),
    );
  });

  it("gives each open chapter a lesson, two sessions and two questions", () => {
    for (const c of lldChapters.slice(0, OPEN.lld)) {
      expect(lldLessons.filter((l) => l.n === c.n)).toHaveLength(1);
      expect(c.algorithmIds).toHaveLength(2);
      for (const id of c.algorithmIds) expect(lld.sessionById(id)?.id).toBe(id);
      expect(itemsFor(lld, c.n)).toHaveLength(2);
    }
  });

  it("has complete questions with unique, routable slugs", () => {
    expect(new Set(questions.map((q) => q.slug)).size).toBe(questions.length);
    for (const q of questions) {
      for (const list of [q.requirements, q.classes, q.patterns, q.followUps, q.sources])
        expect(list.length, q.slug).toBeGreaterThan(0);
      expect(q.diagram.startsWith("classDiagram"), q.slug).toBe(true);
      expect(q.code, q.slug).toContain("assert");
      const route = { track: "lld", page: "question", slug: q.slug } as const;
      expect(parseHash(hrefFor(route))).toEqual(route);
    }
  });

  it("runs every question's code with its asserts", () => {
    expect(python.errors).toEqual({});
  });

  it("routes within the track", () => {
    expect(parseHash("#/lld")).toEqual({ track: "lld", page: "roadmap" });
    expect(parseHash("#/lld/practice")).toEqual({ track: "lld", page: "practice" });
    expect(parseHash("#/lld/chapter/2")).toEqual({ track: "lld", page: "chapter", n: 2 });
    expect(parseHash(`#/lld/chapter/${OPEN.lld + 1}`)).toEqual({ track: "lld", page: "roadmap" });
    expect(hrefFor({ track: "lld", page: "roadmap" })).toBe("#/lld");
  });
});
