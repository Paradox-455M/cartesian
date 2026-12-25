import { randInt, show } from "../helpers";
import { defineAlgorithm, type Frame, type Scalar } from "../types";

const source = `def reverse(head):
    prev = None
    curr = head
    while curr is not None:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    return prev`;

export const reverseList = defineAlgorithm<{ values: number[] }>({
  id: "reverse-list",
  title: "Reverse a linked list",
  blurb: "Walk the list once, flipping each node's next pointer to aim at the node behind it.",
  complexity: { time: "O(n)", space: "O(1)" },
  source,
  leetcode: "reverse-linked-list",
  fields: [{ key: "values", label: "Node values", kind: "numbers", maxLen: 8, min: -99, max: 99 }],
  defaultInput: { values: [4, 8, 15, 16, 23, 42] },
  randomize: () => ({ values: Array.from({ length: randInt(3, 7) }, () => randInt(1, 60)) }),
  trace({ values }) {
    const n = values.length;
    const next: (number | null)[] = values.map((_, i) => (i + 1 < n ? i + 1 : null));
    const frames: Frame[] = [];
    const head = n ? 0 : null;
    let prev: number | null = null;
    let curr: number | null = null;
    let nxt: number | null = null;
    const val = (i: number | null) => (i === null ? null : values[i]);
    const snap = (line: number, note: string, vis: Record<string, number | null>) =>
      frames.push({
        line,
        note,
        vars: Object.fromEntries(Object.entries(vis).map(([k, v]) => [k, val(v)])) as Record<
          string,
          Scalar
        >,
        list: { values: [...values], next: [...next], pointers: vis },
      });

    snap(
      1,
      `Reverse a list of ${n} node${n === 1 ? "" : "s"}. Variables show the value of the node they point at.`,
      { head },
    );
    snap(2, "prev trails behind; it starts at None because the new tail points nowhere.", {
      head,
      prev,
    });
    curr = head;
    snap(3, "curr starts at the head.", { prev, curr });
    while (curr !== null) {
      snap(4, `curr is node ${show(val(curr))}, so keep going.`, { prev, curr });
      nxt = next[curr];
      snap(5, `Remember the rest of the list: nxt = ${show(val(nxt))}.`, { prev, curr, nxt });
      next[curr] = prev;
      snap(6, `Flip: node ${val(curr)} now points back to ${show(val(prev))}.`, {
        prev,
        curr,
        nxt,
      });
      prev = curr;
      snap(7, `prev steps forward to ${val(prev)}.`, { prev, curr, nxt });
      curr = nxt;
      snap(8, `curr steps forward to ${show(val(curr))}.`, { prev, curr, nxt });
    }
    snap(4, "curr is None: every pointer has been flipped.", { prev, curr });
    snap(9, `Return prev (${show(val(prev))}), the new head.`, { head: prev });
    return frames;
  },
});
