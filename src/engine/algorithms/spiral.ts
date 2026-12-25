import { defineAlgorithm, type Coord, type Frame, type Scalar } from "../types";

const source = `def spiral(grid):
    out = []
    top, bottom = 0, len(grid) - 1
    left, right = 0, len(grid[0]) - 1
    while top <= bottom and left <= right:
        for c in range(left, right + 1):
            out.append(grid[top][c])
        top += 1
        for r in range(top, bottom + 1):
            out.append(grid[r][right])
        right -= 1
        if top <= bottom:
            for c in range(right, left - 1, -1):
                out.append(grid[bottom][c])
            bottom -= 1
        if left <= right:
            for r in range(bottom, top - 1, -1):
                out.append(grid[r][left])
            left += 1
    return out`;

export const makeGrid = (rows: number, cols: number) =>
  Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => r * cols + c + 1));

export const spiral = defineAlgorithm<{ rows: number; cols: number }>({
  id: "spiral",
  title: "Spiral traversal of a matrix",
  blurb:
    "Peel a grid layer by layer: across the top, down the right, back along the bottom, up the left.",
  complexity: { time: "O(rows · cols)", space: "O(1) extra" },
  source,
  leetcode: "spiral-matrix",
  fields: [
    { key: "rows", label: "Rows", kind: "number", min: 1, max: 6 },
    { key: "cols", label: "Columns", kind: "number", min: 1, max: 7 },
  ],
  defaultInput: { rows: 4, cols: 5 },
  trace({ rows, cols }) {
    const grid = makeGrid(rows, cols);
    const out: number[] = [];
    const seen: Coord[] = [];
    const frames: Frame[] = [];
    let top = 0,
      bottom = rows - 1,
      left = 0,
      right = cols - 1;
    const bounds = () => ({ top, bottom, left, right });
    const snap = (line: number, vars: Record<string, Scalar>, note: string, active: Coord[] = []) =>
      frames.push({
        line,
        vars: { ...bounds(), ...vars },
        note,
        grid: {
          cells: grid,
          rowLabels: grid.map((_, r) => String(r)),
          colLabels: grid[0].map((_, c) => String(c)),
          marked: [...seen],
          active,
        },
        aux: [{ label: "out", items: out.map(String) }],
      });
    const take = (
      line: number,
      r: number,
      c: number,
      vars: Record<string, Scalar>,
      dir: string,
    ) => {
      out.push(grid[r][c]);
      seen.push([r, c]);
      snap(line, vars, `${dir}: take grid[${r}][${c}] = ${grid[r][c]}.`, [[r, c]]);
    };

    snap(1, {}, `Read a ${rows}×${cols} grid in spiral order.`);
    snap(2, {}, "Collect the values in out.");
    snap(3, {}, "top and bottom bound the rows still unread.");
    snap(4, {}, "left and right bound the columns still unread.");
    while (top <= bottom && left <= right) {
      snap(5, {}, `Unread block: rows ${top}–${bottom}, columns ${left}–${right}.`);
      snap(6, {}, `Top edge: columns ${left} → ${right} of row ${top}.`);
      for (let c = left; c <= right; c++) take(7, top, c, { c }, "Top edge, left to right");
      top += 1;
      snap(8, {}, `The top row is used up; top = ${top}.`);
      snap(
        9,
        {},
        top <= bottom
          ? `Right edge: rows ${top} → ${bottom} of column ${right}.`
          : "Right edge: no rows left, so this range is empty.",
      );
      for (let r = top; r <= bottom; r++) take(10, r, right, { r }, "Right edge, downward");
      right -= 1;
      snap(11, {}, `The right column is used up; right = ${right}.`);
      if (top <= bottom) {
        snap(12, {}, "A bottom row remains.");
        snap(
          13,
          {},
          right >= left
            ? `Bottom edge: columns ${right} → ${left} of row ${bottom}.`
            : "Bottom edge: no columns left, so this range is empty.",
        );
        for (let c = right; c >= left; c--)
          take(14, bottom, c, { c }, "Bottom edge, right to left");
        bottom -= 1;
        snap(15, {}, `bottom = ${bottom}.`);
      } else snap(12, {}, "No rows left, so skip the bottom edge.");
      if (left <= right) {
        snap(16, {}, "A left column remains.");
        snap(
          17,
          {},
          bottom >= top
            ? `Left edge: rows ${bottom} → ${top} of column ${left}.`
            : "Left edge: no rows left, so this range is empty.",
        );
        for (let r = bottom; r >= top; r--) take(18, r, left, { r }, "Left edge, upward");
        left += 1;
        snap(19, {}, `left = ${left}.`);
      } else snap(16, {}, "No columns left, so skip the left edge.");
    }
    snap(20, {}, `Visited all ${out.length} cells, each exactly once.`);
    return frames;
  },
});
