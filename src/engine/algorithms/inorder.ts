import { binaryLayout } from "../helpers";
import { defineAlgorithm, type Frame, type Scalar } from "../types";

const source = `def inorder(node, out):
    if node is None:
        return
    inorder(node.left, out)
    out.append(node.val)
    inorder(node.right, out)`;

/** Drop values whose parent slot is empty; they are unreachable in a heap-indexed tree. */
export function reachable(slots: (number | null)[]) {
  return slots.map((v, i) => {
    for (let k = i; k > 0; k = Math.floor((k - 1) / 2))
      if (slots[Math.floor((k - 1) / 2)] == null) return null;
    return v ?? null;
  });
}

export const inorder = defineAlgorithm<{ slots: (number | null)[] }>({
  id: "inorder",
  title: "In-order tree traversal",
  blurb:
    "Visit the left subtree, then the node, then the right subtree. On a search tree this reads keys in sorted order.",
  complexity: { time: "O(n)", space: "O(height) call stack" },
  source,
  leetcode: "binary-tree-inorder-traversal",
  fields: [
    {
      key: "slots",
      label: "Tree, level by level (_ = empty)",
      kind: "numbers",
      gaps: true,
      maxLen: 15,
      min: -99,
      max: 99,
    },
  ],
  defaultInput: { slots: [8, 3, 10, 1, 6, null, 14, null, null, 4, 7, null, null, 13] },
  trace({ slots: raw }) {
    const slots = reachable(raw);
    const nodes = binaryLayout(slots);
    const out: number[] = [];
    const visited: string[] = [];
    const calls: string[] = [];
    const frames: Frame[] = [];
    const snap = (line: number, i: number | null, note: string) =>
      frames.push({
        line,
        note,
        vars: { node: i === null || slots[i] == null ? null : (slots[i] as number) } as Record<
          string,
          Scalar
        >,
        tree: {
          nodes,
          visited: [...visited],
          active: i !== null && slots[i] != null ? [String(i)] : [],
        },
        aux: [
          { label: "call stack (newest last)", items: [...calls], front: "end" },
          { label: "out", items: out.map(String) },
        ],
      });

    const visit = (i: number, from: number | null, side: string) => {
      const v = i < slots.length ? slots[i] : null;
      calls.push(v == null ? "inorder(None)" : `inorder(${v})`);
      if (v == null) {
        snap(
          1,
          from,
          from === null
            ? "The tree is empty."
            : `Call on the ${side} child of ${slots[from]}: there is none.`,
        );
        snap(2, from, "node is None.");
        snap(3, from, "Base case: return immediately.");
        calls.pop();
        return;
      }
      snap(1, i, `Enter node ${v}.`);
      snap(2, i, `${v} is a real node.`);
      snap(4, i, `Before ${v} itself, finish everything to its left.`);
      visit(2 * i + 1, i, "left");
      out.push(v);
      visited.push(String(i));
      snap(5, i, `Left side of ${v} is done. Record ${v}.`);
      snap(6, i, `Now everything to the right of ${v}.`);
      visit(2 * i + 2, i, "right");
      calls.pop();
      snap(6, i, `Subtree rooted at ${v} is finished.`);
    };
    visit(0, null, "");
    frames.push({
      ...frames[frames.length - 1],
      note: `Traversal order: ${out.join(", ") || "(empty)"}.`,
    });
    return frames;
  },
});
