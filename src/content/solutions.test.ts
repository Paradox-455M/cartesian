/// <reference types="node" />
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { hrefFor, parseHash } from "../hooks/useRoute";
import { lessonFor } from "./lessons";
import { problems } from "./problems";
import { solutions } from "./solutions";
import { solvedSlugs } from "./solutions/slugs";

/** Chapters 1 to this one have a deep dive and two worked problems. */
const DEEP = 17;

/** Passed as a file: with Node 25, a child reading stdin here can wait for ever. */
function run(): Record<string, string> {
  const dir = mkdtempSync(join(tmpdir(), "solutions-"));
  try {
    const file = join(dir, "problems.json");
    writeFileSync(
      file,
      JSON.stringify(
        solutions.map(({ slug, call, cases, approaches }) => ({
          slug,
          call,
          cases,
          codes: approaches.map((a) => a.code),
        })),
      ),
    );
    const script = fileURLToPath(new URL("solutions_check.py", import.meta.url));
    return JSON.parse(execFileSync("python3", [script, file], { encoding: "utf8" }));
  } finally {
    rmSync(dir, { recursive: true });
  }
}

describe("worked DSA problems", () => {
  it("run correctly and agree with each other", () => {
    expect(run()).toEqual({});
  }, 30_000);

  it("gives each deepened chapter two problems from its list and a deep dive", () => {
    for (let n = 1; n <= DEEP; n++) {
      expect(
        solutions.filter((s) => s.chapter === n),
        `chapter ${n}`,
      ).toHaveLength(2);
      const depth = lessonFor(n)?.deepDive;
      expect(depth, `chapter ${n}`).toBeDefined();
      for (const list of [depth!.how, depth!.example.steps, depth!.compare.rows, depth!.interview])
        expect(list.length, `chapter ${n}`).toBeGreaterThan(2);
      for (const row of depth!.compare.rows) expect(row).toHaveLength(3);
    }
  });

  it("is complete, listed, used once and routable", () => {
    const slugs = solutions.map((s) => s.slug);
    expect([...solvedSlugs].sort()).toEqual([...slugs].sort());
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of solutions) {
      expect(
        problems.some((p) => p.slug === s.slug && p.chapter === s.chapter),
        s.slug,
      ).toBe(true);
      for (const list of [s.constraints, s.cases, s.spot, s.edgeCases, s.followUps])
        expect(list.length, s.slug).toBeGreaterThan(0);
      expect(s.approaches.length, s.slug).toBeGreaterThan(1);
      for (const c of s.cases) expect(c.args, s.slug).toHaveLength(s.params.length);
      for (const a of s.approaches)
        expect(a.code, s.slug).toMatch(new RegExp(`(def|class) ${s.call}\\b`));
      const route = { track: "dsa", page: "question", slug: s.slug } as const;
      expect(parseHash(hrefFor(route))).toEqual(route);
    }
  });
});
