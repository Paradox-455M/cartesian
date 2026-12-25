import { defineAlgorithm, type ArchInput, type NodeStatus } from "../../engine/types";
import { recorder } from "./recorder";

export const DOCS = [
  "cheap red shoes",
  "red running shoes",
  "blue running shirt",
  "cheap blue shoes",
  "red shirt",
];

const invertedSource = `def build(docs):
    for doc in docs:
        for word in tokenize(doc):
            index[word].add(doc.id)

def search(query):
    words = tokenize(query)
    result = index[words[0]]
    for word in words[1:]:
        result = result & index[word]  # must contain all
    return result`;

export const invertedIndex = defineAlgorithm<{ query: string }>({
  id: "hld-inverted",
  title: "An inverted index",
  blurb:
    "Map each word to the documents that contain it, then answer a query by intersecting those lists.",
  source: invertedSource,
  fields: [
    {
      key: "query",
      label: "Search for",
      kind: "text",
      maxLen: 30,
      allowed: /^[a-z ]*$/,
      hint: "lowercase words and spaces",
    },
  ],
  defaultInput: { query: "red shoes" },
  trace({ query }) {
    const { frames, snap } = recorder(invertedSource);
    const index = new Map<string, number[]>();
    const vars: Record<string, string | number> = { words: 0, matches: 0 };
    const step = (snippet: string, note: string, found: number[] = [], active: number[] = []) =>
      snap(snippet, vars, note, {
        array: { values: DOCS.map((_, i) => `d${i + 1}`), pointers: {}, found, active },
        aux: [
          { label: "Documents", items: DOCS.map((d, i) => `d${i + 1}: ${d}`) },
          {
            label: "Index",
            items: [...index].map(([w, ids]) => `${w} → ${ids.map((i) => `d${i + 1}`).join(" ")}`),
          },
        ],
      });

    step("def build", "The index starts empty.");
    DOCS.forEach((doc, i) => {
      for (const word of doc.split(" ")) index.set(word, [...(index.get(word) ?? []), i]);
      vars.words = index.size;
      step("index[word].add", `Add d${i + 1} under each of its words.`, [], [i]);
    });
    const words = query.split(" ").filter(Boolean);
    step(
      "words = tokenize",
      words.length ? `Query words: ${words.join(", ")}.` : "Type some words to search for.",
    );
    if (!words.length) return frames;
    let result = index.get(words[0]) ?? [];
    vars.matches = result.length;
    step(
      "result = index[words[0]]",
      `"${words[0]}" appears in ${result.length} document(s). No document is scanned.`,
      result,
    );
    for (const word of words.slice(1)) {
      const list = index.get(word) ?? [];
      result = result.filter((i) => list.includes(i));
      vars.matches = result.length;
      step("result & index[word]", `Keep those that also contain "${word}".`, result);
    }
    step(
      "return result",
      result.length
        ? `${result.length} match(es). A real engine would now rank them.`
        : "No document contains every word.",
      result,
    );
    return frames;
  },
});

/** Best-match scores held by each shard, highest first. */
const SCORES = [
  [91, 64, 40],
  [88, 85, 12],
  [97, 33, 30],
  [72, 70, 69],
];

function shardsArch(count: number): ArchInput {
  const shards = Array.from({ length: count }, (_, i) => ({
    id: `s${i}`,
    label: `Shard ${i + 1}`,
    x: 82,
    y: 8 + i * 17,
    kind: "store" as const,
  }));
  return {
    nodes: [{ id: "agg", label: "Aggregator", x: 22, y: 8 + ((count - 1) * 17) / 2 }, ...shards],
    links: shards.map((s): [string, string] => ["agg", s.id]),
  };
}

const scatterSource = `def search(query):
    for shard in shards:
        send(shard, query)
    for shard in shards:
        if shard.latency > TIMEOUT:
            skip(shard)  # partial results
        else:
            results += shard.top_k(K)
    return sort_by_score(results)[:K]`;

export const scatterGather = defineAlgorithm<{
  shards: number;
  k: number;
  slowMs: number;
  timeout: number;
}>({
  id: "hld-scatter",
  title: "Searching many shards",
  blurb:
    "The query goes to every shard and the best results are merged. One slow shard holds everyone up.",
  badges: ["healthy shards take 20 ms"],
  source: scatterSource,
  fields: [
    { key: "shards", label: "Shards", kind: "number", min: 2, max: 4 },
    { key: "k", label: "Results wanted", kind: "number", min: 1, max: 3 },
    { key: "slowMs", label: "Last shard latency (ms)", kind: "number", min: 20, max: 1000 },
    { key: "timeout", label: "Timeout (ms)", kind: "number", min: 30, max: 1000 },
  ],
  defaultInput: { shards: 3, k: 3, slowMs: 800, timeout: 200 },
  arch: ({ shards }) => shardsArch(shards),
  trace({ shards, k, slowMs, timeout }) {
    const { frames, snap } = recorder(scatterSource);
    let results: number[] = [];
    const vars = { answered: 0, waited_ms: 0 };
    const notes = Object.fromEntries(
      Array.from({ length: shards }, (_, i) => [`s${i}`, `${i === shards - 1 ? slowMs : 20} ms`]),
    );
    const step = (
      snippet: string,
      note: string,
      status: Record<string, NodeStatus> = {},
      hop?: [string, string],
    ) =>
      snap(snippet, vars, note, {
        arch: { status, hop, notes },
        aux: [{ label: "Merged scores", items: results.map(String) }],
      });

    step("def search", "Each shard holds part of the index.", { agg: "active" });
    for (let i = 0; i < shards; i++)
      step(
        "send(shard, query)",
        `Ask shard ${i + 1}. All requests run in parallel.`,
        { [`s${i}`]: "active" },
        ["agg", `s${i}`],
      );
    for (let i = 0; i < shards; i++) {
      const latency = i === shards - 1 ? slowMs : 20;
      if (latency > timeout) {
        vars.waited_ms = Math.max(vars.waited_ms, timeout);
        step(
          "skip(shard)",
          `Shard ${i + 1} is too slow: give up after ${timeout} ms and answer without it.`,
          { [`s${i}`]: "down" },
        );
      } else {
        vars.waited_ms = Math.max(vars.waited_ms, latency);
        vars.answered += 1;
        results = [...results, ...SCORES[i].slice(0, k)];
        step(
          "results += shard.top_k",
          `Shard ${i + 1} returns its own best ${k}.`,
          { [`s${i}`]: "hit" },
          [`s${i}`, "agg"],
        );
      }
    }
    results = [...results].sort((a, b) => b - a).slice(0, k);
    step(
      "return sort_by_score",
      `Answer after ${vars.waited_ms} ms using ${vars.answered} of ${shards} shards.`,
      { agg: "hit" },
    );
    return frames;
  },
});
