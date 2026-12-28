import type { LessonDepth } from "./lessonTypes";

export const depth13to17: Record<number, LessonDepth> = {
  13: {
    how: [
      "**Spot it:** hierarchy, parent and children, or a question about paths, depth or subtrees.",
      "**Decide what each call returns** to its parent: a height, a sum, a boolean, a node.",
      "**Pre-order** passes information down (bounds, the path so far). **Post-order** gathers it up (heights, sizes).",
      "**Level order** with a queue answers anything about rows or the shallowest node.",
      "**Two answers at once:** return what the parent needs and record the best seen in an outer variable.",
    ],
    example: {
      title: "rebuilding a tree from two traversals",
      steps: [
        "Pre-order `[3, 9, 20, 15, 7]`, in-order `[9, 3, 15, 20, 7]`.",
        "The first pre-order value, 3, is the root.",
        "In the in-order list, what is left of 3 (`[9]`) is the left subtree; what is right (`[15, 20, 7]`) is the right.",
        "The next values of pre-order belong to the left subtree first, then the right: apply the same steps to each.",
        "A dictionary of in-order positions makes the whole build O(n). Values must be distinct.",
      ],
    },
    compare: {
      columns: ["Traversal", "Order", "Good for"],
      rows: [
        ["Pre-order", "node, left, right", "copying, serialising, passing bounds down"],
        ["In-order", "left, node, right", "sorted order of a search tree"],
        ["Post-order", "left, right, node", "heights, deleting, combining child results"],
        ["Level order", "row by row", "shallowest answer, per-level values"],
      ],
    },
    interview: [
      {
        q: "What is the height of a balanced tree of n nodes?",
        a: "About log₂ n. A badly skewed tree can be n tall, which changes both time and stack space.",
      },
      {
        q: "Traverse without recursion.",
        a: "Use a stack. For in-order, push the left spine, pop and visit, then move right.",
      },
      {
        q: "Lowest common ancestor of two nodes?",
        a: "Recurse: if a node is one of the targets, return it. If both sides return something, this node is the answer; otherwise pass up the side that did.",
      },
      {
        q: "How do you serialise a tree?",
        a: "Pre-order with a marker for missing children. The markers make the structure unambiguous.",
      },
    ],
  },
  14: {
    how: [
      "**Spot it:** repeatedly needing the smallest or largest of a changing collection, the top k, or merging sorted sources.",
      "**Shape:** a complete binary tree stored in an array: the children of `i` are `2i + 1` and `2i + 2`.",
      "**Rule:** each parent is no larger than its children. Siblings are unordered.",
      "**Push** adds at the end and sifts up; **pop** moves the last item to the root and sifts down. Both O(log n).",
      "**Build** from a list by sifting down from the last parent: O(n) in total.",
    ],
    example: {
      title: "running median with two heaps",
      steps: [
        "Keep a max-heap of the smaller half and a min-heap of the larger half.",
        "Add 5: smaller half `[5]`. Median 5.",
        "Add 2: it goes below 5; rebalance so sizes differ by at most one: `[2]` and `[5]`. Median 3.5.",
        "Add 8: larger half `[5, 8]`, smaller `[2]`. Median is the top of the bigger side, 5.",
        "Each addition costs O(log n) and reading the median O(1).",
      ],
    },
    compare: {
      columns: ["Need", "Structure", "Cost"],
      rows: [
        ["smallest, repeatedly", "min-heap", "O(log n) per removal"],
        ["largest in `heapq`", "push negated values (3.14 adds `heappush_max`)", "same"],
        ["top k of n", "min-heap of size k", "O(n log k)"],
        ["merge k sorted lists", "heap of the k heads", "O(N log k)"],
        [
          "find any value or iterate in order",
          "not a heap: sorted structure",
          "searching a heap is O(n)",
        ],
      ],
    },
    interview: [
      {
        q: "Why is building a heap O(n) and not O(n log n)?",
        a: "Most nodes are near the bottom and sift only a little. The work sums to a series that stays proportional to n.",
      },
      {
        q: "How do you change the priority of an item?",
        a: "`heapq` has no such operation. Push a new entry and skip the stale one when it surfaces.",
      },
      {
        q: "Two items with equal priority and uncomparable values?",
        a: "Push `(priority, counter, item)`: the counter breaks ties and keeps arrival order.",
      },
      {
        q: "Is a heap sorted?",
        a: "No. Only the root is guaranteed to be the smallest.",
      },
    ],
  },
  15: {
    how: [
      "**Spot it:** a set that must stay **ordered** while changing: nearest value, range queries, k-th smallest.",
      "**Invariant:** left subtree < node < right subtree, for whole subtrees.",
      "**Search** goes one way at each node: O(height).",
      "**Delete:** a node with two children takes its successor's value (the smallest on the right), and the successor is removed instead.",
      "**Balance matters:** inserting sorted data into a plain BST makes a chain.",
    ],
    example: {
      title: "deleting a node with two children",
      steps: [
        "Tree: 8 at the root, 3 (children 1 and 6) on the left, 10 on the right. Delete 3.",
        "3 has two children, so find its successor: the smallest value in its right subtree, 6.",
        "Copy 6 into the node that held 3.",
        "Remove the old 6, which has at most one child, so it is simply spliced out.",
        "In-order is still 1, 6, 8, 10: the invariant holds.",
      ],
    },
    compare: {
      columns: ["Structure", "Search and insert", "Ordered queries"],
      rows: [
        ["hash table", "O(1) average", "none"],
        ["sorted array", "O(log n) search, O(n) insert", "excellent"],
        ["plain BST", "O(height), up to O(n)", "yes"],
        ["balanced BST (AVL, red-black)", "O(log n)", "yes"],
        ["B-tree", "O(log n), few disk reads", "yes; used by database indexes"],
      ],
    },
    interview: [
      {
        q: "Does Python have a balanced tree?",
        a: "Not in the standard library. `bisect` on a list gives ordered search with O(n) insertion; the third-party `sortedcontainers` is the usual choice.",
      },
      {
        q: "How do self-balancing trees stay balanced?",
        a: "By rotations, which rearrange a few pointers without breaking the order, triggered by heights (AVL) or colours (red-black).",
      },
      {
        q: "Find the value closest to x.",
        a: "Walk down as in a search, keeping the best seen: O(height).",
      },
      {
        q: "Lowest common ancestor in a BST?",
        a: "Start at the root; go left if both values are smaller, right if both are larger; otherwise this is it.",
      },
    ],
  },
  16: {
    how: [
      "**Spot it:** prefixes, autocomplete, dictionaries of words, or matching many words at once.",
      "**Node:** a map from letter to child, and a flag or count for words ending here.",
      "**Every operation walks one letter at a time**, so its cost depends on the word's length, not on how many words are stored.",
      "**Store summaries in nodes** (count, best suggestions) to answer prefix questions without exploring the subtree.",
      "**Searching a grid for many words:** walk the grid and the trie together, abandoning a path as soon as no word starts with it.",
    ],
    example: {
      title: "counting words with a prefix",
      steps: [
        "Insert `car`, `cart`, `cat`, adding 1 to a count on every node passed.",
        "The node `c` has count 3, `ca` 3, `car` 2, `cat` 1.",
        "“How many words start with `car`?” walks three letters and reads 2.",
        "No subtree is explored: the answer was maintained during insertion.",
        "Deleting a word subtracts along the same path.",
      ],
    },
    compare: {
      columns: ["Structure", "Strength", "Weakness"],
      rows: [
        ["hash set", "exact lookup, compact code", "cannot search by prefix"],
        ["sorted list + `bisect`", "prefix ranges, little memory", "slow insertion"],
        ["trie", "prefix work, many words together", "memory per node"],
        ["compressed (radix) trie", "long shared chains stored once", "more intricate code"],
      ],
    },
    interview: [
      {
        q: "How much memory does a trie use?",
        a: "Up to one node per letter of all words. With dictionaries per node the overhead is large; fixed arrays trade more space for speed.",
      },
      {
        q: "Array or dictionary for children?",
        a: "An array of 26 for a small fixed alphabet and dense trees; a dictionary for sparse trees or large alphabets.",
      },
      {
        q: "Where are tries used?",
        a: "Autocomplete, spell checking, and longest-prefix matching in internet routing tables.",
      },
      {
        q: "Maximum XOR of two numbers?",
        a: "Store numbers bit by bit in a binary trie, and for each number prefer the opposite bit at every level.",
      },
    ],
  },
  17: {
    how: [
      "**Spot it:** things and relationships: roads, prerequisites, friendships, grid neighbours, states and moves.",
      "**Say what the nodes and edges are**, whether edges have a direction, and whether they have weights.",
      "**Adjacency list** (`node → neighbours`) for most graphs; a matrix only when dense or very small.",
      "**Traverse with BFS or DFS** and keep a visited set, or cycles will trap you. Loop over all nodes if the graph may be disconnected.",
      "**Directed cycles:** three states (unvisited, in progress, done). Meeting an in-progress node is a cycle.",
    ],
    example: {
      title: "ordering courses with Kahn's algorithm",
      steps: [
        "Edges mean “before”: 0 → 1, 0 → 2, 1 → 3, 2 → 3.",
        "Count incoming edges: 0, 1, 1, 2.",
        "Queue every node with none: just 0. Take it and lower its neighbours' counts: 1 and 2 reach 0.",
        "Take 1, then 2; node 3 reaches 0 and is taken.",
        "All four were taken, so there is no cycle. If some were left over, they sit on or behind one.",
      ],
    },
    compare: {
      columns: ["Question", "Use", "Cost"],
      rows: [
        ["Is B reachable? Components", "BFS or DFS", "O(V + E)"],
        ["Fewest edges", "BFS", "O(V + E)"],
        ["Order with prerequisites", "topological sort", "O(V + E)"],
        ["Cheapest weighted path", "Dijkstra (non-negative)", "O((V + E) log V)"],
        ["Groups as edges are added", "union-find", "nearly O(1) per operation"],
      ],
    },
    interview: [
      {
        q: "Adjacency list or matrix?",
        a: "A list uses O(V + E) memory and lists neighbours quickly. A matrix uses O(V²) but tests one edge in O(1).",
      },
      {
        q: "BFS or DFS?",
        a: "Both visit everything reachable. BFS gives fewest edges and can use much memory on wide graphs; DFS is natural for cycles and ordering.",
      },
      {
        q: "How do you detect a cycle in an undirected graph?",
        a: "During DFS, a visited neighbour that is not the edge you came by closes a cycle. Or union the ends of each edge and watch for a pair already joined.",
      },
      {
        q: "Copy a graph with cycles.",
        a: "Keep a map from original to copy; create the copy before visiting neighbours, so a cycle finds it already there.",
      },
    ],
  },
};
