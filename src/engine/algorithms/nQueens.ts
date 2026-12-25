import { range } from "../helpers";
import { defineAlgorithm, type Coord, type Frame, type Scalar } from "../types";

const source = `def place(n, row, cols):
    if row == n:
        return True
    for c in range(n):
        if safe(cols, row, c):
            cols.append(c)
            if place(n, row + 1, cols):
                return True
            cols.pop()
    return False`;

/** Index of the first earlier row whose queen attacks (row, c), or -1. */
export const attacker = (cols: number[], row: number, c: number) =>
  cols.findIndex((pc, pr) => pc === c || Math.abs(pc - c) === row - pr);

export const nQueens = defineAlgorithm<{ n: number }>({
  id: "n-queens",
  title: "N-Queens by backtracking",
  blurb:
    "Place one queen per row. When a row has no safe column, undo the previous choice and try its next option.",
  complexity: { time: "O(n!) worst case", space: "O(n)" },
  source,
  leetcode: "n-queens",
  fields: [{ key: "n", label: "Board size", kind: "number", min: 4, max: 7 }],
  defaultInput: { n: 6 },
  trace({ n }) {
    const cols: number[] = [];
    const calls: string[] = [];
    const frames: Frame[] = [];
    let tries = 0;
    const board = () => range(n).map((r) => range(n).map((c) => (cols[r] === c ? "♛" : null)));
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      extra: { active?: Coord[]; bad?: Coord[]; found?: Coord[] } = {},
    ) =>
      frames.push({
        line,
        vars,
        note,
        grid: {
          cells: board(),
          rowLabels: range(n).map(String),
          colLabels: range(n).map(String),
          ...extra,
        },
        aux: [
          { label: "call stack (newest last)", items: [...calls], front: "end" },
          { label: "squares tried", items: [String(tries)] },
        ],
      });

    const place = (row: number): boolean => {
      calls.push(`place(row=${row})`);
      snap(1, { n, row }, `Find a column for row ${row}.`);
      if (row === n) {
        snap(2, { n, row }, "Every row has a queen.");
        snap(3, { n, row }, "Solved! Return True all the way up.", {
          found: cols.map((c, r) => [r, c] as Coord),
        });
        return true;
      }
      snap(2, { n, row }, `Row ${row} still needs a queen.`);
      for (let c = 0; c < n; c++) {
        tries += 1;
        snap(4, { n, row, c }, `Try column ${c}.`, { active: [[row, c]] });
        const hit = attacker(cols, row, c);
        if (hit !== -1) {
          snap(
            5,
            { n, row, c },
            `Unsafe: the queen at (${hit}, ${cols[hit]}) attacks (${row}, ${c}).`,
            { active: [[row, c]], bad: [[hit, cols[hit]]] },
          );
          continue;
        }
        snap(5, { n, row, c }, `(${row}, ${c}) is safe.`, { active: [[row, c]] });
        cols.push(c);
        snap(6, { n, row, c }, `Tentatively place a queen at (${row}, ${c}).`);
        snap(7, { n, row, c }, `Recurse to row ${row + 1}.`);
        if (place(row + 1)) {
          snap(8, { n, row, c }, `Row ${row + 1} succeeded, so row ${row} succeeds too.`, {
            found: cols.map((cc, r) => [r, cc] as Coord),
          });
          calls.pop();
          return true;
        }
        snap(7, { n, row, c }, `Back in row ${row}: nothing below works with column ${c}.`, {
          bad: [[row, c]],
        });
        cols.pop();
        snap(9, { n, row, c }, `Backtrack: lift the queen from (${row}, ${c}).`);
      }
      snap(
        10,
        { n, row },
        `No column works in row ${row}. Return False so the row above tries again.`,
      );
      calls.pop();
      return false;
    };
    const ok = place(0);
    frames.push({
      ...frames[frames.length - 1],
      note: ok
        ? `Found a solution after trying ${tries} squares.`
        : `No solution exists for n = ${n}.`,
    });
    return frames;
  },
});
