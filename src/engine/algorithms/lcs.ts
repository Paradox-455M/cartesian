import { range } from "../helpers";
import { defineAlgorithm, type Cell, type Coord, type Frame, type Scalar } from "../types";

const source = `def lcs(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]`;

export const lcs = defineAlgorithm<{ a: string; b: string }>({
  id: "lcs",
  title: "Longest common subsequence",
  blurb:
    "Fill a table where each cell answers the problem for two prefixes, reusing the three cells it depends on.",
  complexity: { time: "O(m · n)", space: "O(m · n)" },
  source,
  leetcode: "longest-common-subsequence",
  fields: [
    {
      key: "a",
      label: "First string",
      kind: "text",
      maxLen: 8,
      allowed: /^[A-Za-z]*$/,
      hint: "letters only",
    },
    {
      key: "b",
      label: "Second string",
      kind: "text",
      maxLen: 8,
      allowed: /^[A-Za-z]*$/,
      hint: "letters only",
    },
  ],
  defaultInput: { a: "ABCBDAB", b: "BDCABA" },
  trace({ a, b }) {
    const m = a.length;
    const n = b.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    const filled = Array.from({ length: m + 1 }, (_, i) =>
      Array.from({ length: n + 1 }, (_, j) => i === 0 || j === 0),
    );
    const frames: Frame[] = [];
    const cells = (): Cell[][] => dp.map((row, i) => row.map((v, j) => (filled[i][j] ? v : null)));
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      active: Coord[] = [],
      marked: Coord[] = [],
      found: Coord[] = [],
    ) =>
      frames.push({
        line,
        vars,
        note,
        grid: {
          cells: cells(),
          rowLabels: ["∅", ...a],
          colLabels: ["∅", ...b],
          active,
          marked,
          found,
        },
      });

    snap(1, {}, `Longest subsequence shared by "${a}" and "${b}".`);
    snap(2, { m, n }, `Rows are prefixes of a (${m}), columns prefixes of b (${n}).`);
    snap(3, { m, n }, "Row 0 and column 0 compare against an empty prefix, so they are 0.");
    for (let i = 1; i <= m; i++) {
      snap(
        4,
        { m, n, i },
        `Row ${i}: compare the prefix "${a.slice(0, i)}" against every prefix of b.`,
        [],
        range(n + 1).map((j) => [i - 1, j] as Coord),
      );
      snap(
        5,
        { m, n, i, j: 1 },
        `Sweep j from 1 to ${n}, left to right, so each cell's left and upper neighbours are ready.`,
      );
      for (let j = 1; j <= n; j++) {
        const vars = { m, n, i, j };
        const same = a[i - 1] === b[j - 1];
        snap(
          6,
          vars,
          same
            ? `a[${i - 1}] = '${a[i - 1]}' matches b[${j - 1}] = '${b[j - 1]}'.`
            : `'${a[i - 1]}' ≠ '${b[j - 1]}'.`,
          [[i, j]],
          same
            ? [[i - 1, j - 1]]
            : [
                [i - 1, j],
                [i, j - 1],
              ],
        );
        if (same) {
          dp[i][j] = dp[i - 1][j - 1] + 1;
          filled[i][j] = true;
          snap(
            7,
            vars,
            `Extend the diagonal answer: ${dp[i - 1][j - 1]} + 1 = ${dp[i][j]}.`,
            [[i, j]],
            [[i - 1, j - 1]],
          );
        } else {
          snap(
            8,
            vars,
            "No match, so take the else branch.",
            [[i, j]],
            [
              [i - 1, j],
              [i, j - 1],
            ],
          );
          dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
          filled[i][j] = true;
          snap(
            9,
            vars,
            `Best of dropping a letter from either side: max(${dp[i - 1][j]}, ${dp[i][j - 1]}) = ${dp[i][j]}.`,
            [[i, j]],
            [
              [i - 1, j],
              [i, j - 1],
            ],
          );
        }
      }
    }
    // Walk back from the corner to recover one optimal subsequence.
    const path: Coord[] = [];
    let word = "";
    for (let i = m, j = n; i > 0 && j > 0;) {
      if (a[i - 1] === b[j - 1]) {
        path.push([i, j]);
        word = a[i - 1] + word;
        i--;
        j--;
      } else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
      else j--;
    }
    snap(
      10,
      { m, n },
      `Answer dp[${m}][${n}] = ${dp[m][n]}${word ? `, e.g. "${word}" (green cells)` : ""}.`,
      [[m, n]],
      [],
      path,
    );
    return frames;
  },
});
