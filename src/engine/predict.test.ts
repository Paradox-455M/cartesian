import { describe, expect, it } from "vitest";
import { decisionPoints } from "./predict";
import { algorithms } from "./registry";
import type { Frame } from "./types";

const trace = (...lines: number[]): Frame[] => lines.map((line) => ({ line, vars: {}, note: "x" }));

describe("decision points", () => {
  it("ignores code that always continues the same way", () => {
    expect(decisionPoints(trace(1, 2, 3))).toEqual(new Set());
    expect(decisionPoints(trace(1, 2, 1, 2))).toEqual(new Set());
    expect(decisionPoints(trace())).toEqual(new Set());
  });

  it("picks every visit of a line that branches, but not the last frame", () => {
    // Line 2 goes to 3 once and to 4 once, then ends the trace.
    expect(decisionPoints(trace(1, 2, 3, 2, 4, 2))).toEqual(new Set([1, 3]));
  });

  it("finds something to ask in a searching algorithm", () => {
    const search = algorithms.find((a) => a.id === "binary-search")!;
    expect(decisionPoints(search.trace(search.defaultInput)).size).toBeGreaterThan(0);
  });
});
