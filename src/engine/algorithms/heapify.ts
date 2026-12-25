import { binaryLayout, randInt } from "../helpers";
import { defineAlgorithm, type Frame, type Scalar } from "../types";

const source = `def heapify(a):
    n = len(a)
    for start in range(n // 2 - 1, -1, -1):
        i = start
        while True:
            small = i
            for c in (2 * i + 1, 2 * i + 2):
                if c < n and a[c] < a[small]:
                    small = c
            if small == i:
                break
            a[i], a[small] = a[small], a[i]
            i = small
    return a`;

export const heapify = defineAlgorithm<{ values: number[] }>({
  id: "heapify",
  title: "Build a min-heap (heapify)",
  blurb:
    "Sift every internal node down, last parent first. The array and the tree are the same data.",
  complexity: { time: "O(n)", space: "O(1)" },
  source,
  fields: [{ key: "values", label: "Values", kind: "numbers", maxLen: 15, min: -99, max: 99 }],
  defaultInput: { values: [9, 5, 7, 2, 8, 6, 1, 4, 3] },
  randomize: () => ({ values: Array.from({ length: randInt(6, 12) }, () => randInt(1, 40)) }),
  trace({ values }) {
    const a = [...values];
    const n = a.length;
    const frames: Frame[] = [];
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      active: number[] = [],
      found: number[] = [],
    ) =>
      frames.push({
        line,
        vars,
        note,
        array: {
          values: [...a],
          pointers: Object.fromEntries(
            Object.entries(vars).filter(
              ([k, v]) => ["i", "c"].includes(k) && typeof v === "number" && v < n,
            ),
          ) as Record<string, number>,
          active,
          found,
        },
        tree: { nodes: binaryLayout(a), active: active.map(String), found: found.map(String) },
      });

    snap(1, {}, "Rearrange the array so every parent is ≤ its children.");
    snap(2, { n }, `n = ${n}. Leaves are already tiny heaps, so start at the last parent.`);
    for (let start = Math.floor(n / 2) - 1; start >= 0; start--) {
      snap(3, { n, start }, `Fix the subtree rooted at index ${start}.`, [start]);
      let i = start;
      snap(4, { n, start, i }, `Sift ${a[i]} down from index ${i}.`, [i]);
      for (;;) {
        snap(5, { n, start, i }, "Loop until it stops moving.", [i]);
        let small = i;
        snap(6, { n, start, i, small }, `Assume ${a[i]} is the smallest of the family.`, [i]);
        for (const c of [2 * i + 1, 2 * i + 2]) {
          snap(
            7,
            { n, start, i, small, c },
            c < n ? `Child at ${c} holds ${a[c]}.` : `Index ${c} is past the end.`,
            [small, ...(c < n ? [c] : [])],
          );
          if (c < n && a[c] < a[small]) {
            snap(8, { n, start, i, small, c }, `${a[c]} < ${a[small]}.`, [small, c]);
            small = c;
            snap(9, { n, start, i, small, c }, `small = ${c}.`, [small]);
          } else
            snap(
              8,
              { n, start, i, small, c },
              c < n ? `${a[c]} is not smaller.` : "No child there.",
              [small],
            );
        }
        if (small === i) {
          snap(10, { n, start, i, small }, `${a[i]} is no bigger than its children.`, [], [i]);
          snap(11, { n, start, i, small }, "This subtree is a heap now.", [], [i]);
          break;
        }
        snap(10, { n, start, i, small }, "A child is smaller, so swap.", [i, small]);
        [a[i], a[small]] = [a[small], a[i]];
        snap(12, { n, start, i, small }, `Swap ${a[small]} down and ${a[i]} up.`, [], [i, small]);
        i = small;
        snap(13, { n, start, i, small }, `Keep sifting from index ${i}.`, [i]);
      }
    }
    snap(
      14,
      { n },
      `Done: the minimum, ${a[0] ?? "nothing"}, sits at the root.`,
      [],
      a.length ? [0] : [],
    );
    return frames;
  },
});
