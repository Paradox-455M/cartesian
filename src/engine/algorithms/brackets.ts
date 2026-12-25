import { defineAlgorithm, type Frame, type Scalar } from "../types";

const source = `def is_balanced(text):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in text:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack`;

const CLOSE: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
const SAMPLES = ["{[()()]}", "([)]", "(a[b]{c})", "((x)", "f(g[h]){}", "}{"];

export const brackets = defineAlgorithm<{ text: string }>({
  id: "brackets",
  title: "Balanced brackets with a stack",
  blurb: "Push every opener; each closer must match whatever is on top of the stack.",
  complexity: { time: "O(n)", space: "O(n)" },
  source,
  leetcode: "valid-parentheses",
  fields: [
    {
      key: "text",
      label: "Text",
      kind: "text",
      maxLen: 16,
      allowed: /^[()[\]{}a-z]*$/,
      hint: "brackets and lowercase letters",
    },
  ],
  defaultInput: { text: "{[(a)b]}(c]" },
  randomize: () => ({ text: SAMPLES[Math.floor(Math.random() * SAMPLES.length)] }),
  trace({ text }) {
    const chars = [...text];
    const stack: string[] = [];
    const frames: Frame[] = [];
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      i: number | null,
      mark: "active" | "found" | "bad" = "active",
    ) =>
      frames.push({
        line,
        vars,
        note,
        array: {
          values: [...chars],
          pointers: i === null ? {} : { ch: i },
          active: i !== null && mark === "active" ? [i] : [],
          found: i !== null && mark === "found" ? [i] : [],
          dim: i === null ? [] : chars.map((_, k) => k).filter((k) => k < i),
        },
        stacks: { stacks: [{ label: "stack", items: [...stack] }] },
      });

    snap(1, {}, `Check whether the brackets in "${text}" are properly nested.`, null);
    snap(2, {}, "Map each closer to the opener it needs.", null);
    snap(3, {}, "The stack starts empty.", null);
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      snap(4, { ch }, `Read '${ch}'.`, i);
      if ("([{".includes(ch)) {
        snap(5, { ch }, `'${ch}' opens a group.`, i);
        stack.push(ch);
        snap(
          6,
          { ch },
          `Push it; ${stack.length} group${stack.length > 1 ? "s" : ""} now open.`,
          i,
          "found",
        );
        continue;
      }
      snap(5, { ch }, `'${ch}' is not an opener.`, i);
      if (!(ch in CLOSE)) {
        snap(7, { ch }, `'${ch}' is not a bracket at all; ignore it.`, i);
        continue;
      }
      snap(7, { ch }, `'${ch}' closes a group, so it must match the top of the stack.`, i);
      if (!stack.length) {
        snap(8, { ch }, "The stack is empty: nothing to close.", i, "bad");
        snap(9, { ch }, "Unbalanced. Return False.", i, "bad");
        return frames;
      }
      const top = stack.pop()!;
      if (top !== CLOSE[ch]) {
        snap(8, { ch }, `Popped '${top}', but '${ch}' needs '${CLOSE[ch]}'.`, i, "bad");
        snap(9, { ch }, "Mismatched pair. Return False.", i, "bad");
        return frames;
      }
      snap(8, { ch }, `Popped '${top}', which matches '${ch}'.`, i, "found");
    }
    snap(
      10,
      {},
      stack.length
        ? `Reached the end with ${stack.length} group(s) still open. Return False.`
        : "Every opener was closed. Return True.",
      null,
    );
    return frames;
  },
});
