import { describe, expect, it } from "vitest";
import { parseProgress, streaks } from "./useProgress";

describe("parseProgress", () => {
  it("keeps well-formed entries", () => {
    expect(parseProgress('{"solved":{"two-sum":"2026-12-01"}}')).toEqual({
      "two-sum": "2026-12-01",
    });
  });

  it.each([null, "", "{", "null", "1", '"x"', '{"solved":[1]}', '{"solved":"x"}'])(
    "treats %s as no progress",
    (raw) => expect(parseProgress(raw)).toEqual({}),
  );

  it("drops entries that would break the streak count", () => {
    const solved = parseProgress('{"solved":{"a":1,"b":null,"c":"soon","d":"2026-12-02"}}');
    expect(solved).toEqual({ d: "2026-12-02" });
    expect(streaks(solved, "2026-12-02").current).toBe(1);
  });
});
