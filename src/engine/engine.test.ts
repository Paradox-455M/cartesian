import { describe, expect, it } from "vitest";
import { bfs } from "./algorithms/bfs";
import { binarySearch } from "./algorithms/binarySearch";
import { brackets } from "./algorithms/brackets";
import { bstInsert } from "./algorithms/bstInsert";
import { countBits } from "./algorithms/countBits";
import { countPairs } from "./algorithms/countPairs";
import { dfs } from "./algorithms/dfs";
import { dijkstra } from "./algorithms/dijkstra";
import { hanoi } from "./algorithms/hanoi";
import { hashProbing } from "./algorithms/hashProbing";
import { heapify } from "./algorithms/heapify";
import { inorder, reachable } from "./algorithms/inorder";
import { insertionSort } from "./algorithms/insertionSort";
import { kruskal } from "./algorithms/kruskal";
import { lcs } from "./algorithms/lcs";
import { longestUnique } from "./algorithms/longestUnique";
import { attacker, nQueens } from "./algorithms/nQueens";
import { pairSum } from "./algorithms/pairSum";
import { reverseList } from "./algorithms/reverseList";
import { makeGrid, spiral } from "./algorithms/spiral";
import { parseWords, trie } from "./algorithms/trie";
import { parsePairs, unionFind } from "./algorithms/unionFind";
import { adjacency, defaultGraph } from "./helpers";
import { algorithms } from "./registry";
import type { Frame } from "./types";

const last = <T>(xs: T[]) => xs[xs.length - 1];
const lcg = (seed: number) => () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
const randInts = (n: number, seed: number, lo = -10, hi = 30) => {
  const r = lcg(seed);
  return Array.from({ length: n }, () => lo + Math.floor(r() * (hi - lo + 1)));
};
const sortNum = (xs: number[]) => [...xs].sort((a, b) => a - b);

describe("every algorithm", () => {
  it("has a unique id", () => {
    expect(new Set(algorithms.map((a) => a.id)).size).toBe(algorithms.length);
  });

  for (const algo of algorithms) {
    it(`${algo.id}: frames point at real source lines and carry narration`, () => {
      const frames: Frame[] = algo.trace(algo.defaultInput);
      const lines = algo.source.split("\n").length;
      expect(frames.length).toBeGreaterThan(3);
      for (const f of frames) {
        expect(f.line).toBeGreaterThanOrEqual(1);
        expect(f.line).toBeLessThanOrEqual(lines);
        expect(f.note.length).toBeGreaterThan(0);
      }
    });

    if (algo.randomize) {
      it(`${algo.id}: randomized inputs trace without throwing`, () => {
        for (let k = 0; k < 20; k++)
          expect(algo.trace(algo.randomize!(algo.defaultInput)).length).toBeGreaterThan(0);
      });
    }
  }

  it("array algorithms survive empty and single-element input", () => {
    for (const algo of [pairSum, binarySearch, insertionSort, countPairs, heapify, reverseList]) {
      for (const values of [[], [5]])
        expect(algo.trace({ values, target: 5 } as never).length).toBeGreaterThan(0);
    }
  });
});

describe("chapter 1 · count pairs", () => {
  it("counts n(n-1)/2 steps and the right number of equal pairs", () => {
    for (let seed = 1; seed < 20; seed++) {
      const values = randInts(9, seed, 1, 4);
      const f = last(countPairs.trace({ values }));
      let pairs = 0;
      values.forEach((x, i) =>
        values.forEach((y, j) => {
          if (i < j && x === y) pairs++;
        }),
      );
      expect(f.vars.steps).toBe((9 * 8) / 2);
      expect(f.vars.pairs).toBe(pairs);
    }
  });
});

describe("chapter 2 · pair sum", () => {
  it("agrees with brute force on random sorted arrays", () => {
    for (let seed = 1; seed < 60; seed++) {
      const values = sortNum(randInts(8, seed));
      const target = randInts(1, seed * 7)[0] * 2;
      const exists = values.some((x, i) => values.some((y, j) => i < j && x + y === target));
      expect(last(pairSum.trace({ values, target })).line === 6).toBe(exists);
    }
  });
});

describe("chapter 3 · hash probing", () => {
  it("stores every key reachable by probing from its home slot", () => {
    for (let seed = 1; seed < 30; seed++) {
      const size = 11;
      const keys = randInts(9, seed, 0, 99);
      const table = last(hashProbing.trace({ keys, size })).array!.values;
      expect(sortNum(table.filter((v): v is number => v !== null))).toEqual(sortNum(keys));
      for (const k of keys) {
        let s = k % size;
        while (table[s] !== k) {
          expect(table[s]).not.toBeNull();
          s = (s + 1) % size;
        }
      }
    }
  });
});

describe("chapter 4 · binary search", () => {
  it("finds every present value and rejects absent ones", () => {
    const { values } = binarySearch.defaultInput;
    values.forEach((v, i) => {
      const f = last(binarySearch.trace({ values, target: v }));
      expect(f.line).toBe(6);
      expect(f.vars.mid).toBe(i);
    });
    expect(last(binarySearch.trace({ values, target: 3 })).line).toBe(11);
  });
});

describe("chapter 5 · insertion sort", () => {
  it("sorts random input", () => {
    for (let seed = 1; seed < 30; seed++) {
      const values = randInts(9, seed);
      expect(last(insertionSort.trace({ values, target: 0 })).array!.values).toEqual(
        sortNum(values),
      );
    }
  });
});

describe("chapter 6 · longest unique substring", () => {
  const brute = (s: string) => {
    let best = 0;
    for (let i = 0; i < s.length; i++)
      for (let j = i; j < s.length; j++)
        if (new Set(s.slice(i, j + 1)).size === j - i + 1) best = Math.max(best, j - i + 1);
    return best;
  };
  it("matches brute force", () => {
    for (const s of ["", "a", "abcabcbb", "bbbbb", "pwwkew", "dvdf", "abcadbcbbe", "tmmzuxt"]) {
      expect(last(longestUnique.trace({ s })).vars.best ?? 0).toBe(brute(s));
    }
  });
});

describe("chapter 7 · spiral", () => {
  it("visits every cell exactly once in spiral order", () => {
    for (let rows = 1; rows <= 6; rows++)
      for (let cols = 1; cols <= 7; cols++) {
        const out = last(spiral.trace({ rows, cols })).aux![0].items.map(Number);
        expect(sortNum(out)).toEqual(makeGrid(rows, cols).flat());
        expect(out.slice(0, cols)).toEqual(makeGrid(rows, cols)[0]);
      }
  });
});

describe("chapter 8 · reverse list", () => {
  it("returns the list reversed", () => {
    for (const values of [[], [1], [1, 2], [4, 8, 15, 16, 23, 42]]) {
      const f = last(reverseList.trace({ values }));
      const { next, pointers } = f.list!;
      const out: number[] = [];
      for (let i = pointers.head ?? null; i !== null; i = next[i]) out.push(values[i]);
      expect(out).toEqual([...values].reverse());
    }
  });
});

describe("chapter 9 · brackets", () => {
  const ref = (t: string) => {
    const st: string[] = [];
    const m: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
    for (const c of t) {
      if ("([{".includes(c)) st.push(c);
      else if (c in m && st.pop() !== m[c]) return false;
    }
    return st.length === 0;
  };
  it("agrees with a reference checker", () => {
    for (const text of ["", "()", "([]{})", "([)]", "((", "}{", "a(b[c]d)e", "{[(a)b]}(c]"]) {
      const f = last(brackets.trace({ text }));
      expect(f.note.includes("Return True")).toBe(ref(text));
    }
  });
});

const unitBfs = (src: string) => {
  const adj = adjacency(defaultGraph);
  const lv: Record<string, number> = { [src]: 0 };
  const q = [src];
  while (q.length) {
    const u = q.shift()!;
    for (const [v] of adj[u])
      if (!(v in lv)) {
        lv[v] = lv[u] + 1;
        q.push(v);
      }
  }
  return lv;
};

describe("chapter 10 · BFS", () => {
  it("labels every vertex with its edge distance", () => {
    for (const { id } of defaultGraph.nodes) {
      const labels = last(bfs.trace({ graph: { ...defaultGraph, source: id } })).graph!.labels;
      expect(Object.fromEntries(Object.entries(labels).map(([k, v]) => [k, Number(v)]))).toEqual(
        unitBfs(id),
      );
    }
  });
});

describe("chapter 11 · Hanoi", () => {
  it("moves the whole tower legally in 2^n - 1 moves", () => {
    for (let disks = 1; disks <= 5; disks++) {
      const frames = hanoi.trace({ disks });
      for (const f of frames)
        for (const s of f.stacks!.stacks) {
          const items = s.items as number[];
          items.forEach((d, k) => k && expect(d).toBeLessThan(items[k - 1]));
        }
      const f = last(frames);
      expect(f.stacks!.stacks[2].items).toHaveLength(disks);
      expect(f.aux![1].items[0]).toBe(String(2 ** disks - 1));
    }
  });
});

describe("chapter 12 · LCS", () => {
  const ref = (a: string, b: string): number => {
    const memo = new Map<string, number>();
    const go = (i: number, j: number): number => {
      if (i === a.length || j === b.length) return 0;
      const k = `${i},${j}`;
      if (!memo.has(k))
        memo.set(k, a[i] === b[j] ? 1 + go(i + 1, j + 1) : Math.max(go(i + 1, j), go(i, j + 1)));
      return memo.get(k)!;
    };
    return go(0, 0);
  };
  it("matches a memoized recursive reference", () => {
    for (const [a, b] of [
      ["ABCBDAB", "BDCABA"],
      ["", "ABC"],
      ["AAAA", "AA"],
      ["XMJYAUZ", "MZJAWXU"],
    ]) {
      const g = last(lcs.trace({ a, b })).grid!;
      expect(g.cells[a.length][b.length]).toBe(ref(a, b));
    }
  });
});

describe("chapter 13 · in-order", () => {
  it("lists reachable keys in in-order", () => {
    const slots = inorder.defaultInput.slots;
    const ref: number[] = [];
    const r = reachable(slots);
    const go = (i: number) => {
      if (i >= r.length || r[i] == null) return;
      go(2 * i + 1);
      ref.push(r[i]!);
      go(2 * i + 2);
    };
    go(0);
    expect(last(inorder.trace({ slots })).aux![1].items.map(Number)).toEqual(ref);
    expect(ref).toEqual(sortNum(ref)); // the default tree is a BST
  });
});

describe("chapter 14 · heapify", () => {
  it("produces a valid min-heap permutation", () => {
    for (let seed = 1; seed < 30; seed++) {
      const values = randInts(11, seed);
      const a = last(heapify.trace({ values })).array!.values as number[];
      expect(sortNum(a)).toEqual(sortNum(values));
      a.forEach((v, i) => i && expect(a[Math.floor((i - 1) / 2)]).toBeLessThanOrEqual(v));
    }
  });
});

describe("chapter 15 · BST insert", () => {
  it("keeps the search-tree order", () => {
    for (let seed = 1; seed < 20; seed++) {
      const keys = randInts(9, seed, 1, 99);
      const nodes = last(bstInsert.trace({ keys })).tree!.nodes;
      const val = new Map(nodes.map((n) => [Number(n.id), Number(n.label)]));
      const out: number[] = [];
      const go = (i: number) => {
        if (!val.has(i)) return;
        go(2 * i + 1);
        out.push(val.get(i)!);
        go(2 * i + 2);
      };
      go(0);
      expect(out).toEqual(sortNum(out));
      expect(out.length).toBeGreaterThan(0);
    }
  });
});

describe("chapter 16 · trie", () => {
  it("has one node per distinct prefix and marks exactly the words", () => {
    const words = parseWords(trie.defaultInput.words);
    const nodes = last(trie.trace(trie.defaultInput)).tree!.nodes;
    const prefixes = new Set(words.flatMap((w) => [...w].map((_, k) => w.slice(0, k + 1))));
    expect(nodes.length).toBe(prefixes.size + 1);
    expect(new Set(nodes.filter((n) => n.terminal).map((n) => n.id))).toEqual(new Set(words));
  });
});

describe("chapter 17 · DFS", () => {
  it("matches a reference recursive DFS from every source", () => {
    const adj = adjacency(defaultGraph);
    for (const { id } of defaultGraph.nodes) {
      const ref: string[] = [];
      const go = (u: string) => {
        ref.push(u);
        for (const [v] of adj[u]) if (!ref.includes(v)) go(v);
      };
      go(id);
      expect(last(dfs.trace({ graph: { ...defaultGraph, source: id } })).graph!.visited).toEqual(
        ref,
      );
    }
  });
});

describe("chapter 18 · Dijkstra", () => {
  it("matches Bellman-Ford from every source", () => {
    for (const { id: source } of defaultGraph.nodes) {
      const input = { ...defaultGraph, source };
      const adj = adjacency(input);
      const ref: Record<string, number> = Object.fromEntries(
        defaultGraph.nodes.map((n) => [n.id, Infinity]),
      );
      ref[source] = 0;
      for (let k = 0; k < defaultGraph.nodes.length; k++)
        for (const u in adj) for (const [v, w] of adj[u]) ref[v] = Math.min(ref[v], ref[u] + w);
      expect(last(dijkstra.trace({ graph: input })).graph!.dist).toEqual(ref);
    }
  });
});

describe("chapter 19 · union-find", () => {
  it("ends with the same components as the union graph", () => {
    const { n, unions } = unionFind.defaultInput;
    const parent = last(unionFind.trace({ n, unions })).array!.values as number[];
    const root = (x: number) => {
      while (parent[x] !== x) x = parent[x];
      return x;
    };
    const comp = Array.from({ length: n }, (_, i) => i);
    const cf = (x: number): number => (comp[x] === x ? x : cf(comp[x]));
    for (const [a, b] of parsePairs(unions, n)) comp[cf(a)] = cf(b);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) expect(root(i) === root(j)).toBe(cf(i) === cf(j));
  });
});

describe("chapter 20 · Kruskal", () => {
  it("weighs the same as Prim's tree", () => {
    const adj = adjacency(defaultGraph);
    const inTree = new Set(["A"]);
    let prim = 0;
    while (inTree.size < defaultGraph.nodes.length) {
      let best: [string, number] | null = null;
      for (const u of inTree)
        for (const [v, w] of adj[u]) if (!inTree.has(v) && (!best || w < best[1])) best = [v, w];
      inTree.add(best![0]);
      prim += best![1];
    }
    const f = last(kruskal.trace({ graph: defaultGraph }));
    expect(f.graph!.treeEdges).toHaveLength(defaultGraph.nodes.length - 1);
    expect(Number(f.aux![1].items[0])).toBe(prim);
  });
});

describe("chapter 21 · N-Queens", () => {
  it("finds a valid placement for 4..7 and none for 3", () => {
    for (let n = 4; n <= 7; n++) {
      const g = last(nQueens.trace({ n })).grid!;
      const cols = g.cells.map((row) => row.indexOf("♛"));
      expect(cols.every((c) => c >= 0)).toBe(true);
      cols.forEach((c, r) => expect(attacker(cols.slice(0, r), r, c)).toBe(-1));
    }
    expect(last(nQueens.trace({ n: 3 })).note).toMatch(/No solution/);
  });
});

describe("chapter 22 · count bits", () => {
  it("matches popcount", () => {
    for (const x of [0, 1, 2, 3, 255, 256, 46184, 65535, 12345]) {
      const pop = x
        .toString(2)
        .split("")
        .filter((b) => b === "1").length;
      expect(last(countBits.trace({ x })).vars.count).toBe(pop);
    }
  });
});
