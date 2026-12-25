import { range } from "../helpers";
import { defineAlgorithm, type Frame, type Scalar } from "../types";

const source = `def longest_unique(s):
    seen = set()
    best = lo = 0
    for hi in range(len(s)):
        while s[hi] in seen:
            seen.remove(s[lo])
            lo += 1
        seen.add(s[hi])
        best = max(best, hi - lo + 1)
    return best`;

const SAMPLES = ["abcabcbb", "pwwkew", "dvdfabd", "tmmzuxt", "algorithms", "bananas"];

export const longestUnique = defineAlgorithm<{ s: string }>({
  id: "longest-unique",
  title: "Longest substring without repeats",
  blurb: "Slide a window over the string, shrinking it from the left whenever a character repeats.",
  complexity: { time: "O(n)", space: "O(alphabet)" },
  source,
  leetcode: "longest-substring-without-repeating-characters",
  fields: [
    {
      key: "s",
      label: "Text",
      kind: "text",
      maxLen: 16,
      allowed: /^[a-z0-9]*$/,
      hint: "lowercase letters and digits",
    },
  ],
  defaultInput: { s: "abcadbcbbe" },
  randomize: () => ({ s: SAMPLES[Math.floor(Math.random() * SAMPLES.length)] }),
  trace({ s }) {
    const chars = [...s];
    const frames: Frame[] = [];
    const seen = new Set<string>();
    let bestRange: [number, number] | null = null;
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      lo: number,
      hi: number | null,
      extra: { active?: number[]; found?: number[] } = {},
    ) =>
      frames.push({
        line,
        vars,
        note,
        array: {
          values: [...chars],
          pointers: hi === null ? { lo } : { lo, hi },
          settled: hi === null ? [] : range(chars.length).filter((i) => i >= lo && i <= hi),
          dim: hi === null ? [] : range(chars.length).filter((i) => i > hi),
          ...extra,
        },
        aux: [
          { label: "seen", items: [...seen] },
          {
            label: "best window",
            items: bestRange ? [chars.slice(bestRange[0], bestRange[1] + 1).join("")] : [],
          },
        ],
      });

    snap(1, {}, `Find the longest stretch of "${s}" with no repeated character.`, 0, null);
    snap(2, {}, "seen holds the characters inside the current window.", 0, null);
    let best = 0;
    let lo = 0;
    snap(3, { best, lo }, "The window starts empty at index 0.", lo, null);
    for (let hi = 0; hi < chars.length; hi++) {
      snap(
        4,
        { best, lo, hi },
        `Extend the window to include index ${hi} ('${chars[hi]}').`,
        lo,
        hi,
        { active: [hi] },
      );
      while (seen.has(chars[hi])) {
        snap(5, { best, lo, hi }, `'${chars[hi]}' is already in the window.`, lo, hi, {
          active: [hi],
        });
        seen.delete(chars[lo]);
        snap(6, { best, lo, hi }, `Drop '${chars[lo]}' from the left edge.`, lo, hi, {
          active: [lo],
        });
        lo += 1;
        snap(7, { best, lo, hi }, `lo moves to ${lo}.`, lo, hi);
      }
      snap(5, { best, lo, hi }, `'${chars[hi]}' is new to the window.`, lo, hi, { active: [hi] });
      seen.add(chars[hi]);
      snap(8, { best, lo, hi }, `Add '${chars[hi]}' to seen.`, lo, hi);
      const len = hi - lo + 1;
      if (len > best) bestRange = [lo, hi];
      best = Math.max(best, len);
      snap(9, { best, lo, hi }, `Window length ${len}; best so far is ${best}.`, lo, hi);
    }
    snap(
      10,
      { best, lo },
      `Longest unique run has length ${best}.`,
      lo,
      null,
      bestRange
        ? { found: range(bestRange[1] - bestRange[0] + 1).map((k) => k + bestRange![0]) }
        : {},
    );
    return frames;
  },
});
