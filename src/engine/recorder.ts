import type { Frame, Scalar } from "./types";

/**
 * Collects frames for a scripted session. Lines are addressed by a snippet of their text,
 * so editing the code cannot silently shift the highlight. A snippet ending in `$` has to
 * end its line. `after` narrows the search to the lines below the first one containing it,
 * for code that repeats a line in several classes.
 */
export function recorder(source: string) {
  const lines = source.split("\n");
  const frames: Frame[] = [];
  const snap = (
    snippet: string,
    vars: Record<string, Scalar>,
    note: string,
    extra: Partial<Omit<Frame, "line" | "vars" | "note">> = {},
    after?: string,
  ) => {
    const from = after ? lines.findIndex((l) => l.includes(after)) : 0;
    const atEnd = snippet.endsWith("$");
    const text = atEnd ? snippet.slice(0, -1) : snippet;
    let matches = lines.flatMap((l, i) =>
      i >= from && (atEnd ? l.endsWith(text) : l.includes(text)) ? [i] : [],
    );
    if (after) matches = matches.slice(0, 1);
    if (from < 0 || matches.length !== 1)
      throw new Error(`"${snippet}" matches ${matches.length} lines, expected 1`);
    frames.push({ line: matches[0] + 1, vars: { ...vars }, note, ...extra });
  };
  return { frames, snap };
}
