import { MIT_6006, ODS, WIKI, type Lesson } from "../lessonTypes";

export const part3: Lesson[] = [
  {
    n: 13,
    intro:
      "A tree is a hierarchy: one root, and every other node has exactly one parent. Most tree algorithms are a **traversal** plus a little work at each node.",
    sections: [
      {
        heading: "Vocabulary",
        body: [
          "A node with no children is a leaf. A node's **depth** is how many edges it is from the root, and the tree's **height** is its greatest depth. A binary tree has at most two children per node: left and right.",
        ],
      },
      {
        heading: "Depth-first orders",
        body: ["The three orders differ only in when the node itself is visited:"],
        bullets: [
          "**Pre-order** (node, left, right): copy or serialise a tree.",
          "**In-order** (left, node, right): on a binary search tree this yields the keys in sorted order.",
          "**Post-order** (left, right, node): free memory, or compute sizes and heights from the children up.",
        ],
      },
      {
        heading: "Breadth-first order",
        body: [
          'Level-order traversal uses a queue (see chapter 10) and visits the tree one depth at a time. It\'s the natural fit for problems like "rightmost node of every level".',
        ],
      },
    ],
    costs: [
      { op: "Any full traversal", cost: "O(n)" },
      { op: "Recursion stack", cost: "O(height)", note: "O(n) if the tree is a chain" },
      { op: "Height of a balanced tree", cost: "O(log n)" },
    ],
    pitfalls: [
      "Forgetting the `None` base case. Every recursive tree function needs one.",
      "Assuming a tree is balanced. A sorted insertion order turns a BST into a linked list.",
      "Confusing depth (measured from the root) with height (measured from the leaves).",
    ],
    tryIt:
      "Watch the call stack grow down the left spine before anything is recorded. Then edit the level-order input with `_` for missing children.",
    sources: [
      WIKI("Tree_traversal"),
      WIKI("Tree_(abstract_data_type)", "Tree (abstract data type)"),
      ODS,
    ],
  },
  {
    n: 14,
    intro:
      "A binary heap keeps the **smallest (or largest) item at the root** and costs only O(log n) per change. It is the standard way to build a priority queue.",
    sections: [
      {
        heading: "Shape and order",
        body: [
          "A heap is a complete binary tree: every level is full except possibly the last, which fills from the left. That shape lets it live in a plain array, with the children of `i` at `2i + 1` and `2i + 2` and its parent at `(i − 1) // 2`.",
          "The **heap property** says each parent is ≤ its children. Siblings are not ordered relative to each other.",
        ],
      },
      {
        heading: "Sift up, sift down",
        body: ["Every heap operation is built from two repair moves:"],
        bullets: [
          "**Push**: append at the end, then swap with the parent while smaller (sift up).",
          "**Pop**: take the root, move the last item to the top, then swap with the smaller child while larger (sift down).",
          "**Heapify**: sift down every internal node, last one first. Most nodes sit near the bottom and barely move, so the total is **O(n)**, not O(n log n).",
        ],
      },
      {
        heading: "In Python",
        body: [
          "`heapq` provides a min-heap on a list: `heappush`, `heappop` and `heapify`. For a max-heap, push negated keys. Push `(priority, item)` tuples to attach data.",
        ],
      },
    ],
    costs: [
      { op: "Peek at the minimum", cost: "O(1)" },
      { op: "push / pop", cost: "O(log n)" },
      { op: "heapify n items", cost: "O(n)" },
      { op: "Search for an arbitrary item", cost: "O(n)" },
    ],
    pitfalls: [
      "A heap is not sorted. Only the root is guaranteed to be the minimum.",
      "Tuples with equal priorities compare their second element, which may not be comparable. Add a counter as a tie-breaker.",
      "There is no fast decrease-key in `heapq`. Push the new entry and skip stale ones when you pop them, as Dijkstra does.",
    ],
    tryIt:
      "Watch the tree and the array side by side. Every swap in one is a swap in the other. Count how few swaps the bottom level ever needs.",
    sources: [
      WIKI("Binary_heap"),
      { title: "Python docs: heapq", url: "https://docs.python.org/3/library/heapq.html" },
      MIT_6006,
    ],
  },
  {
    n: 15,
    intro:
      "A binary search tree puts smaller keys to the left and larger keys to the right at **every** node. Search, insert and delete each follow a single path from the root.",
    sections: [
      {
        heading: "The ordering invariant",
        body: [
          "For every node, all keys in its left subtree are smaller and all keys in its right subtree are larger (or equal, if you allow duplicates on one chosen side). In-order traversal therefore reads the keys in sorted order.",
        ],
      },
      {
        heading: "Operations",
        body: [
          "Insertion and lookup walk down from the root, turning left or right by comparing keys. Deletion has three cases:",
        ],
        bullets: [
          "**Leaf**: just remove it.",
          "**One child**: splice the child into its place.",
          "**Two children**: replace the key with its in-order successor (the smallest key on the right), then delete that successor.",
        ],
      },
      {
        heading: "Balance is everything",
        body: [
          "Every operation costs O(height). Random insertion orders give an expected height of O(log n), but sorted insertions build a chain of height n. **Self-balancing** trees such as AVL and red-black trees rotate nodes to guarantee O(log n).",
        ],
      },
    ],
    costs: [
      { op: "search / insert / delete", cost: "O(height)" },
      { op: "Balanced tree (AVL, red-black)", cost: "O(log n)" },
      { op: "Degenerate (sorted inserts)", cost: "O(n)" },
      { op: "In-order listing", cost: "O(n)" },
    ],
    pitfalls: [
      "Checking only a node's immediate children doesn't validate a BST. Pass down the allowed (low, high) range.",
      "Deleting a node with two children without re-linking the successor's subtree.",
      "Assuming O(log n) without a balancing scheme.",
    ],
    tryIt:
      "Insert `10, 20, 30, 40, 50` and watch the tree become a chain. Then shuffle the same keys and compare the height.",
    sources: [WIKI("Binary_search_tree"), WIKI("AVL_tree"), ODS],
  },
  {
    n: 16,
    intro:
      "A trie (prefix tree) stores strings letter by letter, so **words that share a prefix share a path**. Lookups cost the length of the word, not the number of words stored.",
    sections: [
      {
        heading: "Structure",
        body: [
          "Each node has a map from character to child, plus a flag marking whether a word ends there. The root is the empty prefix. A word is present if its path exists **and** the last node is marked.",
        ],
      },
      {
        heading: "What tries are good at",
        body: ["Tries shine wherever prefixes matter:"],
        bullets: [
          '**Prefix queries**: autocomplete, "how many words start with `ca`?"',
          "**Dictionary lookups** with early exit, as in word games and spell checkers.",
          "**Bitwise tries** over binary numbers answer maximum-XOR-pair queries.",
        ],
      },
      {
        heading: "Trade-offs",
        body: [
          "Every node may store a map, so tries can use much more memory than a hash set of the same words. Compressed tries (radix trees) merge chains of single-child nodes to save space.",
        ],
      },
    ],
    costs: [
      { op: "Insert or search a word of length L", cost: "O(L)" },
      { op: "Count words with a prefix", cost: "O(L)", note: "store counts in nodes" },
      { op: "Space", cost: "O(total characters)" },
    ],
    pitfalls: [
      "Forgetting the end-of-word flag means `car` would appear to be stored just because `cart` is.",
      "Deleting a word must prune only the nodes that no other word uses.",
    ],
    tryIt:
      "Insert words that share a prefix, then one that doesn't. Count how many new nodes each word actually creates.",
    sources: [WIKI("Trie"), WIKI("Radix_tree"), ODS],
  },
];
