import {
  adjacency,
  binaryLayout,
  defaultGraph,
  naryLayout,
  randInt,
  randomizeWeights,
  range,
} from "../helpers";
import {
  defineAlgorithm,
  type Coord,
  type Frame,
  type GraphInput,
  type GraphState,
  type Scalar,
} from "../types";
import { reachable } from "./inorder";
import { parseWords } from "./trie";

const SLOTS_FIELD = {
  key: "slots",
  label: "Tree, level by level (_ = empty)",
  kind: "numbers",
  gaps: true,
  maxLen: 15,
  min: -99,
  max: 99,
} as const;

// ── Chapter 13 · Maximum Depth (post-order) ─────────────────────────────────────────

export const maxDepth = defineAlgorithm<{ slots: (number | null)[] }>({
  id: "max-depth",
  title: "Height of a tree (post-order)",
  blurb:
    "A node can only know its height after both children report theirs, so the answer bubbles up from the leaves.",
  complexity: { time: "O(n)", space: "O(height)" },
  leetcode: "maximum-depth-of-binary-tree",
  source: `def max_depth(node):
    if node is None:
        return 0
    left = max_depth(node.left)
    right = max_depth(node.right)
    return 1 + max(left, right)`,
  fields: [SLOTS_FIELD],
  defaultInput: { slots: [3, 9, 20, null, null, 15, 7, null, null, null, null, 4] },
  trace({ slots: raw }) {
    const slots = reachable(raw);
    const depthOf: Record<string, number> = {};
    const calls: string[] = [];
    const frames: Frame[] = [];
    const nodes = () =>
      binaryLayout(slots).map((nd) =>
        nd.id in depthOf ? { ...nd, label: `${nd.label}·${depthOf[nd.id]}` } : nd,
      );
    const snap = (line: number, vars: Record<string, Scalar>, note: string, at: number | null) =>
      frames.push({
        line,
        vars,
        note,
        tree: {
          nodes: nodes(),
          active: at !== null && slots[at] != null ? [String(at)] : [],
          found: Object.keys(depthOf),
        },
        aux: [{ label: "call stack (newest last)", items: [...calls], front: "end" }],
      });

    const go = (i: number, parent: number | null): number => {
      const v = i < slots.length ? slots[i] : null;
      calls.push(v == null ? "depth(None)" : `depth(${v})`);
      if (v == null) {
        snap(
          1,
          { node: null },
          parent === null ? "The tree is empty." : `Missing child of ${slots[parent]}.`,
          parent,
        );
        snap(2, { node: null }, "node is None.", parent);
        snap(3, { node: null }, "An empty tree has height 0.", parent);
        calls.pop();
        return 0;
      }
      snap(1, { node: v }, `Ask node ${v} for its height.`, i);
      snap(2, { node: v }, `${v} is a real node.`, i);
      snap(4, { node: v }, `First, how tall is ${v}'s left subtree?`, i);
      const left = go(2 * i + 1, i);
      snap(5, { node: v, left }, `Left reported ${left}. Now the right subtree.`, i);
      const right = go(2 * i + 2, i);
      const h = 1 + Math.max(left, right);
      depthOf[String(i)] = h;
      snap(
        6,
        { node: v, left, right },
        `${v} is 1 + max(${left}, ${right}) = ${h} tall. (Labels show value·height.)`,
        i,
      );
      calls.pop();
      return h;
    };
    const h = go(0, null);
    frames.push({ ...frames[frames.length - 1], note: `The tree's height is ${h}.` });
    return frames;
  },
});

// ── Chapter 14 · Kth Largest with a size-k min-heap ─────────────────────────────────

function heapPush(h: number[], x: number) {
  h.push(x);
  for (let i = h.length - 1; i > 0;) {
    const p = Math.floor((i - 1) / 2);
    if (h[p] <= h[i]) break;
    [h[p], h[i]] = [h[i], h[p]];
    i = p;
  }
}
function heapPop(h: number[]) {
  const top = h[0];
  const last = h.pop()!;
  if (h.length) {
    h[0] = last;
    for (let i = 0; ;) {
      let s = i;
      for (const c of [2 * i + 1, 2 * i + 2]) if (c < h.length && h[c] < h[s]) s = c;
      if (s === i) break;
      [h[i], h[s]] = [h[s], h[i]];
      i = s;
    }
  }
  return top;
}

export const kthLargest = defineAlgorithm<{ values: number[]; k: number }>({
  id: "kth-largest",
  title: "Kth largest with a min-heap",
  blurb:
    "Keep only the k biggest values seen so far in a min-heap. Its root is the smallest of them: the kth largest.",
  complexity: { time: "O(n log k)", space: "O(k)" },
  leetcode: "kth-largest-element-in-an-array",
  source: `def kth_largest(nums, k):
    heap = []
    for x in nums:
        heappush(heap, x)
        if len(heap) > k:
            heappop(heap)
    return heap[0]`,
  fields: [
    { key: "values", label: "Values", kind: "numbers", maxLen: 12, min: -99, max: 99 },
    { key: "k", label: "k", kind: "number", min: 1, max: 7 },
  ],
  defaultInput: { values: [3, 2, 1, 5, 6, 4, 9, 7], k: 3 },
  randomize: ({ k }) => ({
    k,
    values: Array.from({ length: randInt(6, 11) }, () => randInt(1, 50)),
  }),
  trace({ values, k: rawK }) {
    const k = Math.min(rawK, Math.max(1, values.length));
    const heap: number[] = [];
    const frames: Frame[] = [];
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      i: number | null,
      extra: { found?: string[]; active?: string[] } = {},
    ) =>
      frames.push({
        line,
        vars,
        note,
        array: {
          values: [...values],
          pointers: i === null ? {} : { x: i },
          settled: i === null ? [] : range(i),
        },
        tree: { nodes: binaryLayout(heap), ...extra },
        aux: [{ label: `heap (size ≤ ${k})`, items: heap.map(String) }],
      });

    snap(
      1,
      { k },
      rawK > k ? `k lowered to ${k} to fit the input.` : `Find the ${k}th largest value.`,
      null,
    );
    snap(2, { k }, "The heap will hold at most k values.", null);
    values.forEach((x, i) => {
      snap(3, { k, x }, `Next value ${x}.`, i);
      heapPush(heap, x);
      snap(4, { k, x }, `Push ${x}; it sifts up to its place.`, i, {
        active: [String(heap.indexOf(x))],
      });
      if (heap.length > k) {
        snap(5, { k, x }, `${heap.length} > ${k}: one value too many.`, i, { active: ["0"] });
        const gone = heapPop(heap);
        snap(6, { k, x }, `Pop the smallest, ${gone}. It can't be among the ${k} largest.`, i);
      } else snap(5, { k, x }, `Only ${heap.length} of ${k} slots used.`, i);
    });
    snap(
      7,
      { k },
      heap.length ? `The root, ${heap[0]}, is the ${k}th largest.` : "No values.",
      null,
      heap.length ? { found: ["0"] } : {},
    );
    return frames;
  },
});

// ── Chapter 15 · Validate BST with bounds ───────────────────────────────────────────

export const validateBst = defineAlgorithm<{ slots: (number | null)[] }>({
  id: "validate-bst",
  title: "Validate a binary search tree",
  blurb:
    "Each node must sit strictly inside a (low, high) window inherited from all its ancestors, not just its parent.",
  complexity: { time: "O(n)", space: "O(height)" },
  leetcode: "validate-binary-search-tree",
  source: `def valid(node, low=-inf, high=inf):
    if node is None:
        return True
    if not (low < node.val < high):
        return False
    return (valid(node.left, low, node.val) and
            valid(node.right, node.val, high))`,
  fields: [SLOTS_FIELD],
  defaultInput: { slots: [8, 3, 10, 1, 6, null, 14, null, null, 4, 9] },
  trace({ slots: raw }) {
    const slots = reachable(raw);
    const nodes = binaryLayout(slots);
    const ok: string[] = [];
    const calls: string[] = [];
    const frames: Frame[] = [];
    const b = (v: number) => (Number.isFinite(v) ? String(v) : v > 0 ? "∞" : "-∞");
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      at: number | null,
      bad = false,
    ) =>
      frames.push({
        line,
        vars,
        note,
        tree: {
          nodes,
          visited: [...ok],
          active: at !== null && slots[at] != null && !bad ? [String(at)] : [],
          found: [],
        },
        aux: [
          { label: "call stack (newest last)", items: [...calls], front: "end" },
          ...(bad && at !== null
            ? [{ label: "violation", items: [`${slots[at]} at index ${at}`] }]
            : []),
        ],
      });

    const go = (i: number, low: number, high: number, parent: number | null): boolean => {
      const v = i < slots.length ? slots[i] : null;
      const vars = { node: v ?? null, low: b(low), high: b(high) };
      calls.push(`valid(${v ?? "None"}, ${b(low)}, ${b(high)})`);
      if (v == null) {
        snap(1, vars, parent === null ? "Empty tree." : `Empty child of ${slots[parent]}.`, parent);
        snap(2, vars, "None is always valid.", parent);
        snap(3, vars, "Return True.", parent);
        calls.pop();
        return true;
      }
      snap(1, vars, `Check ${v} against the window (${b(low)}, ${b(high)}).`, i);
      snap(2, vars, `${v} is a real node.`, i);
      if (!(low < v && v < high)) {
        snap(
          4,
          vars,
          `${v} is outside (${b(low)}, ${b(high)}). Its parent may be fine, but an older ancestor rules it out.`,
          i,
          true,
        );
        snap(5, vars, "Return False all the way up.", i, true);
        calls.pop();
        return false;
      }
      snap(4, vars, `${b(low)} < ${v} < ${b(high)}: fine.`, i);
      ok.push(String(i));
      snap(6, vars, `Left subtree must stay below ${v}: window (${b(low)}, ${v}).`, i);
      if (!go(2 * i + 1, low, v, i)) {
        calls.pop();
        return false;
      }
      snap(7, vars, `Right subtree must stay above ${v}: window (${v}, ${b(high)}).`, i);
      const r = go(2 * i + 2, v, high, i);
      calls.pop();
      return r;
    };
    const valid = go(0, -Infinity, Infinity, null);
    frames.push({
      ...frames[frames.length - 1],
      note: valid ? "Every node fits its window: a valid BST." : "Not a valid BST.",
    });
    return frames;
  },
});

// ── Chapter 16 · Wildcard search in a trie ──────────────────────────────────────────

export const trieSearch = defineAlgorithm<{ words: string; query: string }>({
  id: "trie-search",
  title: "Wildcard search in a trie",
  blurb:
    "A letter follows one edge; a '.' must try every child. That branching turns lookup into a small depth-first search.",
  complexity: { time: "O(L) without dots, up to O(nodes) with", space: "O(L)" },
  leetcode: "design-add-and-search-words-data-structure",
  source: `def search(node, word, i):
    if i == len(word):
        return node.is_word
    ch = word[i]
    if ch == ".":
        return any(search(child, word, i + 1)
                   for child in node.children.values())
    if ch not in node.children:
        return False
    return search(node.children[ch], word, i + 1)`,
  fields: [
    {
      key: "words",
      label: "Dictionary (up to 6 words)",
      kind: "text",
      maxLen: 48,
      allowed: /^[a-z ,]*$/,
      hint: "lowercase words separated by spaces",
    },
    {
      key: "query",
      label: "Query (. = any letter)",
      kind: "text",
      maxLen: 8,
      allowed: /^[a-z.]*$/,
      hint: "lowercase letters and dots",
    },
  ],
  defaultInput: { words: "bad dad mad bat cab", query: ".a." },
  trace({ words: text, query }) {
    const words = parseWords(text);
    const items = [{ id: "", label: "•", parent: null as string | null, terminal: false }];
    const ids = new Set([""]);
    for (const w of words) {
      for (let k = 1; k <= w.length; k++) {
        const id = w.slice(0, k);
        if (!ids.has(id)) {
          ids.add(id);
          items.push({ id, label: w[k - 1], parent: w.slice(0, k - 1), terminal: false });
        }
      }
      items.find((x) => x.id === w)!.terminal = true;
    }
    const nodes = naryLayout(items);
    const kids = (id: string) => items.filter((x) => x.parent === id).map((x) => x.id);
    const calls: string[] = [];
    const tried: string[] = [];
    const frames: Frame[] = [];
    let match: string | null = null;
    const snap = (line: number, vars: Record<string, Scalar>, note: string, at: string) =>
      frames.push({
        line,
        vars,
        note,
        tree: { nodes, visited: [...tried], active: [at], found: match !== null ? [match] : [] },
        aux: [{ label: "call stack (newest last)", items: [...calls], front: "end" }],
      });

    const go = (node: string, i: number): boolean => {
      calls.push(`search("${node || "•"}", ${i})`);
      if (!tried.includes(node)) tried.push(node);
      snap(
        1,
        { word: query, i },
        `At node "${node || "root"}", matching from position ${i}.`,
        node,
      );
      if (i === query.length) {
        const end = items.find((x) => x.id === node)!.terminal;
        snap(2, { word: query, i }, "The whole query has been consumed.", node);
        if (end) match = node;
        snap(
          3,
          { word: query, i },
          end ? `"${node}" is a stored word. Match!` : `"${node}" is only a prefix, not a word.`,
          node,
        );
        calls.pop();
        return end;
      }
      snap(2, { word: query, i }, `${query.length - i} character(s) left.`, node);
      const ch = query[i];
      snap(4, { word: query, i, ch }, `Next query character: '${ch}'.`, node);
      if (ch === ".") {
        snap(5, { word: query, i, ch }, "A wildcard: try every child.", node);
        for (const child of kids(node)) {
          snap(6, { word: query, i, ch }, `Try branch '${child.at(-1)}'.`, node);
          if (go(child, i + 1)) {
            calls.pop();
            return true;
          }
          snap(
            7,
            { word: query, i, ch },
            `Branch '${child.at(-1)}' failed; try the next one.`,
            node,
          );
        }
        snap(6, { word: query, i, ch }, "No branch matched.", node);
        calls.pop();
        return false;
      }
      snap(5, { word: query, i, ch }, "A plain letter: only one edge can match.", node);
      if (!ids.has(node + ch)) {
        snap(8, { word: query, i, ch }, `No '${ch}' child here.`, node);
        snap(9, { word: query, i, ch }, "Dead end. Return False.", node);
        calls.pop();
        return false;
      }
      snap(8, { word: query, i, ch }, `'${ch}' exists.`, node);
      snap(10, { word: query, i, ch }, `Follow it to "${node + ch}".`, node);
      const r = go(node + ch, i + 1);
      calls.pop();
      return r;
    };
    const found = go("", 0);
    frames.push({
      ...frames[frames.length - 1],
      note: found
        ? `"${query}" matches the stored word "${match}".`
        : `Nothing in the dictionary matches "${query}".`,
    });
    return frames;
  },
});

// ── Chapter 17 · Number of Islands (flood fill) ─────────────────────────────────────

export const parseGrid = (text: string) =>
  text
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, 7)
    .map((row) => [...row.slice(0, 8)].map((ch) => (ch === "1" ? 1 : 0)));

export const islands = defineAlgorithm<{ rows: string }>({
  id: "islands",
  title: "Number of islands (flood fill)",
  blurb:
    "Scan the grid. Each unvisited land cell starts a new island, and a depth-first flood sinks every cell connected to it.",
  complexity: { time: "O(rows · cols)", space: "O(rows · cols) worst-case stack" },
  leetcode: "number-of-islands",
  source: `def num_islands(grid):
    count = 0
    for r in range(len(grid)):
        for c in range(len(grid[0])):
            if grid[r][c] == 1:
                count += 1
                sink(grid, r, c)
    return count

def sink(grid, r, c):
    if not in_bounds(grid, r, c) or grid[r][c] != 1:
        return
    grid[r][c] = 0
    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        sink(grid, r + dr, c + dc)`,
  fields: [
    {
      key: "rows",
      label: "Grid rows (1 = land)",
      kind: "text",
      maxLen: 70,
      allowed: /^[01\s,]*$/,
      hint: "rows of 0s and 1s separated by commas",
    },
  ],
  defaultInput: { rows: "11000, 11010, 00100, 00011, 10011" },
  trace({ rows }) {
    const grid = parseGrid(rows);
    const R = grid.length;
    const C = R ? Math.max(...grid.map((r) => r.length)) : 0;
    grid.forEach((row) => {
      while (row.length < C) row.push(0);
    });
    const label: (number | null)[][] = grid.map((row) => row.map(() => null));
    const frames: Frame[] = [];
    let count = 0;
    const calls: string[] = [];
    const cells = () =>
      grid.map((row, r) =>
        row.map((v, c) => (label[r][c] !== null ? `#${label[r][c]}` : v ? "■" : "")),
      );
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      active: Coord[] = [],
      bad: Coord[] = [],
    ) =>
      frames.push({
        line,
        vars,
        note,
        grid: {
          cells: cells(),
          rowLabels: range(R).map(String),
          colLabels: range(C).map(String),
          active,
          bad,
          marked: grid
            .flatMap((row, r) => row.map((_, c) => [r, c] as Coord))
            .filter(([r, c]) => label[r][c] !== null),
        },
        aux: [{ label: "sink call stack", items: [...calls], front: "end" }],
      });

    const sink = (r: number, c: number) => {
      calls.push(`sink(${r}, ${c})`);
      const inside = r >= 0 && r < R && c >= 0 && c < C;
      snap(
        10,
        { count, r, c },
        inside ? `Visit (${r}, ${c}).` : `(${r}, ${c}) is off the grid.`,
        inside ? [[r, c]] : [],
      );
      if (!inside || grid[r][c] !== 1) {
        snap(
          11,
          { count, r, c },
          !inside ? "Out of bounds." : label[r][c] !== null ? "Already sunk." : "Water.",
          inside ? [[r, c]] : [],
        );
        snap(12, { count, r, c }, "Return.", []);
        calls.pop();
        return;
      }
      snap(11, { count, r, c }, "Unvisited land.", [[r, c]]);
      grid[r][c] = 0;
      label[r][c] = count;
      snap(13, { count, r, c }, `Sink it into island #${count}.`, [[r, c]]);
      for (const [dr, dc] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        snap(
          14,
          { count, r, c },
          `Spread ${dr === 1 ? "down" : dr === -1 ? "up" : dc === 1 ? "right" : "left"}.`,
          [[r, c]],
        );
        snap(15, { count, r, c }, `Recurse into (${r + dr}, ${c + dc}).`, [[r, c]]);
        sink(r + dr, c + dc);
      }
      calls.pop();
    };

    snap(1, {}, `Count the islands in a ${R}×${C} grid (■ = land).`);
    snap(2, { count }, "No islands yet.");
    for (let r = 0; r < R; r++) {
      snap(3, { count, r }, `Scan row ${r}.`);
      for (let c = 0; c < C; c++) {
        snap(4, { count, r, c }, `Cell (${r}, ${c}).`, [[r, c]]);
        if (grid[r][c] === 1) {
          snap(5, { count, r, c }, "Fresh land: a new island starts here.", [[r, c]]);
          count += 1;
          snap(6, { count, r, c }, `count = ${count}.`, [[r, c]]);
          snap(7, { count, r, c }, "Sink the whole island so it's never counted twice.", [[r, c]]);
          sink(r, c);
        } else
          snap(
            5,
            { count, r, c },
            label[r][c] !== null ? `Part of island #${label[r][c]} already.` : "Water.",
            [[r, c]],
          );
      }
    }
    snap(8, { count }, `${count} island${count === 1 ? "" : "s"}.`);
    return frames;
  },
});

// ── Chapter 18 · Topological sort (Kahn) ────────────────────────────────────────────

export const defaultDag: GraphInput = {
  source: "A",
  nodes: [
    { id: "A", x: 10, y: 14 },
    { id: "B", x: 10, y: 56 },
    { id: "C", x: 38, y: 8 },
    { id: "D", x: 38, y: 40 },
    { id: "E", x: 64, y: 22 },
    { id: "F", x: 64, y: 62 },
    { id: "G", x: 90, y: 38 },
  ],
  edges: [
    { from: "A", to: "C", w: 1 },
    { from: "A", to: "D", w: 1 },
    { from: "B", to: "D", w: 1 },
    { from: "C", to: "E", w: 1 },
    { from: "D", to: "E", w: 1 },
    { from: "D", to: "F", w: 1 },
    { from: "E", to: "G", w: 1 },
    { from: "F", to: "G", w: 1 },
  ],
};

export const topoSort = defineAlgorithm<{ graph: GraphInput }>({
  id: "topo-sort",
  title: "Topological order (Kahn's algorithm)",
  blurb:
    "Repeatedly take a vertex with no unmet prerequisites. If some vertices are never freed, the graph has a cycle.",
  complexity: { time: "O(V + E)", space: "O(V)" },
  leetcode: "course-schedule-ii",
  source: `def topo_order(graph):
    indeg = {v: 0 for v in graph}
    for u in graph:
        for v in graph[u]:
            indeg[v] += 1
    queue = deque(v for v in graph if indeg[v] == 0)
    order = []
    while queue:
        u = queue.popleft()
        order.append(u)
        for v in graph[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)
    return order if len(order) == len(graph) else []`,
  fields: [],
  graph: { weighted: false, pickSource: false, directed: true },
  defaultInput: { graph: defaultDag },
  trace({ graph }) {
    const ids = graph.nodes.map((n) => n.id);
    const out: Record<string, string[]> = Object.fromEntries(ids.map((v) => [v, []]));
    for (const e of graph.edges) out[e.from].push(e.to);
    for (const v of ids) out[v].sort();
    const indeg: Record<string, number> = {};
    const used: [string, string][] = [];
    let queue: string[] = [];
    const order: string[] = [];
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
          labels: Object.fromEntries(
            ids
              .filter((v) => v in indeg)
              .map((v) => [v, order.includes(v) ? `#${order.indexOf(v) + 1}` : `in ${indeg[v]}`]),
          ),
          treeEdges: [...used],
          visited: [...order],
          ...extra,
        },
        aux: [
          { label: "queue (ready)", items: [...queue], front: "start" },
          { label: "order", items: [...order] },
        ],
      });

    snap(1, {}, "Order the tasks so every arrow points forward.");
    for (const v of ids) indeg[v] = 0;
    snap(2, {}, "in-degree = number of unmet prerequisites.");
    for (const u of ids) {
      snap(3, { u }, `Count ${u}'s outgoing arrows.`, { current: u });
      for (const v of out[u]) {
        snap(4, { u, v }, `${u} → ${v}.`, { current: u, activeEdge: [u, v] });
        indeg[v] += 1;
        snap(5, { u, v }, `${v} now waits on ${indeg[v]}.`, { current: u, activeEdge: [u, v] });
      }
    }
    queue = ids.filter((v) => indeg[v] === 0);
    snap(6, {}, `Ready immediately: ${queue.join(", ") || "nothing"}.`);
    snap(7, {}, "The output order starts empty.");
    while (queue.length) {
      snap(8, {}, `${queue.length} task(s) ready.`);
      const u = queue.shift()!;
      snap(9, { u }, `Take ${u}.`, { current: u });
      order.push(u);
      snap(10, { u }, `${u} is #${order.length} in the order.`, { current: u });
      for (const v of out[u]) {
        snap(11, { u, v }, `${u} unlocks part of ${v}.`, { current: u, activeEdge: [u, v] });
        indeg[v] -= 1;
        used.push([u, v]);
        snap(12, { u, v }, `${v} waits on ${indeg[v]} more.`, { current: u, activeEdge: [u, v] });
        if (indeg[v] === 0) {
          snap(13, { u, v }, `${v} has no prerequisites left.`, { current: u, activeEdge: [u, v] });
          queue.push(v);
          snap(14, { u, v }, `Queue ${v}.`, { current: u });
        } else snap(13, { u, v }, `${v} isn't ready yet.`, { current: u });
      }
    }
    snap(
      15,
      {},
      order.length === ids.length
        ? `Valid order: ${order.join(" → ")}.`
        : "Some tasks were never freed: there's a cycle, so return [].",
    );
    return frames;
  },
});

// ── Chapter 19 · Redundant Connection (Union-Find on edges) ─────────────────────────

const ringGraph: GraphInput = {
  source: "1",
  nodes: [
    { id: "1", x: 20, y: 14 },
    { id: "2", x: 50, y: 8 },
    { id: "3", x: 80, y: 18 },
    { id: "4", x: 64, y: 56 },
    { id: "5", x: 30, y: 60 },
    { id: "6", x: 8, y: 40 },
  ],
  edges: [
    { from: "1", to: "2", w: 1 },
    { from: "2", to: "3", w: 1 },
    { from: "1", to: "6", w: 1 },
    { from: "3", to: "4", w: 1 },
    { from: "6", to: "5", w: 1 },
    { from: "2", to: "4", w: 1 },
  ],
};

export const redundant = defineAlgorithm<{ graph: GraphInput }>({
  id: "redundant",
  title: "Redundant connection",
  blurb:
    "Add edges one by one. The first edge whose endpoints already share a root closes a cycle and can be removed.",
  complexity: { time: "≈ O(E)", space: "O(V)" },
  leetcode: "redundant-connection",
  source: `def redundant_connection(edges):
    parent = {v: v for e in edges for v in e}
    for u, v in edges:
        ru, rv = find(parent, u), find(parent, v)
        if ru == rv:
            return (u, v)
        parent[rv] = ru
    return None`,
  fields: [],
  graph: { weighted: false, pickSource: false },
  defaultInput: { graph: ringGraph },
  trace({ graph }) {
    const parent: Record<string, string> = Object.fromEntries(graph.nodes.map((n) => [n.id, n.id]));
    const find = (x: string) => {
      while (parent[x] !== x) x = parent[x];
      return x;
    };
    const kept: [string, string][] = [];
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
          labels: Object.fromEntries(graph.nodes.map((n) => [n.id, `root ${find(n.id)}`])),
          treeEdges: [...kept],
          visited: [],
          ...extra,
        },
        aux: [
          {
            label: "edges still to add",
            items: graph.edges.slice(rest).map((e) => `${e.from}–${e.to}`),
            front: "start",
          },
        ],
      });
    snap(1, {}, "A tree plus one extra edge: find the edge that makes it a cycle.", 0);
    snap(2, {}, "Every vertex starts as its own root.", 0);
    for (let k = 0; k < graph.edges.length; k++) {
      const { from: u, to: v } = graph.edges[k];
      snap(3, { u, v }, `Add edge ${u}–${v}.`, k + 1, { activeEdge: [u, v] });
      const ru = find(u);
      const rv = find(v);
      snap(4, { u, v, ru, rv }, `${u} has root ${ru}; ${v} has root ${rv}.`, k + 1, {
        activeEdge: [u, v],
      });
      if (ru === rv) {
        snap(5, { u, v, ru, rv }, `Same root: ${u} and ${v} are already connected.`, k + 1, {
          activeEdge: [u, v],
          rejected: [[u, v]],
        });
        snap(6, { u, v, ru, rv }, `${u}–${v} closes a cycle. Return it.`, k + 1, {
          rejected: [[u, v]],
        });
        return frames;
      }
      snap(5, { u, v, ru, rv }, "Different roots: no cycle yet.", k + 1, { activeEdge: [u, v] });
      parent[rv] = ru;
      kept.push([u, v]);
      snap(7, { u, v, ru, rv }, `Union: ${rv} now points to ${ru}.`, k + 1);
    }
    snap(8, {}, "No edge closed a cycle.", graph.edges.length);
    return frames;
  },
});

// ── Chapter 20 · Prim's algorithm ───────────────────────────────────────────────────

export const prim = defineAlgorithm<{ graph: GraphInput }>({
  id: "prim",
  title: "Prim's minimum spanning tree",
  blurb:
    "Grow one tree from a start vertex, always adding the cheapest edge that reaches a new vertex.",
  complexity: { time: "O(E log V)", space: "O(E)" },
  leetcode: "min-cost-to-connect-all-points",
  source: `def prim(graph, start):
    seen = {start}
    heap = [(w, start, v) for v, w in graph[start]]
    heapify(heap)
    total = 0
    while heap and len(seen) < len(graph):
        w, u, v = heappop(heap)
        if v in seen:
            continue
        seen.add(v)
        total += w
        for x, wx in graph[v]:
            if x not in seen:
                heappush(heap, (wx, v, x))
    return total`,
  fields: [],
  graph: { weighted: true, pickSource: true },
  defaultInput: { graph: defaultGraph },
  randomize: ({ graph }) => ({ graph: randomizeWeights(graph) }),
  trace({ graph }) {
    const adj = adjacency(graph);
    const start = graph.source;
    const seen: string[] = [start];
    const tree: [string, string][] = [];
    let heap: [number, string, string][] = [];
    let total = 0;
    const order = (a: [number, string, string], b: [number, string, string]) =>
      a[0] - b[0] || a[1].localeCompare(b[1]) || a[2].localeCompare(b[2]);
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
        graph: { labels: {}, treeEdges: [...tree], visited: [...seen], ...extra },
        aux: [
          {
            label: "heap (cheapest first)",
            items: [...heap].sort(order).map(([w, u, v]) => `${u}${v} ${w}`),
            front: "start",
          },
          { label: "total", items: [String(total)] },
        ],
      });

    snap(1, { start }, `Grow a spanning tree from ${start}.`, { current: start });
    snap(2, { start }, `${start} is in the tree.`, { current: start });
    heap = adj[start].map(([v, w]) => [w, start, v]);
    snap(3, { start }, `Every edge leaving ${start} is a candidate.`, { current: start });
    snap(4, { start }, "Arrange the candidates as a min-heap.", { current: start });
    snap(5, { start, total }, "Total weight so far: 0.");
    while (heap.length && seen.length < graph.nodes.length) {
      snap(
        6,
        { start, total },
        `${graph.nodes.length - seen.length} vertices still outside the tree.`,
      );
      heap.sort(order);
      const [w, u, v] = heap.shift()!;
      snap(7, { start, total, w, u, v }, `Cheapest candidate: ${u}–${v} (${w}).`, {
        activeEdge: [u, v],
      });
      if (seen.includes(v)) {
        snap(8, { start, total, w, u, v }, `${v} is already in the tree.`, { activeEdge: [u, v] });
        snap(9, { start, total, w, u, v }, "Skip this stale edge.");
        continue;
      }
      snap(8, { start, total, w, u, v }, `${v} is new.`, { activeEdge: [u, v] });
      seen.push(v);
      tree.push([u, v]);
      snap(10, { start, total, w, u, v }, `Bring ${v} into the tree.`, { current: v });
      total += w;
      snap(11, { start, total, w, u, v }, `total = ${total}.`, { current: v });
      for (const [x, wx] of adj[v]) {
        snap(12, { start, total, w, u, v }, `Edge ${v}–${x} (${wx}).`, {
          current: v,
          activeEdge: [v, x],
        });
        if (!seen.includes(x)) {
          snap(13, { start, total, w, u, v }, `${x} is outside the tree.`, {
            current: v,
            activeEdge: [v, x],
          });
          heap.push([wx, v, x]);
          snap(14, { start, total, w, u, v }, `Add ${v}–${x} as a candidate.`, { current: v });
        } else snap(13, { start, total, w, u, v }, `${x} is already in.`, { current: v });
      }
    }
    snap(
      15,
      { start, total },
      `Minimum spanning tree weight: ${total}, the same as Kruskal from any start.`,
    );
    return frames;
  },
});

// ── Chapter 21 · Subsets (include / exclude) ────────────────────────────────────────

export const subsets = defineAlgorithm<{ values: number[] }>({
  id: "subsets",
  title: "All subsets by backtracking",
  blurb:
    "For each element decide: take it or skip it. Every root-to-leaf path in that decision tree is one subset.",
  complexity: { time: "O(2ⁿ · n)", space: "O(n)" },
  leetcode: "subsets",
  source: `def subsets(nums):
    out, path = [], []
    def build(i):
        if i == len(nums):
            out.append(path[:])
            return
        path.append(nums[i])
        build(i + 1)
        path.pop()
        build(i + 1)
    build(0)
    return out`,
  fields: [
    { key: "values", label: "Values (up to 4)", kind: "numbers", maxLen: 4, min: -99, max: 99 },
  ],
  defaultInput: { values: [1, 2, 3] },
  trace({ values: nums }) {
    const out: string[] = [];
    const path: number[] = [];
    const taken: number[] = [];
    const calls: string[] = [];
    const frames: Frame[] = [];
    const snap = (line: number, vars: Record<string, Scalar>, note: string, i: number | null) =>
      frames.push({
        line,
        vars,
        note,
        array: {
          values: [...nums],
          pointers: i !== null && i < nums.length ? { i } : {},
          found: [...taken],
          dim: i === null ? [] : range(nums.length).filter((k) => k < i && !taken.includes(k)),
        },
        aux: [
          { label: "path", items: path.map(String) },
          { label: "call stack (newest last)", items: [...calls], front: "end" },
          { label: `out (${out.length} of ${2 ** nums.length})`, items: out },
        ],
      });

    snap(1, {}, `List all ${2 ** nums.length} subsets of [${nums.join(", ")}].`, null);
    snap(2, {}, "out collects answers; path is the subset being built.", null);
    snap(3, {}, "build(i) decides element i.", null);
    const build = (i: number) => {
      calls.push(`build(${i})`);
      snap(
        4,
        { i },
        i === nums.length ? "Every element has been decided." : `Decide element ${i} (${nums[i]}).`,
        i,
      );
      if (i === nums.length) {
        out.push(`[${path.join(",")}]`);
        snap(5, { i }, `Record [${path.join(", ")}].`, i);
        snap(6, { i }, "Return to try the other choice above.", i);
        calls.pop();
        return;
      }
      path.push(nums[i]);
      taken.push(i);
      snap(7, { i }, `Choice 1: take ${nums[i]}.`, i);
      snap(8, { i }, "Recurse with it included.", i);
      build(i + 1);
      path.pop();
      taken.pop();
      snap(9, { i }, `Undo: remove ${nums[i]} from the path.`, i);
      snap(10, { i }, `Choice 2: skip ${nums[i]}.`, i);
      build(i + 1);
      calls.pop();
    };
    snap(11, {}, "Start with element 0.", 0);
    build(0);
    snap(12, {}, `Done: ${out.length} subsets.`, null);
    return frames;
  },
});

// ── Chapter 22 · Single Number (XOR) ────────────────────────────────────────────────

const bin8 = (x: number) => (x >>> 0).toString(2).padStart(8, "0").slice(-8);

export const singleNumber = defineAlgorithm<{ values: number[] }>({
  id: "single-number",
  title: "Single number with XOR",
  blurb:
    "x ^ x = 0 and x ^ 0 = x. XOR-ing everything cancels every pair, leaving the one value that appears once.",
  complexity: { time: "O(n)", space: "O(1)" },
  leetcode: "single-number",
  source: `def single_number(nums):
    acc = 0
    for x in nums:
        acc ^= x
    return acc`,
  fields: [
    {
      key: "values",
      label: "Values (pairs plus one single)",
      kind: "numbers",
      maxLen: 11,
      min: 0,
      max: 255,
    },
  ],
  defaultInput: { values: [4, 9, 1, 9, 6, 4, 1] },
  trace({ values }) {
    let acc = 0;
    const frames: Frame[] = [];
    const snap = (line: number, vars: Record<string, Scalar>, note: string, i: number | null) =>
      frames.push({
        line,
        vars,
        note,
        array: {
          values: [...values],
          pointers: i === null ? {} : { x: i },
          settled: i === null ? [] : range(i),
        },
        aux: [
          { label: "acc in binary", items: [bin8(acc)] },
          ...(i !== null ? [{ label: "x in binary", items: [bin8(values[i])] }] : []),
        ],
      });
    snap(1, {}, "Every value appears twice except one. Which one?", null);
    snap(2, { acc }, "Start from 0, the identity for XOR.", null);
    values.forEach((x, i) => {
      snap(3, { acc, x }, `Next value ${x}.`, i);
      const before = acc;
      acc ^= x;
      snap(
        4,
        { acc, x },
        `${before} ^ ${x} = ${acc}. Matching bits cancel, differing bits stay.`,
        i,
      );
    });
    snap(5, { acc }, `The pairs cancelled out. The single value is ${acc}.`, null);
    return frames;
  },
});
