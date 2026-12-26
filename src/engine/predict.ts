import type { Frame } from "./types";

/**
 * Frame indexes where what runs next is a real choice: the line shown there is followed by
 * different lines at different moments of this trace. Straight-line code is never asked.
 */
export function decisionPoints(frames: Frame[]): Set<number> {
  const next = new Map<number, Set<number>>();
  for (let i = 0; i + 1 < frames.length; i++) {
    const seen = next.get(frames[i].line) ?? new Set<number>();
    next.set(frames[i].line, seen.add(frames[i + 1].line));
  }
  return new Set(
    frames.flatMap((f, i) => (i + 1 < frames.length && next.get(f.line)!.size > 1 ? [i] : [])),
  );
}
