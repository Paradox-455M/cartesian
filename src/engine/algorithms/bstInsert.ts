import { binaryLayout, randInt } from "../helpers";
import { defineAlgorithm, type Frame, type Scalar } from "../types";

const source = `def insert(root, key):
    if root is None:
        return Node(key)
    node = root
    while True:
        if key < node.val:
            if node.left is None:
                node.left = Node(key)
                return root
            node = node.left
        else:
            if node.right is None:
                node.right = Node(key)
                return root
            node = node.right`;

/** Slots 0..62 hold a tree of depth ≤ 5 in heap order. */
export const BST_SLOTS = 63;

export const bstInsert = defineAlgorithm<{ keys: number[] }>({
  id: "bst-insert",
  title: "Insert into a binary search tree",
  blurb:
    "Each key walks down from the root, turning left when smaller and right otherwise, until it finds an empty spot.",
  complexity: { time: "O(height) per insert", space: "O(1)" },
  source,
  leetcode: "insert-into-a-binary-search-tree",
  fields: [
    {
      key: "keys",
      label: "Keys, in insertion order",
      kind: "numbers",
      maxLen: 12,
      min: -99,
      max: 99,
    },
  ],
  defaultInput: { keys: [50, 30, 70, 20, 40, 60, 80, 35, 65, 45] },
  randomize: () => ({ keys: Array.from({ length: randInt(6, 10) }, () => randInt(1, 99)) }),
  trace({ keys }) {
    const slots: (number | null)[] = Array(BST_SLOTS).fill(null);
    const frames: Frame[] = [];
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      rest: number[],
      active: number[] = [],
      found: number[] = [],
      path: number[] = [],
    ) =>
      frames.push({
        line,
        vars,
        note,
        tree: {
          nodes: binaryLayout(slots),
          active: active.map(String),
          found: found.map(String),
          visited: path.map(String),
        },
        aux: [{ label: "keys still to insert", items: rest.map(String), front: "start" }],
      });

    snap(1, {}, `Insert ${keys.length} keys one at a time into an empty tree.`, keys);
    keys.forEach((key, k) => {
      const rest = keys.slice(k + 1);
      const root = slots[0];
      snap(1, { key, root }, `insert(root, ${key}).`, rest);
      if (root === null) {
        snap(2, { key, root }, "The tree is empty.", rest);
        slots[0] = key;
        snap(3, { key, root: key }, `${key} becomes the root.`, rest, [], [0]);
        return;
      }
      snap(2, { key, root }, "The tree is not empty.", rest);
      let i = 0;
      const path: number[] = [];
      snap(4, { key, root, node: slots[i] }, `Start the walk at the root, ${slots[i]}.`, rest, [i]);
      for (;;) {
        path.push(i);
        const node = slots[i]!;
        const vars = { key, root, node };
        snap(5, vars, `At ${node}.`, rest, [i], [], path);
        const goLeft = key < node;
        const child = goLeft ? 2 * i + 1 : 2 * i + 2;
        const side = goLeft ? "left" : "right";
        if (goLeft)
          snap(6, vars, `${key} < ${node}, so it belongs on the left.`, rest, [i], [], path);
        else {
          snap(6, vars, `${key} ≥ ${node}, so it belongs on the right.`, rest, [i], [], path);
          snap(11, vars, "Take the else branch.", rest, [i], [], path);
        }
        if (child >= BST_SLOTS) {
          snap(
            goLeft ? 7 : 12,
            vars,
            `This would make the tree deeper than 6 levels, too deep to draw. Skip ${key}.`,
            rest,
            [i],
            [],
            path,
          );
          return;
        }
        if (slots[child] === null) {
          snap(goLeft ? 7 : 12, vars, `${node} has no ${side} child.`, rest, [i], [], path);
          slots[child] = key;
          snap(
            goLeft ? 8 : 13,
            vars,
            `Hang ${key} as the ${side} child of ${node}.`,
            rest,
            [],
            [child],
            path,
          );
          snap(
            goLeft ? 9 : 14,
            vars,
            `Return the unchanged root. ${key} took ${path.length} comparison${path.length > 1 ? "s" : ""}.`,
            rest,
            [],
            [child],
            path,
          );
          return;
        }
        snap(
          goLeft ? 7 : 12,
          vars,
          `${node} already has a ${side} child, ${slots[child]}.`,
          rest,
          [i],
          [],
          path,
        );
        i = child;
        snap(
          goLeft ? 10 : 15,
          { key, root, node: slots[i] },
          `Step ${side} to ${slots[i]}.`,
          rest,
          [i],
          [],
          path,
        );
      }
    });
    frames.push({
      ...frames[frames.length - 1],
      note: "All keys inserted. Reading the tree left to right gives them in sorted order.",
    });
    return frames;
  },
});
