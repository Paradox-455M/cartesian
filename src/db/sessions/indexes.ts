import type { Cell, TreeNodeView } from "../../engine/types";
import { pySession } from "./python";
import { compare, table, view } from "./sql";

const CITIES: Record<string, string> = { P: "Pune", D: "Delhi", M: "Mumbai", C: "Chennai" };

export const lookup = pySession<{ cities: string; wanted: string }>({
  id: "db-index-lookup",
  title: "Finding rows through an index",
  blurb: "An index is a sorted copy of one column with a pointer back to each row.",
  complexity: { time: "O(log n + k)", space: "O(n)" },
  source: `def lookup(index, city):
    lo, hi = 0, len(index)
    while lo < hi:
        mid = (lo + hi) // 2
        if index[mid][0] < city:
            lo = mid + 1
        else:
            hi = mid
    found = []
    while lo < len(index) and index[lo][0] == city:
        found.append([index[lo][1], city])
        lo += 1
    return found`,
  fields: [
    {
      key: "cities",
      label: "City of each row",
      kind: "text",
      maxLen: 10,
      allowed: /^[PDMC]*$/,
      hint: "P = Pune, D = Delhi, M = Mumbai, C = Chennai",
    },
    {
      key: "wanted",
      label: "Search for",
      kind: "choice",
      options: Object.values(CITIES).map((c) => ({ value: c, label: c })),
    },
  ],
  defaultInput: { cities: "PDMPCDPM", wanted: "Mumbai" },
  call: ({ cities, wanted }) => {
    const index = [...cities].map((c, i) => [CITIES[c], i + 1]).sort((a, b) => compare(a[0], b[0]));
    return `lookup(${JSON.stringify(index)}, ${JSON.stringify(wanted)})`;
  },
  run({ cities, wanted }, step) {
    // A stable sort keeps equal cities in row order.
    const index = [...cities]
      .map((c, i): [string, number] => [CITIES[c], i + 1])
      .sort((a, b) => compare(a[0], b[0]));
    const users = table(
      "rows",
      ["row", "city"],
      [...cities].map((c, i) => [i + 1, CITIES[c]]),
    );
    const show = (active: number[], found: number[] = []) => ({
      tables: [
        view(table("index (sorted)", ["city", "row"], index), { active }),
        view(users, { active: found }),
      ],
    });
    let lo = 0;
    let hi = index.length;
    step("lo, hi = 0", "The whole index may hold the city.", show([]), { lo, hi });
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      step("mid = ", `Look at position ${mid}: ${index[mid][0]}.`, show([mid]), { lo, hi, mid });
      if (index[mid][0] < wanted) {
        lo = mid + 1;
        step(
          "lo = mid + 1",
          `${index[mid][0]} sorts before ${wanted}: discard the lower half.`,
          show([mid]),
          { lo, hi },
        );
      } else {
        hi = mid;
        step(
          "hi = mid",
          `${index[mid][0]} is not before ${wanted}: the first match is here or earlier.`,
          show([mid]),
          { lo, hi },
        );
      }
    }
    const found: Cell[][] = [];
    step(
      "found = []",
      `Position ${lo} is where ${wanted} would start.`,
      show(lo < index.length ? [lo] : []),
      { lo },
    );
    while (lo < index.length && index[lo][0] === wanted) {
      found.push([index[lo][1], wanted]);
      step(
        "found.append",
        `Matches sit side by side. Follow the pointer to row ${index[lo][1]}.`,
        show([lo], [index[lo][1] - 1]),
        { lo },
      );
      lo++;
    }
    step("return", `${found.length} row(s), without reading the others.`, {
      tables: [view(table("Result", ["row", "city"], found))],
    });
  },
});

interface Node {
  id: number;
  keys: number[];
  children: Node[];
}

const MAX = 3;

/** Leaves are spread evenly; a parent sits over the middle of its children. */
function layout(root: Node) {
  const leaves = (n: Node): number =>
    n.children.length ? n.children.reduce((s, c) => s + leaves(c), 0) : 1;
  const total = leaves(root);
  const nodes: TreeNodeView[] = [];
  let next = 0;
  const place = (n: Node, depth: number, parent: string | null): number => {
    const id = String(n.id);
    const view: TreeNodeView = { id, label: n.keys.join(" "), x: 0, y: depth, parent };
    nodes.push(view);
    if (!n.children.length) view.x = ((next++ + 0.5) / total) * 100;
    else {
      const xs = n.children.map((c) => place(c, depth + 1, id));
      view.x = (xs[0] + xs[xs.length - 1]) / 2;
    }
    return view.x;
  };
  place(root, 0, null);
  return nodes;
}

export const btree = pySession<{ keys: number[] }>({
  id: "db-btree",
  title: "Growing a B-tree",
  blurb: "Nodes hold several keys. A full node splits and pushes its middle key up.",
  complexity: { time: "O(log n) per insert", space: "O(n)" },
  source: `def add(node, key):
    if node.children:
        i = bisect_left(node.keys, key)
        split = add(node.children[i], key)
        if split:
            middle, right = split
            node.keys.insert(i, middle)
            node.children.insert(i + 1, right)
    else:
        insort(node.keys, key)
    if len(node.keys) <= 3:
        return None
    half = len(node.keys) // 2
    middle = node.keys[half]
    right = Node(node.keys[half + 1:], node.children[half + 1:])
    node.keys, node.children = node.keys[:half], node.children[:half + 1]
    return middle, right

def build(keys):
    root = Node()
    for key in keys:
        split = add(root, key)
        if split:
            root = Node([split[0]], [root, split[1]])
    return levels(root)`,
  fields: [{ key: "keys", label: "Keys to insert", kind: "numbers", maxLen: 12, min: 1, max: 99 }],
  defaultInput: { keys: [10, 20, 30, 40, 50, 25, 5, 27, 60, 70] },
  call: ({ keys }) => `build(${JSON.stringify(keys)})`,
  run({ keys }, step) {
    let id = 0;
    const make = (k: number[] = [], c: Node[] = []): Node => ({ id: id++, keys: k, children: c });
    let root = make();
    const show = (active?: Node) => ({
      tree: {
        boxes: true,
        nodes: root.keys.length ? layout(root) : [],
        active: active ? [String(active.id)] : [],
      },
    });
    const bisect = (list: number[], key: number) => list.filter((k) => k < key).length;
    const add = (node: Node, key: number): [number, Node] | null => {
      if (node.children.length) {
        const i = bisect(node.keys, key);
        step(
          "i = bisect_left",
          `${key} belongs under child ${i + 1} of [${node.keys.join(" ")}].`,
          show(node),
          { key },
        );
        const split = add(node.children[i], key);
        if (split) {
          node.keys.splice(i, 0, split[0]);
          node.children.splice(i + 1, 0, split[1]);
          step(
            "node.children.insert",
            `${split[0]} moves up, with a new child to its right.`,
            show(node),
            { key },
          );
        }
      } else {
        node.keys.splice(node.keys.filter((k) => k <= key).length, 0, key);
        step("insort", `${key} is placed in order in a leaf.`, show(node), { key });
      }
      if (node.keys.length <= MAX) return null;
      const half = Math.floor(node.keys.length / 2);
      const middle = node.keys[half];
      step(
        "middle = node.keys[half]",
        `[${node.keys.join(" ")}] holds too many. ${middle} will go up.`,
        show(node),
        { key },
      );
      const right = make(node.keys.slice(half + 1), node.children.slice(half + 1));
      node.keys = node.keys.slice(0, half);
      node.children = node.children.slice(0, half + 1);
      return [middle, right];
    };
    step("root = Node()", "An empty tree is one empty leaf.", show());
    for (const key of keys) {
      step("for key", `Insert ${key}.`, show(), { key });
      const split = add(root, key);
      if (split) {
        root = make([split[0]], [root, split[1]]);
        step(
          "root = Node([split[0]]",
          "The root split, so the tree grows one level, at the top.",
          show(root),
          { key },
        );
      }
    }
    const rows: Cell[][] = [];
    for (let level = [root], depth = 0; level.length; depth++) {
      for (const n of level) rows.push([depth, n.keys.join(" ")]);
      level = level.flatMap((n) => n.children);
    }
    step("return levels", "Every leaf is at the same depth, so every search costs the same.", {
      ...show(),
      tables: [view(table("Result", ["level", "keys"], rows))],
    });
  },
});
