import { adjacency, defaultGraph } from "../helpers";
import {
  defineAlgorithm,
  type Frame,
  type GraphInput,
  type GraphState,
  type Scalar,
} from "../types";

const source = `def dfs(graph, u, seen, order):
    seen.add(u)
    order.append(u)
    for v in graph[u]:
        if v not in seen:
            dfs(graph, v, seen, order)
    return order`;

export const dfs = defineAlgorithm<{ graph: GraphInput }>({
  id: "dfs",
  title: "Depth-first search",
  blurb:
    "Follow one path as deep as it goes, then back up to the most recent vertex with an unexplored neighbour.",
  complexity: { time: "O(V + E)", space: "O(V)" },
  source,
  fields: [],
  graph: { weighted: false, pickSource: true },
  defaultInput: { graph: defaultGraph },
  trace({ graph }) {
    const adj = adjacency(graph);
    const order: string[] = [];
    const parent: Record<string, string> = {};
    const calls: string[] = [];
    const frames: Frame[] = [];
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      extra: Partial<GraphState> = {},
    ) =>
      frames.push({
        line,
        vars,
        note,
        graph: {
          labels: Object.fromEntries(order.map((v, k) => [v, `#${k + 1}`])),
          treeEdges: Object.entries(parent).map(([v, u]) => [u, v]),
          visited: [...order],
          ...extra,
        },
        aux: [
          { label: "call stack (newest last)", items: [...calls], front: "end" },
          { label: "order", items: [...order] },
        ],
      });

    const visit = (u: string) => {
      calls.push(`dfs(${u})`);
      snap(1, { u }, `Enter dfs(${u}).`, { current: u });
      order.push(u);
      snap(2, { u }, `Mark ${u} as seen.`, { current: u });
      snap(3, { u }, `${u} is visit #${order.length}.`, { current: u });
      for (const [v] of adj[u]) {
        const edge: [string, string] = [u, v];
        snap(4, { u, v }, `Try neighbour ${v}.`, { current: u, activeEdge: edge });
        if (order.includes(v)) {
          snap(5, { u, v }, `${v} is already seen.`, { current: u, activeEdge: edge });
          continue;
        }
        snap(5, { u, v }, `${v} is unseen: go deeper.`, { current: u, activeEdge: edge });
        parent[v] = u;
        snap(6, { u, v }, `Recurse into ${v}; ${u} waits on the call stack.`, {
          current: u,
          activeEdge: edge,
        });
        visit(v);
        snap(6, { u, v }, `Back in dfs(${u}) after finishing ${v}.`, { current: u });
      }
      snap(7, { u }, `All of ${u}'s neighbours are handled; return.`, { current: u });
      calls.pop();
    };
    visit(graph.source);
    frames.push({
      ...frames[frames.length - 1],
      note: `Visit order: ${order.join(" → ")}. Blue edges form the DFS tree.`,
    });
    return frames;
  },
});
