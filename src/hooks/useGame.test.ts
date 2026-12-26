import { describe, expect, it } from "vitest";
import { streaks } from "./useProgress";
import {
  award,
  bugAward,
  gameDays,
  interviewAward,
  levelFor,
  parseGame,
  predictAward,
  totalXp,
  xpOn,
  type Game,
} from "./useGame";

const none: Game = { awards: {}, interviews: [] };
const day = "2026-03-01";

describe("points", () => {
  it("never pays the same thing twice", () => {
    const once = award(none, "a", 5, day);
    expect(award(once, "a", 5, "2026-03-02")).toBe(once);
  });

  it("caps predictions per session per day", () => {
    let game = none;
    for (let i = 0; i < 15; i++) game = predictAward(game, "s", day);
    expect(totalXp(game)).toBe(20);
    expect(totalXp(predictAward(game, "other", day))).toBe(22);
    expect(totalXp(predictAward(game, "s", "2026-03-02"))).toBe(22);
  });

  it("pays less for a puzzle after a miss, and a bonus for the daily one", () => {
    expect(totalXp(bugAward(none, "x", day, false))).toBe(15);
    expect(totalXp(bugAward(award(none, "miss:x", 0, day), "x", day, false))).toBe(5);
    const daily = bugAward(none, "x", day, true);
    expect(totalXp(daily)).toBe(35);
    // Solving it again on a later daily turn pays only the bonus.
    expect(totalXp(bugAward(daily, "x", "2026-04-02", true))).toBe(55);
  });

  it("adds up by day, and counts only paid days toward the streak", () => {
    const game = award(award(none, "a", 5, day), "miss:b", 0, "2026-03-02");
    expect(xpOn(game, day)).toBe(5);
    expect(gameDays(game)).toEqual([day]);
    expect(streaks({}, day, gameDays(game)).current).toBe(1);
  });

  it("needs more points for each level", () => {
    expect([0, 49, 50, 199, 200, 450].map((xp) => levelFor(xp).level)).toEqual([1, 1, 2, 2, 3, 4]);
    expect(levelFor(60)).toEqual({ level: 2, from: 50, to: 200 });
  });

  it("keeps every interview but pays once a day", () => {
    const done = { key: "hld:x", title: "X", day, scores: [2, 1, 0, 2], minutes: 30 };
    const twice = interviewAward(interviewAward(none, done), done);
    expect(totalXp(twice)).toBe(20);
    expect(twice.interviews).toHaveLength(2);
    expect(totalXp(interviewAward(twice, { ...done, day: "2026-03-02" }))).toBe(40);
    expect(parseGame(JSON.stringify(twice))).toEqual(twice);
    const bad = { ...done, scores: [3, 1, 0, 2] };
    expect(parseGame(JSON.stringify({ interviews: [bad, null, 4] })).interviews).toEqual([]);
  });

  it("drops anything malformed", () => {
    for (const raw of [null, "x", "[]", '{"awards":3}']) expect(parseGame(raw)).toEqual(none);
    const raw = JSON.stringify({
      awards: { ok: { xp: 2, day }, bad: { xp: "2", day }, worse: { xp: -1, day }, gone: null },
    });
    expect(Object.keys(parseGame(raw).awards)).toEqual(["ok"]);
  });
});
