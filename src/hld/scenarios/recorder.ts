import type { Frame, Scalar } from "../../engine/types";

/**
 * Collects frames for a scenario. Lines are addressed by a snippet of their text,
 * so editing the pseudocode cannot silently shift the highlight.
 */
export function recorder(source: string) {
  const lines = source.split("\n");
  const frames: Frame[] = [];
  const snap = (
    snippet: string,
    vars: Record<string, Scalar>,
    note: string,
    extra: Partial<Omit<Frame, "line" | "vars" | "note">> = {},
  ) => {
    const matches = lines.flatMap((l, i) => (l.includes(snippet) ? [i] : []));
    if (matches.length !== 1)
      throw new Error(`"${snippet}" matches ${matches.length} pseudocode lines, expected 1`);
    const [i] = matches;
    frames.push({ line: i + 1, vars: { ...vars }, note, ...extra });
  };
  return { frames, snap };
}

/** 1234567 → "1.23M". */
export function compact(n: number) {
  for (const [size, unit] of [
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "k"],
  ] as const) {
    if (n >= size) return `${+(n / size).toPrecision(3)}${unit}`;
  }
  return String(+n.toPrecision(3));
}

/** Decimal byte units, as used in back-of-the-envelope estimates. */
export function bytes(n: number) {
  for (const [size, unit] of [
    [1e15, "PB"],
    [1e12, "TB"],
    [1e9, "GB"],
    [1e6, "MB"],
    [1e3, "KB"],
  ] as const) {
    if (n >= size) return `${+(n / size).toPrecision(3)} ${unit}`;
  }
  return `${Math.round(n)} B`;
}
