import { naryLayout, range } from "../helpers";
import { defineAlgorithm, type Frame, type Scalar } from "../types";

const source = `def find(parent, x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

def union(parent, size, a, b):
    ra, rb = find(parent, a), find(parent, b)
    if ra == rb:
        return False
    if size[ra] < size[rb]:
        ra, rb = rb, ra
    parent[rb] = ra
    size[ra] += size[rb]
    return True`;

/** Parses "0-1, 2 3, 4-5" into pairs, ignoring anything out of range. */
export function parsePairs(text: string, n: number): [number, number][] {
  return [...text.matchAll(/(\d+)\s*[-–\s]\s*(\d+)/g)]
    .map((m) => [Number(m[1]), Number(m[2])] as [number, number])
    .filter(([a, b]) => a < n && b < n)
    .slice(0, 12);
}

export const unionFind = defineAlgorithm<{ n: number; unions: string }>({
  id: "union-find",
  title: "Union-Find (disjoint sets)",
  blurb:
    "Each set is a tree named by its root. Union links two roots; find walks up and halves the path as it goes.",
  complexity: { time: "≈ O(1) amortized (inverse Ackermann)", space: "O(n)" },
  source,
  leetcode: "number-of-provinces",
  fields: [
    { key: "n", label: "Elements", kind: "number", min: 2, max: 10 },
    {
      key: "unions",
      label: "Unions (a-b pairs)",
      kind: "text",
      maxLen: 60,
      allowed: /^[0-9\s,\-–]*$/,
      hint: "pairs like 0-1, 2-3",
    },
  ],
  defaultInput: { n: 8, unions: "0-1, 2-3, 4-5, 1-3, 6-7, 6-0, 5-7, 3-7" },
  trace({ n, unions }) {
    const pairs = parsePairs(unions, n);
    const parent = range(n);
    const size = range(n).map(() => 1);
    const frames: Frame[] = [];
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      rest: string[],
      active: number[] = [],
      found: number[] = [],
    ) =>
      frames.push({
        line,
        vars,
        note,
        array: {
          values: [...parent],
          labels: range(n).map((i) => `p[${i}]`),
          pointers: {},
          active,
          found,
        },
        tree: {
          nodes: naryLayout(
            range(n).map((i) => ({
              id: String(i),
              label: String(i),
              parent: parent[i] === i ? null : String(parent[i]),
            })),
          ),
          active: active.map(String),
          found: found.map(String),
        },
        aux: [{ label: "unions still to apply", items: rest, front: "start" }],
      });

    const find = (start: number, vars: Record<string, Scalar>, rest: string[]) => {
      let x = start;
      snap(1, { ...vars, x }, `find(${x}): climb to the root of ${x}'s tree.`, rest, [x]);
      while (parent[x] !== x) {
        snap(2, { ...vars, x }, `${x} is not a root (its parent is ${parent[x]}).`, rest, [x]);
        const before = parent[x];
        parent[x] = parent[parent[x]];
        snap(
          3,
          { ...vars, x },
          before === parent[x]
            ? `Grandparent is the same node; nothing to shorten.`
            : `Path halving: point ${x} at its grandparent ${parent[x]}.`,
          rest,
          [x],
        );
        x = parent[x];
        snap(4, { ...vars, x }, `Continue from ${x}.`, rest, [x]);
      }
      snap(2, { ...vars, x }, `${x} is its own parent: a root.`, rest, [], [x]);
      snap(5, { ...vars, x }, `find returns ${x}.`, rest, [], [x]);
      return x;
    };

    snap(
      7,
      {},
      `${n} elements, each in its own set. Apply ${pairs.length} unions.`,
      pairs.map(([a, b]) => `${a}-${b}`),
    );
    pairs.forEach(([a, b], k) => {
      const rest = pairs.slice(k + 1).map(([x, y]) => `${x}-${y}`);
      snap(7, { a, b }, `union(${a}, ${b}).`, rest, [a, b]);
      let ra = find(a, { a, b }, rest);
      let rb = find(b, { a, b, ra }, rest);
      snap(8, { a, b, ra, rb }, `Roots: ${a} → ${ra}, ${b} → ${rb}.`, rest, [ra, rb]);
      if (ra === rb) {
        snap(9, { a, b, ra, rb }, "Same root: already in one set.", rest, [ra]);
        snap(10, { a, b, ra, rb }, "Nothing to merge. Return False.", rest);
        return;
      }
      snap(9, { a, b, ra, rb }, "Different roots: merge the two sets.", rest, [ra, rb]);
      snap(11, { a, b, ra, rb }, `Sizes: ${ra} has ${size[ra]}, ${rb} has ${size[rb]}.`, rest, [
        ra,
        rb,
      ]);
      if (size[ra] < size[rb]) {
        [ra, rb] = [rb, ra];
        snap(12, { a, b, ra, rb }, `Swap so the larger tree (${ra}) stays on top.`, rest, [ra, rb]);
      }
      parent[rb] = ra;
      snap(13, { a, b, ra, rb }, `Hang root ${rb} under ${ra}.`, rest, [], [rb]);
      size[ra] += size[rb];
      snap(14, { a, b, ra, rb }, `${ra}'s set now has ${size[ra]} elements.`, rest, [], [ra]);
      snap(15, { a, b, ra, rb }, "Return True.", rest);
    });
    const sets = new Set(
      range(n).map((i) => {
        let x = i;
        while (parent[x] !== x) x = parent[x];
        return x;
      }),
    ).size;
    frames.push({
      ...frames[frames.length - 1],
      note: `Finished with ${sets} separate set${sets === 1 ? "" : "s"}.`,
    });
    return frames;
  },
});
