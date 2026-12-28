import { DAILY_GOAL, gameDays, levelFor, totalXp, xpOn, type Game } from "../hooks/useGame";
import type { Solved } from "../hooks/useProgress";

export function badges(game: Game, solved: Solved, bestStreak: number) {
  const keys = Object.keys(game.awards);
  const count = (prefix: string) => keys.filter((k) => k.startsWith(prefix)).length;
  const done = Object.keys(solved);
  return [
    { name: "First guess", how: "Predict a line correctly", got: count("predict:") > 0 },
    { name: "Bug spotter", how: "Find your first bug", got: count("bug:") > 0 },
    {
      name: "Sharp eye",
      how: "Find a bug on the first try",
      got: keys.some((k) => k.startsWith("bug:") && !game.awards[`miss:${k.slice(4)}`]),
    },
    { name: "Exterminator", how: "Find 10 bugs", got: count("bug:") >= 10 },
    { name: "Daily player", how: "Finish a daily challenge", got: count("daily:") > 0 },
    {
      name: "Goal getter",
      how: `Earn ${DAILY_GOAL} XP in a day`,
      got: gameDays(game).some((d) => xpOn(game, d) >= DAILY_GOAL),
    },
    { name: "Week streak", how: "Practise 7 days in a row", got: bestStreak >= 7 },
    { name: "Second look", how: "Pass a review", got: count("review:") > 0 },
    {
      name: "All-rounder",
      how: "Solve something in DSA, HLD, LLD and DB",
      got: [
        done.some((k) => !k.includes(":")),
        done.some((k) => k.startsWith("hld:")),
        done.some((k) => k.startsWith("lld:")),
        done.some((k) => k.startsWith("db:")),
      ].every(Boolean),
    },
    { name: "Level 5", how: "Reach level 5", got: levelFor(totalXp(game)).level >= 5 },
  ];
}
