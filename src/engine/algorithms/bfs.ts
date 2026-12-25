import { adjacency, defaultGraph } from "../helpers";
import {
  defineAlgorithm,
  type Frame,
  type GraphInput,
  type GraphState,
  type Scalar,
} from "../types";

const source = `def bfs(graph, source):
    level = {source: 0}
    queue = deque([source])
    while queue:
        u = queue.popleft()
        for v in graph[u]:
            if v not in level:
                level[v] = level[u] + 1
                queue.append(v)
    return level`;

export const bfs = defineAlgorithm<{ graph: GraphInput }>({
  id: "bfs",
  title: "Breadth-first search with a queue",
  blurb:
    "A FIFO queue makes the search fan out one ring at a time, so each vertex is found at its fewest-edges distance.",
  complexity: { time: "O(V + E)", space: "O(V)" },
  source,
  fields: [],
  graph: { weighted: false, pickSource: true },
  defaultInput: { graph: defaultGraph },
  trace({ graph }) {
    const adj = adjacency(graph);
    const src = graph.source;
    const level: Record<string, number> = {};
    const parent: Record<string, string> = {};
    const done: string[] = [];
    let queue: string[] = [];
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
          labels: Object.fromEntries(Object.entries(level).map(([k, v]) => [k, String(v)])),
          treeEdges: Object.entries(parent).map(([v, u]) => [u, v]),
          visited: [...done],
          ...extra,
        },
        aux: [{ label: "queue (front → back)", items: [...queue], front: "start" }],
      });

    snap(
      1,
      { source: src },
      `Explore outward from ${src}. Numbers show each vertex's level (edges from ${src}).`,
    );
    level[src] = 0;
    snap(2, { source: src }, `${src} is level 0.`, { current: src });
    queue = [src];
    snap(3, { source: src }, "Put the source in the queue.");
    while (queue.length) {
      snap(4, { source: src }, `${queue.length} vertex(es) waiting.`);
      const u = queue.shift()!;
      done.push(u);
      snap(5, { source: src, u }, `Take ${u} from the front (level ${level[u]}).`, { current: u });
      for (const [v] of adj[u]) {
        const edge: [string, string] = [u, v];
        snap(6, { source: src, u, v }, `Neighbour ${v}.`, { current: u, activeEdge: edge });
        if (v in level) {
          snap(
            7,
            { source: src, u, v },
            `${v} was already discovered at level ${level[v]}; skip.`,
            { current: u, activeEdge: edge },
          );
          continue;
        }
        snap(7, { source: src, u, v }, `${v} is new.`, { current: u, activeEdge: edge });
        level[v] = level[u] + 1;
        parent[v] = u;
        snap(8, { source: src, u, v }, `${v} is one step further: level ${level[v]}.`, {
          current: u,
          activeEdge: edge,
        });
        queue.push(v);
        snap(9, { source: src, u, v }, `Join ${v} to the back of the queue.`, {
          current: u,
          activeEdge: edge,
        });
      }
    }
    snap(
      10,
      { source: src },
      "Queue empty. Levels are fewest-edge distances; the blue edges form a BFS tree.",
    );
    return frames;
  },
});
