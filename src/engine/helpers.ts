import type { Cell, GraphInput, TreeNodeView } from "./types";

export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const randInt = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
export const fmt = (n: number) => (Number.isFinite(n) ? String(n) : "∞");
export const show = (v: Cell) => (v === null ? "None" : String(v));

/** Undirected adjacency list, neighbours in a stable alphabetical order. */
export function adjacency({ nodes, edges }: GraphInput) {
  const adj: Record<string, [string, number][]> = {};
  for (const n of nodes) adj[n.id] = [];
  for (const e of edges) {
    adj[e.from]?.push([e.to, e.w]);
    adj[e.to]?.push([e.from, e.w]);
  }
  for (const k in adj) adj[k].sort((a, b) => a[0].localeCompare(b[0]));
  return adj;
}

export const defaultGraph: GraphInput = {
  source: "A",
  nodes: [
    { id: "A", x: 10, y: 14 },
    { id: "B", x: 38, y: 8 },
    { id: "C", x: 66, y: 12 },
    { id: "D", x: 90, y: 30 },
    { id: "E", x: 14, y: 52 },
    { id: "F", x: 44, y: 40 },
    { id: "G", x: 70, y: 56 },
    { id: "H", x: 36, y: 66 },
  ],
  edges: [
    { from: "A", to: "B", w: 4 },
    { from: "A", to: "E", w: 2 },
    { from: "B", to: "C", w: 5 },
    { from: "B", to: "F", w: 1 },
    { from: "C", to: "D", w: 3 },
    { from: "C", to: "G", w: 6 },
    { from: "E", to: "F", w: 7 },
    { from: "E", to: "H", w: 3 },
    { from: "F", to: "G", w: 2 },
    { from: "F", to: "C", w: 2 },
    { from: "G", to: "D", w: 4 },
    { from: "H", to: "G", w: 9 },
  ],
};

export const randomizeWeights = (g: GraphInput): GraphInput => ({
  ...g,
  edges: g.edges.map((e) => ({ ...e, w: randInt(1, 9) })),
});

/**
 * Lays out a binary tree stored heap-style (children of i at 2i+1, 2i+2).
 * x spreads each level evenly across 0..100 so shape mirrors the index structure.
 */
export function binaryLayout(slots: Cell[]): TreeNodeView[] {
  const out: TreeNodeView[] = [];
  slots.forEach((v, i) => {
    if (v === null || v === undefined) return;
    const depth = Math.floor(Math.log2(i + 1));
    const pos = i + 1 - 2 ** depth;
    const x = ((pos + 0.5) / 2 ** depth) * 100;
    const parent = i === 0 ? null : String(Math.floor((i - 1) / 2));
    out.push({ id: String(i), label: String(v), x, y: depth, parent });
  });
  return out;
}

/**
 * Tidy-ish layout for an n-ary forest given parent links: leaves are spaced evenly
 * in DFS order and every parent is centred over its children.
 */
export function naryLayout(
  items: { id: string; label: string; parent: string | null; terminal?: boolean }[],
): TreeNodeView[] {
  const kids: Record<string, string[]> = {};
  const roots: string[] = [];
  for (const it of items) {
    if (it.parent === null) roots.push(it.id);
    else (kids[it.parent] ??= []).push(it.id);
  }
  const byId = Object.fromEntries(items.map((it) => [it.id, it]));
  const pos: Record<string, { x: number; y: number }> = {};
  let leaf = 0;
  const place = (id: string, depth: number): number => {
    const cs = kids[id] ?? [];
    const x = cs.length
      ? cs.map((c) => place(c, depth + 1)).reduce((a, b) => a + b) / cs.length
      : leaf++;
    pos[id] = { x, y: depth };
    return x;
  };
  roots.forEach((r) => place(r, 0));
  const span = Math.max(1, leaf - 1);
  return items.map((it) => ({
    ...byId[it.id],
    x: leaf <= 1 ? 50 : 6 + (pos[it.id].x / span) * 88,
    y: pos[it.id].y,
  }));
}
