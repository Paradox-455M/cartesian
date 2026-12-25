import { adjacency, defaultGraph, fmt, randomizeWeights } from "../helpers";
import {
  defineAlgorithm,
  type Frame,
  type GraphInput,
  type GraphState,
  type Scalar,
} from "../types";

const source = `def dijkstra(graph, source):
    dist = {n: inf for n in graph}
    dist[source] = 0
    heap = [(0, source)]
    while heap:
        d, u = heappop(heap)
        if d > dist[u]:
            continue
        for v, w in graph[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heappush(heap, (dist[v], v))
    return dist`;

const heapOrder = (a: [number, string], b: [number, string]) =>
  a[0] - b[0] || a[1].localeCompare(b[1]);

export const dijkstra = defineAlgorithm<{ graph: GraphInput }>({
  id: "dijkstra",
  title: "Dijkstra's shortest paths",
  blurb: "Settle vertices in order of distance from the source, relaxing each outgoing edge once.",
  complexity: { time: "O((V + E) log V)", space: "O(V)" },
  source,
  leetcode: "network-delay-time",
  fields: [],
  graph: { weighted: true, pickSource: true },
  defaultInput: { graph: defaultGraph },
  randomize: ({ graph }) => ({ graph: randomizeWeights(graph) }),
  trace({ graph: input }) {
    const adj = adjacency(input);
    const ids = input.nodes.map((n) => n.id);
    const dist: Record<string, number> = {};
    const parent: Record<string, string | null> = {};
    const visited: string[] = [];
    let heap: [number, string][] = [];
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
          dist: { ...dist },
          labels: Object.fromEntries(Object.entries(dist).map(([k, v]) => [k, fmt(v)])),
          treeEdges: Object.entries(parent)
            .filter((e): e is [string, string] => e[1] !== null)
            .map(([v, u]) => [u, v]),
          visited: [...visited],
          ...extra,
        },
        aux: [
          {
            label: "Priority queue",
            items: [...heap].sort(heapOrder).map(([d, v]) => `${v} ${d}`),
            front: "start",
          },
        ],
      });

    const { source: src } = input;
    snap(1, { source: src }, `Find the cheapest route from ${src} to every vertex.`);
    for (const id of ids) {
      dist[id] = Infinity;
      parent[id] = null;
    }
    snap(2, { source: src }, "Every distance starts out unknown (∞).");
    dist[src] = 0;
    snap(3, { source: src }, "The source is 0 away from itself.", { current: src });
    heap = [[0, src]];
    snap(4, { source: src }, "Seed the priority queue with the source.");

    while (heap.length) {
      snap(
        5,
        { source: src },
        `${heap.length} entr${heap.length === 1 ? "y" : "ies"} waiting in the queue.`,
      );
      heap.sort(heapOrder);
      const [d, u] = heap.shift()!;
      snap(6, { source: src, d, u }, `Pop the closest entry: ${u} at distance ${d}.`, {
        current: u,
      });
      if (d > dist[u]) {
        snap(7, { source: src, d, u }, `Stale entry: ${u} was already reached for ${dist[u]}.`, {
          current: u,
        });
        snap(8, { source: src, d, u }, "Skip it.", { current: u });
        continue;
      }
      snap(7, { source: src, d, u }, `${d} is ${u}'s best distance, so ${u} is now settled.`, {
        current: u,
      });
      if (!visited.includes(u)) visited.push(u);
      for (const [v, w] of adj[u]) {
        const vars = { source: src, d, u, v, w };
        const edge: [string, string] = [u, v];
        snap(9, vars, `Look at edge ${u}–${v} (weight ${w}).`, { current: u, activeEdge: edge });
        if (d + w < dist[v]) {
          snap(10, vars, `${d} + ${w} = ${d + w} beats ${fmt(dist[v])}.`, {
            current: u,
            activeEdge: edge,
          });
          dist[v] = d + w;
          parent[v] = u;
          snap(11, vars, `Record ${v} at ${d + w} via ${u}.`, { current: u, activeEdge: edge });
          heap.push([dist[v], v]);
          snap(12, vars, `Queue ${v} with priority ${dist[v]}.`, { current: u, activeEdge: edge });
        } else {
          snap(10, vars, `${d} + ${w} = ${d + w} is no better than ${fmt(dist[v])}.`, {
            current: u,
            activeEdge: edge,
          });
        }
      }
    }
    snap(13, { source: src }, "The queue is empty; every reachable distance is final.");
    return frames;
  },
});
