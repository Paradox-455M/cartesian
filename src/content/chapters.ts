export interface Chapter {
  n: number;
  title: string;
  /** Shorter title for roadmap boxes. */
  short?: string;
  summary: string;
  /** Ids from src/engine/registry.ts that have an interactive playback for this chapter. */
  algorithmIds: string[];
  /** Chapters worth reading first; drives the roadmap layout. */
  requires: number[];
}

export const chapters: Chapter[] = [
  {
    n: 1,
    title: "Complexity Analysis",
    summary:
      "Count the work an algorithm does as its input grows, and compare growth rates with asymptotic notation.",
    algorithmIds: ["count-pairs", "contains-duplicate"],
    requires: [],
  },
  {
    n: 2,
    title: "Arrays",
    summary:
      "Index-addressable blocks of memory, and the scanning patterns that make them fast to search.",
    algorithmIds: ["pair-sum", "kadane"],
    requires: [1],
  },
  {
    n: 3,
    title: "Hash Tables",
    summary:
      "Turn keys into bucket positions for near-instant lookup, and decide what happens when two keys collide.",
    algorithmIds: ["hash-probing", "two-sum-hash"],
    requires: [2],
  },
  {
    n: 4,
    title: "Search",
    summary:
      "Find a value with as few comparisons as possible, from a plain linear scan to halving a sorted range.",
    algorithmIds: ["binary-search", "koko"],
    requires: [2],
  },
  {
    n: 5,
    title: "Sorting",
    summary:
      "Put elements in order, and weigh comparisons, swaps, stability and extra memory against each other.",
    algorithmIds: ["insertion-sort", "quicksort"],
    requires: [2],
  },
  {
    n: 6,
    title: "Strings",
    summary:
      "Treat text as a sequence of characters for matching, reversing, and building substrings efficiently.",
    algorithmIds: ["longest-unique", "valid-palindrome"],
    requires: [2, 3],
  },
  {
    n: 7,
    title: "Matrices",
    summary:
      "Walk two-dimensional grids row by row, in spirals, and along diagonals without losing your place.",
    algorithmIds: ["spiral", "rotate-image"],
    requires: [2],
  },
  {
    n: 8,
    title: "Linked Lists",
    summary:
      "Chain nodes together with pointers so inserting and removing never shifts the rest of the data.",
    algorithmIds: ["reverse-list", "floyd-cycle"],
    requires: [2],
  },
  {
    n: 9,
    title: "Stacks",
    summary: "Last in, first out: undo histories, bracket matching, and evaluating expressions.",
    algorithmIds: ["brackets", "daily-temps"],
    requires: [2],
  },
  {
    n: 10,
    title: "Queues",
    summary:
      "First in, first out: buffers, scheduling, and the frontier of a breadth-first search.",
    algorithmIds: ["bfs", "sliding-max"],
    requires: [8, 9],
  },
  {
    n: 11,
    title: "Recursion",
    summary:
      "Solve a problem by calling yourself on a smaller version of it, and trace the call stack as it unwinds.",
    algorithmIds: ["hanoi", "fast-power"],
    requires: [1],
  },
  {
    n: 12,
    title: "Dynamic Programming",
    short: "Dynamic Prog.",
    summary: "Cache the answers to overlapping subproblems so each one is solved exactly once.",
    algorithmIds: ["lcs", "coin-change"],
    requires: [11],
  },
  {
    n: 13,
    title: "Trees",
    summary:
      "Hierarchies of parent and child nodes, and the pre-, in-, post- and level-order ways to visit them.",
    algorithmIds: ["inorder", "max-depth"],
    requires: [8, 11],
  },
  {
    n: 14,
    title: "Heaps",
    summary: "A tree packed into an array that always keeps the smallest (or largest) item on top.",
    algorithmIds: ["heapify", "kth-largest"],
    requires: [13],
  },
  {
    n: 15,
    title: "Binary Search Trees",
    summary:
      "Keep keys ordered left-to-right so search, insert and delete each follow a single root-to-leaf path.",
    algorithmIds: ["bst-insert", "validate-bst"],
    requires: [4, 13],
  },
  {
    n: 16,
    title: "Tries",
    summary: "Share common prefixes between words for fast autocomplete and dictionary lookups.",
    algorithmIds: ["trie", "trie-search"],
    requires: [6, 13],
  },
  {
    n: 17,
    title: "Graphs",
    summary: "Model connections as vertices and edges, stored as adjacency lists or matrices.",
    algorithmIds: ["dfs", "islands"],
    requires: [10, 13],
  },
  {
    n: 18,
    title: "Graph Algorithms",
    summary: "Traverse, order and find cheapest routes through a graph.",
    algorithmIds: ["dijkstra", "topo-sort"],
    requires: [14, 17],
  },
  {
    n: 19,
    title: "Union-Find",
    summary:
      "Track which items belong to the same group, with merges and lookups in nearly constant time.",
    algorithmIds: ["union-find", "redundant"],
    requires: [17],
  },
  {
    n: 20,
    title: "Minimum Spanning Trees",
    short: "Min. Spanning Trees",
    summary:
      "Connect every vertex for the lowest total edge weight, greedily choosing edges as you go.",
    algorithmIds: ["kruskal", "prim"],
    requires: [18, 19],
  },
  {
    n: 21,
    title: "Backtracking",
    summary:
      "Build candidate solutions step by step and abandon a branch the moment it can't succeed.",
    algorithmIds: ["n-queens", "subsets"],
    requires: [11],
  },
  {
    n: 22,
    title: "Bit Operations",
    summary:
      "Use AND, OR, XOR and shifts to pack flags, test parity, and run small tricks in constant time.",
    algorithmIds: ["count-bits", "single-number"],
    requires: [1],
  },
];

export const chapterOf = (algorithmId: string) =>
  chapters.find((c) => c.algorithmIds.includes(algorithmId));
