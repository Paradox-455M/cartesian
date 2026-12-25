import { defaultGraph, randomizeWeights } from "../helpers";
import {
  defineAlgorithm,
  type Frame,
  type GraphInput,
  type GraphState,
  type Scalar,
} from "../types";

const source = `def kruskal(nodes, edges):
    parent = {v: v for v in nodes}
    tree = []
    for w, u, v in sorted(edges):
        ru, rv = find(parent, u), find(parent, v)
        if ru != rv:
            parent[rv] = ru
            tree.append((u, v, w))
    return tree`;

export const kruskal = defineAlgorithm<{ graph: GraphInput }>({
  id: "kruskal",
  title: "Kruskal's minimum spanning tree",
  blurb:
    "Take edges cheapest first, keeping each one unless it would close a cycle. Union-Find answers that question fast.",
  complexity: { time: "O(E log E)", space: "O(V)" },
  source,
  leetcode: "min-cost-to-connect-all-points",
  fields: [],
  graph: { weighted: true, pickSource: false },
  defaultInput: { graph: defaultGraph },
  randomize: ({ graph }) => ({ graph: randomizeWeights(graph) }),
  trace({ graph }) {
    const parent: Record<string, string> = Object.fromEntries(graph.nodes.map((n) => [n.id, n.id]));
    const find = (x: string) => {
      while (parent[x] !== x) x = parent[x];
      return x;
    };
    const sorted = [...graph.edges].sort(
      (a, b) => a.w - b.w || a.from.localeCompare(b.from) || a.to.localeCompare(b.to),
    );
    const tree: [string, string][] = [];
    const rejected: [string, string][] = [];
    let total = 0;
    const frames: Frame[] = [];
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      rest: number,
      extra: Partial<GraphState> = {},
    ) =>
      frames.push({
        line,
        vars,
        note,
        graph: {
          labels: Object.fromEntries(graph.nodes.map((n) => [n.id, `set ${find(n.id)}`])),
          treeEdges: [...tree],
          rejected: [...rejected],
          visited: graph.nodes
            .filter((n) => tree.some(([a, b]) => a === n.id || b === n.id))
            .map((n) => n.id),
          ...extra,
        },
        aux: [
          {
            label: "edges left (cheapest first)",
            items: sorted.slice(rest).map((e) => `${e.from}${e.to} ${e.w}`),
            front: "start",
          },
          { label: "tree weight", items: [String(total)] },
        ],
      });

    snap(1, {}, `Connect all ${graph.nodes.length} vertices as cheaply as possible.`, 0);
    snap(2, {}, "Every vertex starts in its own set (labels show each vertex's set).", 0);
    snap(3, {}, "The tree starts with no edges.", 0);
    sorted.forEach((e, k) => {
      const { from: u, to: v, w } = e;
      const edge: [string, string] = [u, v];
      snap(4, { w, u, v }, `Next cheapest edge: ${u}–${v} (${w}).`, k + 1, { activeEdge: edge });
      const ru = find(u);
      const rv = find(v);
      snap(5, { w, u, v, ru, rv }, `${u} is in set ${ru}; ${v} is in set ${rv}.`, k + 1, {
        activeEdge: edge,
      });
      if (ru === rv) {
        rejected.push(edge);
        snap(6, { w, u, v, ru, rv }, `Same set: ${u}–${v} would close a cycle. Skip it.`, k + 1);
        return;
      }
      snap(6, { w, u, v, ru, rv }, "Different sets: this edge joins two pieces.", k + 1, {
        activeEdge: edge,
      });
      parent[rv] = ru;
      snap(7, { w, u, v, ru, rv }, `Merge set ${rv} into ${ru}.`, k + 1, { activeEdge: edge });
      tree.push(edge);
      total += w;
      snap(
        8,
        { w, u, v, ru, rv },
        `Keep ${u}–${v}. Tree has ${tree.length} of ${graph.nodes.length - 1} edges.`,
        k + 1,
      );
    });
    snap(
      9,
      {},
      `Minimum spanning tree: ${tree.length} edges, total weight ${total}. Dashed edges were skipped.`,
      sorted.length,
    );
    return frames;
  },
});
