/// <reference types="node" />
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { algorithms } from "../engine/registry";
import { parseHash, hrefFor } from "../hooks/useRoute";
import { badges } from "./badges";
import { bugs } from "./bugs";
import { breakSource, bugId, dailyBug } from "./puzzles";

const cases = bugs.map((b) => {
  const source = algorithms.find((a) => a.id === b.algorithm)!.source;
  return { source, broken: breakSource(source, b), call: b.call };
});

/** Each puzzle claims what both versions return, so both are run. */
const results: { expected: string; actual: string }[] = JSON.parse(
  execFileSync("python3", [fileURLToPath(new URL("python_check.py", import.meta.url))], {
    input: JSON.stringify(cases),
    encoding: "utf8",
    timeout: 30_000,
  }),
);

describe("spot the bug", () => {
  it.each(bugs.map((b, i) => [bugId(b), b, i] as const))("%s", (_, b, i) => {
    expect(cases[i].broken).not.toBe(cases[i].source);
    expect(results[i]).toEqual({ expected: b.expected, actual: b.actual });
    expect(b.actual).not.toBe(b.expected);
  });

  it("has unique, routable puzzles", () => {
    expect(new Set(bugs.map(bugId)).size).toBe(bugs.length);
    for (const b of bugs) {
      const route = { track: "dsa", page: "play", puzzle: bugId(b) } as const;
      expect(parseHash(hrefFor(route))).toEqual(route);
    }
    expect(parseHash("#/play")).toEqual({ track: "dsa", page: "play" });
  });

  it("changes the daily puzzle each day and cycles through them all", () => {
    expect(dailyBug("2026-03-01")).toBe(dailyBug("2026-03-01"));
    expect(dailyBug("2026-03-02")).not.toBe(dailyBug("2026-03-01"));
    const month = new Set(
      Array.from({ length: bugs.length }, (_, i) =>
        dailyBug(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)),
      ),
    );
    expect(month.size).toBe(bugs.length);
  });

  it("awards badges from what was done", () => {
    const got = (awards: Record<string, { xp: number; day: string }>) =>
      badges({ awards }, {}, 0)
        .filter((b) => b.got)
        .map((b) => b.name);
    expect(got({})).toEqual([]);
    expect(got({ "bug:x-1": { xp: 15, day: "2026-03-01" } })).toEqual(["Bug spotter", "Sharp eye"]);
  });
});
