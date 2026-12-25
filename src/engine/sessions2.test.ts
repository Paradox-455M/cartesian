import { describe, expect, it } from "vitest";
import {
  containsDuplicate,
  kadane,
  koko,
  quicksort,
  twoSumHash,
  validPalindrome,
} from "./algorithms/batch1";
import {
  coinChange,
  dailyTemps,
  fastPower,
  floydCycle,
  rotateImage,
  slidingMax,
} from "./algorithms/batch2";
import {
  defaultDag,
  islands,
  kthLargest,
  maxDepth,
  parseGrid,
  prim,
  redundant,
  singleNumber,
  subsets,
  topoSort,
  trieSearch,
  validateBst,
} from "./algorithms/batch3";
import { kruskal } from "./algorithms/kruskal";
import { reachable } from "./algorithms/inorder";
import { defaultGraph } from "./helpers";
import type { Frame } from "./types";

const last = (f: Frame[]) => f[f.length - 1];
const lcg = (seed: number) => () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
const ints = (n: number, seed: number, lo: number, hi: number) => {
  const r = lcg(seed);
  return Array.from({ length: n }, () => lo + Math.floor(r() * (hi - lo + 1)));
};
const seeds = Array.from({ length: 25 }, (_, i) => i + 1);

describe("second sessions agree with reference solutions", () => {
  it("contains duplicate", () => {
    for (const s of seeds) {
      const values = ints(8, s, 1, 12);
      expect(last(containsDuplicate.trace({ values })).line === 5).toBe(
        new Set(values).size < values.length,
      );
    }
  });

  it("kadane", () => {
    for (const s of seeds) {
      const values = ints(9, s, -9, 9);
      let best = -Infinity;
      for (let i = 0; i < 9; i++)
        for (let j = i; j < 9; j++)
          best = Math.max(
            best,
            values.slice(i, j + 1).reduce((a, b) => a + b),
          );
      expect(last(kadane.trace({ values })).vars.best).toBe(best);
    }
  });

  it("two sum with a dictionary", () => {
    for (const s of seeds) {
      const values = ints(8, s, 1, 20);
      const target = ints(1, s * 3, 4, 40)[0];
      const f = last(twoSumHash.trace({ values, target }));
      const exists = values.some((x, i) => values.some((y, j) => i < j && x + y === target));
      expect(f.line === 6).toBe(exists);
      if (exists) {
        const [a, b] = f.array!.found!;
        expect((values[a] as number) + values[b]).toBe(target);
      }
    }
  });

  it("koko", () => {
    for (const s of seeds) {
      const piles = ints(5, s, 1, 40);
      const h = 5 + (s % 6);
      let k = 1;
      while (piles.reduce((a, p) => a + Math.ceil(p / k), 0) > h) k++;
      expect(last(koko.trace({ piles, h })).vars.lo).toBe(k);
    }
  });

  it("quicksort", () => {
    for (const s of seeds) {
      const values = ints(9, s, -20, 20);
      expect(last(quicksort.trace({ values })).array!.values).toEqual(
        [...values].sort((a, b) => a - b),
      );
    }
  });

  it("valid palindrome", () => {
    for (const str of ["Step on no pets!", "race a car", "", "a.", "No 'x' in Nixon", "ab"]) {
      const clean = str.toLowerCase().replace(/[^a-z0-9]/g, "");
      expect(last(validPalindrome.trace({ s: str })).line === 12).toBe(
        clean === [...clean].reverse().join(""),
      );
    }
  });

  it("rotate image", () => {
    for (let n = 2; n <= 6; n++) {
      const m = Array.from({ length: n }, (_, r) =>
        Array.from({ length: n }, (_, c) => r * n + c + 1),
      );
      const rot = m.map((_, r) => m.map((_, c) => m[n - 1 - c][r]));
      expect(last(rotateImage.trace({ n })).grid!.cells).toEqual(rot);
    }
  });

  it("floyd cycle", () => {
    for (let pos = -1; pos < 7; pos++)
      expect(last(floydCycle.trace({ values: [3, 8, 1, 6, 4, 9, 2], pos })).line === 7).toBe(
        pos >= 0,
      );
    expect(last(floydCycle.trace({ values: [], pos: -1 })).line).toBe(8);
  });

  it("daily temperatures", () => {
    for (const s of seeds) {
      const temps = ints(9, s, 60, 80);
      const ref = temps.map((t, i) => {
        const j = temps.findIndex((u, k) => k > i && u > t);
        return j < 0 ? 0 : j - i;
      });
      expect(last(dailyTemps.trace({ temps })).aux![0].items.map(Number)).toEqual(ref);
    }
  });

  it("sliding window maximum", () => {
    for (const s of seeds) {
      const values = ints(10, s, -5, 15);
      const k = 1 + (s % 4);
      const ref = values
        .slice(0, values.length - k + 1)
        .map((_, i) => Math.max(...values.slice(i, i + k)));
      expect(last(slidingMax.trace({ values, k })).aux![1].items.map(Number)).toEqual(ref);
    }
  });

  it("fast power", () => {
    for (let x = -5; x <= 5; x++)
      for (let n = 0; n <= 20; n += 3) {
        expect(last(fastPower.trace({ x, n })).note).toContain(`= ${x ** n},`);
      }
  });

  it("coin change", () => {
    const ref = (coins: number[], amount: number) => {
      const dist = new Map([[0, 0]]);
      const q = [0];
      while (q.length) {
        const a = q.shift()!;
        for (const c of coins)
          if (a + c <= amount && !dist.has(a + c)) {
            dist.set(a + c, dist.get(a)! + 1);
            q.push(a + c);
          }
      }
      return dist.get(amount) ?? -1;
    };
    for (const [coins, amount] of [
      [[1, 4, 5], 12],
      [[2], 3],
      [[3, 7], 20],
      [[5, 10], 0],
      [[2, 5, 10], 19],
    ] as [number[], number][]) {
      expect(last(coinChange.trace({ coins, amount })).note).toMatch(
        ref(coins, amount) < 0 ? /-1/ : new RegExp(`^${ref(coins, amount)} coins`),
      );
    }
  });

  it("max depth", () => {
    const slots = maxDepth.defaultInput.slots;
    const r = reachable(slots);
    const h = (i: number): number =>
      i >= r.length || r[i] == null ? 0 : 1 + Math.max(h(2 * i + 1), h(2 * i + 2));
    expect(last(maxDepth.trace({ slots })).note).toContain(`height is ${h(0)}`);
  });

  it("kth largest", () => {
    for (const s of seeds) {
      const values = ints(9, s, 1, 50);
      const k = 1 + (s % 5);
      const ref = [...values].sort((a, b) => b - a)[k - 1];
      expect(last(kthLargest.trace({ values, k })).note).toContain(`root, ${ref},`);
    }
  });

  it("validate BST", () => {
    expect(last(validateBst.trace(validateBst.defaultInput)).note).toMatch(/Not a valid/);
    expect(
      last(validateBst.trace({ slots: [8, 3, 10, 1, 6, null, 14, null, null, 4, 7] })).note,
    ).toMatch(/valid BST/);
  });

  it("trie wildcard search", () => {
    const words = "bad dad mad bat cab";
    for (const [query, hit] of [
      [".a.", true],
      ["b..", true],
      ["c.b", true],
      ["..d", true],
      ["b", false],
      ["...d", false],
      ["x..", false],
    ] as [string, boolean][]) {
      expect(last(trieSearch.trace({ words, query })).note.startsWith(`"${query}" matches`)).toBe(
        hit,
      );
    }
  });

  it("islands", () => {
    const ref = (rows: string) => {
      const g = parseGrid(rows);
      let n = 0;
      const sink = (r: number, c: number): void => {
        if (g[r]?.[c] !== 1) return;
        g[r][c] = 0;
        sink(r + 1, c);
        sink(r - 1, c);
        sink(r, c + 1);
        sink(r, c - 1);
      };
      g.forEach((row, r) =>
        row.forEach((v, c) => {
          if (v === 1) {
            n++;
            sink(r, c);
          }
        }),
      );
      return n;
    };
    for (const rows of [islands.defaultInput.rows, "111, 010, 111", "101, 010, 101", "0"]) {
      expect(last(islands.trace({ rows })).vars.count).toBe(ref(rows));
    }
  });

  it("topological sort respects every edge", () => {
    const order = last(topoSort.trace({ graph: defaultDag })).graph!.visited;
    expect(order).toHaveLength(defaultDag.nodes.length);
    for (const e of defaultDag.edges)
      expect(order.indexOf(e.from)).toBeLessThan(order.indexOf(e.to));
    const cyclic = { ...defaultDag, edges: [...defaultDag.edges, { from: "G", to: "A", w: 1 }] };
    expect(last(topoSort.trace({ graph: cyclic })).note).toMatch(/cycle/);
  });

  it("redundant connection returns the edge closing the cycle", () => {
    const f = last(redundant.trace(redundant.defaultInput));
    expect(f.graph!.rejected).toEqual([["2", "4"]]);
  });

  it("prim matches kruskal from every start", () => {
    const k = Number(last(kruskal.trace({ graph: defaultGraph })).aux![1].items[0]);
    for (const { id } of defaultGraph.nodes)
      expect(last(prim.trace({ graph: { ...defaultGraph, source: id } })).vars.total).toBe(k);
  });

  it("subsets", () => {
    for (const values of [[], [1], [1, 2, 3], [4, 5, 6, 7]]) {
      const out = last(subsets.trace({ values })).aux![2].items;
      expect(new Set(out).size).toBe(2 ** values.length);
    }
  });

  it("single number", () => {
    expect(last(singleNumber.trace({ values: [4, 9, 1, 9, 6, 4, 1] })).vars.acc).toBe(6);
    expect(last(singleNumber.trace({ values: [255, 3, 255] })).vars.acc).toBe(3);
  });
});
