import { describe, expect, it } from "vitest";
import { streaks } from "./useProgress";
import { addDays, dueDate, parseReviews, reviewed, type Reviews } from "./useReviews";

const none: Reviews = { items: {}, days: [] };

describe("review queue", () => {
  it("adds days across month and year ends, including a leap day", () => {
    expect(addDays("2026-01-30", 3)).toBe("2026-02-02");
    expect(addDays("2026-12-25", 7)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("asks after 3, 7 and 21 days, then stops", () => {
    const solved = { a: "2026-03-01" };
    expect(dueDate(none, "a", solved.a)).toBe("2026-03-04");
    let r = reviewed(none, "a", solved, true, "2026-03-05");
    expect(dueDate(r, "a", solved.a)).toBe("2026-03-12");
    r = reviewed(r, "a", solved, true, "2026-03-12");
    expect(dueDate(r, "a", solved.a)).toBe("2026-04-02");
    r = reviewed(r, "a", solved, true, "2026-04-02");
    expect(dueDate(r, "a", solved.a)).toBeUndefined();
  });

  it("starts over when forgotten, or when solved again", () => {
    const solved = { a: "2026-03-01" };
    const r = reviewed(none, "a", solved, true, "2026-03-04");
    expect(dueDate(reviewed(r, "a", solved, false, "2026-03-11"), "a", solved.a)).toBe(
      "2026-03-14",
    );
    expect(dueDate(r, "a", "2026-05-01")).toBe("2026-05-04");
  });

  it("counts a review day toward the streak", () => {
    const r = reviewed(none, "a", { a: "2026-03-01" }, true, "2026-03-02");
    expect(streaks({ a: "2026-03-01" }, "2026-03-02", r.days).current).toBe(2);
  });

  it("drops anything malformed", () => {
    for (const raw of [null, "", "x", "[]", "null", '{"items":1,"days":2}'])
      expect(parseReviews(raw)).toEqual(none);
    const raw = JSON.stringify({
      items: {
        ok: { stage: 1, last: "2026-03-01", solved: "2026-02-01" },
        bad: { stage: "1", last: "2026-03-01", solved: "2026-02-01" },
        gone: null,
      },
      days: ["2026-03-01", 4],
    });
    expect(Object.keys(parseReviews(raw).items)).toEqual(["ok"]);
    expect(parseReviews(raw).days).toEqual(["2026-03-01"]);
  });
});
