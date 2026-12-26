import { useCallback } from "react";
import { createStore } from "./store";
import { today } from "./useProgress";

/** Points are a list of awards, each under a key, so the same thing is never paid twice. */
export interface Game {
  awards: Record<string, { xp: number; day: string }>;
  interviews: Interview[];
}

/** One finished mock interview, scored by the person who sat it. */
export interface Interview {
  /** "hld:<slug>", "lld:<slug>" or "db:<slug>". */
  key: string;
  title: string;
  day: string;
  /** 0-2 for each heading in SCORED. */
  scores: number[];
  minutes: number;
}

export const SCORED = ["Requirements", "Design", "Trade-offs", "Follow-ups"];
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const DAILY_GOAL = 30;
/** Correct predictions that count, per session per day. */
export const PREDICT_CAP = 10;
export const XP = {
  predict: 2,
  bugFirstTry: 15,
  bugAfterMiss: 5,
  daily: 20,
  review: 5,
  interview: 20,
};

export function parseGame(raw: string | null): Game {
  const out: Game = { awards: {}, interviews: [] };
  try {
    const data = raw ? JSON.parse(raw) : null;
    const awards = data?.awards;
    for (const [key, a] of Object.entries<{ xp?: unknown; day?: unknown } | null>(awards ?? {}))
      if (
        a &&
        Number.isInteger(a.xp) &&
        (a.xp as number) >= 0 &&
        typeof a.day === "string" &&
        DAY.test(a.day)
      )
        out.awards[key] = { xp: a.xp as number, day: a.day };
    for (const i of (Array.isArray(data?.interviews) ? data.interviews : []) as Interview[])
      if (
        /^(hld|lld|db):[a-z0-9-]+$/.test(i?.key) &&
        typeof i.title === "string" &&
        DAY.test(i.day) &&
        Array.isArray(i.scores) &&
        i.scores.length === SCORED.length &&
        i.scores.every((s) => s === 0 || s === 1 || s === 2) &&
        Number.isInteger(i.minutes) &&
        i.minutes >= 0
      )
        out.interviews.push(i);
  } catch {
    // Unreadable data counts as a fresh start.
  }
  return out;
}

export const award = (game: Game, key: string, xp: number, day: string): Game =>
  game.awards[key] ? game : { ...game, awards: { ...game.awards, [key]: { xp, day } } };

export function predictAward(game: Game, session: string, day: string) {
  const prefix = `predict:${session}:${day}:`;
  const count = Object.keys(game.awards).filter((k) => k.startsWith(prefix)).length;
  return count < PREDICT_CAP ? award(game, prefix + count, XP.predict, day) : game;
}

/** A puzzle pays once; today's challenge adds a bonus on top. A miss beforehand lowers the pay. */
export function bugAward(game: Game, id: string, day: string, daily: boolean) {
  const xp = game.awards[`miss:${id}`] ? XP.bugAfterMiss : XP.bugFirstTry;
  const solved = award(game, `bug:${id}`, xp, day);
  return daily ? award(solved, `daily:${day}`, XP.daily, day) : solved;
}

/** Every interview is kept in the history; only the first of a day earns points. */
export function interviewAward(game: Game, done: Interview): Game {
  const paid = award(game, `interview:${done.day}`, XP.interview, done.day);
  return { ...paid, interviews: [...paid.interviews, done].slice(-50) };
}

const values = (game: Game) => Object.values(game.awards);
export const totalXp = (game: Game) => values(game).reduce((sum, a) => sum + a.xp, 0);
export const xpOn = (game: Game, day: string) =>
  values(game).reduce((sum, a) => (a.day === day ? sum + a.xp : sum), 0);
/** Days on which points were earned, for the streak. */
export const gameDays = (game: Game) => [
  ...new Set(values(game).flatMap((a) => (a.xp > 0 ? [a.day] : []))),
];

/** Each level needs more than the one before: 0, 50, 200, 450, 800… */
export function levelFor(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  return { level, from: 50 * (level - 1) ** 2, to: 50 * level ** 2 };
}

const store = createStore("algo-playback:game:v1", parseGame);
const save = (next: Game) => next !== store.read() && store.write(next);

export const recordPredict = (session: string) =>
  save(predictAward(store.read(), session, today()));
export const recordReview = (item: string) =>
  save(award(store.read(), `review:${item}:${today()}`, XP.review, today()));
export const recordMiss = (bug: string) => save(award(store.read(), `miss:${bug}`, 0, today()));
export const recordBug = (bug: string, daily: boolean) =>
  save(bugAward(store.read(), bug, today(), daily));

export const recordInterview = (done: Interview) => save(interviewAward(store.read(), done));

export function useGame() {
  const game = store.useValue();
  const reset = useCallback(() => store.write({ awards: {}, interviews: [] }), []);
  return { game, reset };
}
