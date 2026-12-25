import { naryLayout } from "../helpers";
import { defineAlgorithm, type Frame, type Scalar } from "../types";

const source = `def insert(root, word):
    node = root
    for ch in word:
        if ch not in node.children:
            node.children[ch] = TrieNode()
        node = node.children[ch]
    node.is_word = True`;

export const parseWords = (text: string) =>
  text
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, 6);

export const trie = defineAlgorithm<{ words: string }>({
  id: "trie",
  title: "Building a trie",
  blurb:
    "Words that share a prefix share a path. Each insert reuses existing nodes and only grows new ones where it diverges.",
  complexity: { time: "O(length) per word", space: "O(total characters)" },
  source,
  leetcode: "implement-trie-prefix-tree",
  fields: [
    {
      key: "words",
      label: "Words (up to 6)",
      kind: "text",
      maxLen: 48,
      allowed: /^[a-z ,]*$/,
      hint: "lowercase words separated by spaces",
    },
  ],
  defaultInput: { words: "car cart care cat dog do" },
  trace({ words: text }) {
    const words = parseWords(text);
    // A node's id is the prefix that reaches it; the root is "".
    const nodes: { id: string; label: string; parent: string | null; terminal?: boolean }[] = [
      { id: "", label: "•", parent: null },
    ];
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const frames: Frame[] = [];
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      rest: string[],
      node: string,
      path: string[],
      found: string[] = [],
    ) =>
      frames.push({
        line,
        vars,
        note,
        tree: { nodes: naryLayout(nodes), active: [node], visited: path, found },
        aux: [
          { label: "words still to insert", items: rest, front: "start" },
          { label: "nodes", items: [String(nodes.length)] },
        ],
      });

    words.forEach((word, w) => {
      const rest = words.slice(w + 1);
      let node = "";
      const path: string[] = [""];
      snap(1, { word }, `Insert "${word}".`, rest, node, path);
      snap(2, { word }, "Start at the root.", rest, node, path);
      for (const ch of word) {
        snap(3, { word, ch }, `Next letter '${ch}'.`, rest, node, path);
        const child = node + ch;
        if (!byId.has(child)) {
          snap(4, { word, ch }, `No '${ch}' branch here yet.`, rest, node, path);
          const n = { id: child, label: ch, parent: node };
          nodes.push(n);
          byId.set(child, n);
          snap(5, { word, ch }, `Create a node for "${child}".`, rest, node, path, [child]);
        } else {
          snap(
            4,
            { word, ch },
            `"${child}" already exists. Reuse it; this prefix is shared.`,
            rest,
            node,
            path,
          );
        }
        node = child;
        path.push(node);
        snap(6, { word, ch }, `Move down to "${node}".`, rest, node, path);
      }
      byId.get(node)!.terminal = true;
      snap(7, { word }, `Mark "${node}" as the end of a word (ringed).`, rest, node, path, [node]);
    });
    frames.push({
      ...frames[frames.length - 1],
      note: `Stored ${words.length} words using ${nodes.length - 1} letter nodes.`,
    });
    return frames;
  },
});
