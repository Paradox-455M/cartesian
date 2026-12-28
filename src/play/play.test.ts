/// <reference types="node" />
import { parseGame } from "../hooks/useGame";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { algorithms } from "../engine/registry";
import { parseHash, hrefFor } from "../hooks/useRoute";
import { badges } from "./badges";
import { bugs } from "./bugs";
import { pickQuestion } from "./interview";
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

  it("picks an interview question not done yet, and routes to it", () => {
    const list = [{ slug: "a" }, { slug: "b" }];
    expect(pickQuestion(list, ["a"], () => 0).slug).toBe("b");
    expect(pickQuestion(list, ["a", "b"], () => 0.99).slug).toBe("b");
    const route = { track: "lld", page: "question", slug: "a", mock: true } as const;
    expect(hrefFor(route)).toBe("#/lld/question/a/mock");
    expect(parseHash(hrefFor(route))).toEqual(route);
  });

  it("reads back interviews from every track that has them", () => {
    const interviews = ["hld", "lld", "db"].map((track) => ({
      key: `${track}:a`,
      title: "A",
      day: "2026-03-01",
      scores: [2, 1, 0, 2],
      minutes: 30,
    }));
    expect(parseGame(JSON.stringify({ interviews })).interviews).toEqual(interviews);
  });

  it("awards badges from what was done", () => {
    const got = (awards: Record<string, { xp: number; day: string }>) =>
      badges({ awards, interviews: [] }, {}, 0)
        .filter((b) => b.got)
        .map((b) => b.name);
    expect(got({})).toEqual([]);
    expect(got({ "bug:x-1": { xp: 15, day: "2026-03-01" } })).toEqual(["Bug spotter", "Sharp eye"]);
  });

  it("gives All-rounder only for all four tracks", () => {
    const has = (keys: string[]) =>
      badges(
        { awards: {}, interviews: [] },
        Object.fromEntries(keys.map((k) => [k, "2026-03-01"])),
        0,
      ).some((b) => b.name === "All-rounder" && b.got);
    expect(has(["two-sum", "hld:a", "lld:a"])).toBe(false);
    expect(has(["two-sum", "hld:a", "lld:a", "db:a"])).toBe(true);
  });
});
