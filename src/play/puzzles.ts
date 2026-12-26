import { dayNumber } from "../hooks/useProgress";
import { bugs, type Bug } from "./bugs";

export const bugId = (b: Bug) => `${b.algorithm}-${b.line}`;

/** The same puzzle for everyone on a given date. */
export const dailyBug = (day: string) => bugs[dayNumber(day) % bugs.length];

/** The algorithm's source with the one line swapped, keeping its indentation. */
export function breakSource(source: string, b: Bug) {
  return source
    .split("\n")
    .map((line, i) => (i === b.line - 1 ? line.match(/^\s*/)![0] + b.wrong : line))
    .join("\n");
}
