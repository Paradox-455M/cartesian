import { describe, expect, it } from "vitest";
import { algorithms } from "../engine/registry";
import { chapters } from "./chapters";
import { lessons } from "./lessons";
import { problems, problemsFor } from "./problems";

describe("chapters", () => {
  it("are numbered 1..22 in order", () => {
    expect(chapters.map((c) => c.n)).toEqual(Array.from({ length: 22 }, (_, i) => i + 1));
  });

  it("only reference algorithms that exist", () => {
    const ids = new Set(algorithms.map((a) => a.id));
    for (const c of chapters)
      for (const id of c.algorithmIds) expect(ids, `${c.title} → ${id}`).toContain(id);
  });

  it("place every algorithm in exactly one chapter, and give every chapter a session", () => {
    for (const a of algorithms)
      expect(
        chapters.filter((c) => c.algorithmIds.includes(a.id)),
        a.id,
      ).toHaveLength(1);
    for (const c of chapters) expect(c.algorithmIds.length, c.title).toBeGreaterThan(0);
  });
});

describe("lessons", () => {
  it("exist once per chapter, in order", () => {
    expect(lessons.map((l) => l.n)).toEqual(chapters.map((c) => c.n));
  });

  for (const l of lessons) {
    it(`chapter ${l.n} is complete`, () => {
      expect(l.intro.length).toBeGreaterThan(40);
      expect(l.sections.length).toBeGreaterThanOrEqual(3);
      expect(l.costs.length).toBeGreaterThanOrEqual(2);
      expect(l.pitfalls.length).toBeGreaterThanOrEqual(2);
      expect(l.sources.length).toBeGreaterThanOrEqual(2);
      for (const s of l.sources) expect(s.url).toMatch(/^https:\/\//);
    });
  }
});

describe("problems", () => {
  it("give every chapter at least two LeetCode problems with valid slugs", () => {
    for (const c of chapters) expect(problemsFor(c.n).length, c.title).toBeGreaterThanOrEqual(2);
    for (const p of problems) {
      expect(p.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(["Easy", "Medium", "Hard"]).toContain(p.difficulty);
      expect(p.id).toBeGreaterThan(0);
    }
  });

  it("link every session's LeetCode problem to its own chapter's list", () => {
    for (const c of chapters)
      for (const id of c.algorithmIds) {
        const slug = algorithms.find((a) => a.id === id)!.leetcode;
        if (slug)
          expect(
            problemsFor(c.n).map((p) => p.slug),
            `${id} → ${slug}`,
          ).toContain(slug);
      }
  });

  it("only require earlier, existing chapters (the roadmap is acyclic)", () => {
    for (const c of chapters) for (const r of c.requires) expect(r).toBeLessThan(c.n);
  });
});
