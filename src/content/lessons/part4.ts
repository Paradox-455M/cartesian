import { MIT_6006, WIKI, type Lesson } from "../lessonTypes";

const CPA = (path: string, title: string) => ({
  title: `CP-Algorithms: ${title}`,
  url: `https://cp-algorithms.com/${path}`,
});

export const part4: Lesson[] = [
  {
    n: 17,
    intro:
      "A graph is a set of vertices joined by edges. It can model roads, friendships, dependencies or states. Choosing the **representation** comes first, then the traversal.",
    sections: [
      {
        heading: "Kinds of graph",
        body: [
          "Edges can be directed or undirected, and weighted or unweighted. A graph may contain cycles or be acyclic (a DAG). It is **sparse** when E is close to V and **dense** when E is close to V².",
        ],
      },
      {
        heading: "Representations",
        body: ["The three usual choices:"],
        bullets: [
          "**Adjacency list**: each vertex keeps a list of its neighbours. Takes O(V + E) space and suits most problems.",
          "**Adjacency matrix**: a V×V grid. Checking for an edge is O(1), but it always uses O(V²) space.",
          "**Edge list**: a plain list of (u, v, w). Ideal for Kruskal and Bellman-Ford.",
        ],
      },
      {
        heading: "Depth-first search",
        body: [
          'DFS follows one branch as far as it goes, then backs up. It finds connected components, detects cycles, produces topological orders and finds bridges. The recursion stack is the "backing up" mechanism.',
        ],
      },
    ],
    costs: [
      { op: "DFS / BFS (adjacency list)", cost: "O(V + E)" },
      { op: "Edge check (matrix)", cost: "O(1)" },
      { op: "Edge check (list)", cost: "O(degree)" },
      { op: "Space: list / matrix", cost: "O(V + E) / O(V²)" },
    ],
    pitfalls: [
      "Forgetting to mark vertices as seen, which makes DFS loop forever on cycles.",
      "Recursive DFS on large graphs hits Python's recursion limit. Switch to an explicit stack.",
      "Undirected edges must be added in both directions.",
    ],
    tryIt:
      "Compare the DFS tree here with the BFS tree from chapter 10 using the same source. DFS gives deep, narrow trees, while BFS gives shallow, wide ones.",
    sources: [
      WIKI("Graph_(abstract_data_type)", "Graph (abstract data type)"),
      WIKI("Depth-first_search"),
      MIT_6006,
    ],
  },
  {
    n: 18,
    intro:
      'Once edges have weights, "shortest" means cheapest rather than fewest hops. **Dijkstra\'s algorithm** handles non-negative weights by always settling the closest unsettled vertex next.',
    sections: [
      {
        heading: "Relaxation",
        body: [
          "Every shortest-path algorithm repeats one move. If `dist[u] + w < dist[v]`, lower `dist[v]` and record `u` as its parent. The algorithms differ only in the **order** in which they relax edges.",
        ],
      },
      {
        heading: "Dijkstra",
        body: [
          "Use a priority queue keyed by tentative distance. The vertex popped with the smallest distance is final: with non-negative weights, no later path can come back cheaper.",
          'With a binary heap and "lazy deletion" (push duplicates, skip stale entries) it runs in O((V + E) log V).',
        ],
      },
      {
        heading: "Choosing an algorithm",
        body: ["Pick by the kind of weights you have:"],
        bullets: [
          "**Unweighted**: BFS, O(V + E).",
          "**Non-negative weights**: Dijkstra.",
          "**Negative edges**: Bellman-Ford, O(V·E). It also detects negative cycles.",
          "**All pairs, small V**: Floyd-Warshall, O(V³).",
          "**DAG**: relax edges in topological order, O(V + E).",
        ],
      },
    ],
    costs: [
      { op: "Dijkstra (binary heap)", cost: "O((V + E) log V)" },
      { op: "Bellman-Ford", cost: "O(V · E)" },
      { op: "Floyd-Warshall", cost: "O(V³)" },
    ],
    pitfalls: [
      "Dijkstra gives wrong answers with negative edges.",
      "Skipping the stale-entry check (`if d > dist[u]: continue`) wastes work and can repeat relaxations.",
      "Recording only distances: keep `parent` too if you need the actual path.",
    ],
    tryIt:
      "Randomize the weights and predict which vertex settles next before you step. The blue edges always form a shortest-path tree.",
    sources: [
      CPA("graph/dijkstra.html", "Dijkstra"),
      WIKI("Dijkstra%27s_algorithm", "Dijkstra's algorithm"),
      MIT_6006,
    ],
  },
  {
    n: 19,
    intro:
      'Union-Find tracks a collection of disjoint groups and answers "are these two in the same group?" in **nearly constant time**, even while groups keep merging.',
    sections: [
      {
        heading: "A forest of parent pointers",
        body: [
          "Each element points to a parent, and each root names its group. `find(x)` follows parents up to the root. `union(a, b)` finds both roots and hangs one under the other.",
        ],
      },
      {
        heading: "Two optimisations",
        body: ["Both keep the trees flat:"],
        bullets: [
          "**Union by size (or rank)**: attach the smaller tree under the larger. On its own this keeps every tree's height at O(log n).",
          "**Path compression**: during `find`, re-point nodes closer to the root. Path halving, which points each node at its grandparent, is a simple one-pass version.",
          "Together they give an amortized cost of O(α(n)), where α is the inverse Ackermann function. It is at most 4 for any input size you will ever see.",
        ],
      },
      {
        heading: "Where it shows up",
        body: [
          "Kruskal's MST, connected components in a stream of edges, detecting cycles in undirected graphs, and grouping equivalent items such as accounts or pixels.",
        ],
      },
    ],
    costs: [
      { op: "find / union (both optimisations)", cost: "≈ O(1) amortized", note: "O(α(n))" },
      { op: "Union by size only", cost: "O(log n)" },
      { op: "No optimisations", cost: "O(n) worst" },
    ],
    pitfalls: [
      "Linking `a` under `b` instead of root under root corrupts the structure.",
      "Comparing `parent[a] == parent[b]` instead of `find(a) == find(b)`.",
      "It can't split groups. Deletion isn't supported.",
    ],
    tryIt:
      "Watch both views: the parent array (what's stored) and the forest (what it means). Path halving visibly shortens chains during `find`.",
    sources: [
      CPA("data_structures/disjoint_set_union.html", "Disjoint Set Union"),
      WIKI("Disjoint-set_data_structure"),
    ],
  },
  {
    n: 20,
    intro:
      "A minimum spanning tree connects every vertex of a weighted, undirected graph with the **least total edge weight** and no cycles. That is exactly V − 1 edges.",
    sections: [
      {
        heading: "The cut property",
        body: [
          "Split the vertices into two sides however you like. The cheapest edge crossing between them is safe to include in some MST. Both classic algorithms are greedy applications of this fact.",
        ],
      },
      {
        heading: "Kruskal's algorithm",
        body: [
          "Sort the edges by weight. Take each edge in order, and keep it only if its endpoints are in different components. Union-Find makes that check nearly O(1), so the sort dominates at O(E log E).",
        ],
      },
      {
        heading: "Prim's algorithm",
        body: [
          "Grow one tree from a start vertex, always adding the cheapest edge that leaves it. With a heap it runs in O(E log V), which works well on dense graphs or when you only have adjacency lists.",
        ],
      },
    ],
    costs: [
      { op: "Kruskal (sort + Union-Find)", cost: "O(E log E)" },
      { op: "Prim (binary heap)", cost: "O(E log V)" },
      { op: "Edges in the tree", cost: "V − 1" },
    ],
    pitfalls: [
      "An MST is not a shortest-path tree. It minimises the total weight, not the distance to each vertex.",
      "A disconnected graph has no spanning tree, only a spanning forest.",
      "When weights tie, several different trees can all be minimal.",
    ],
    tryIt:
      "Watch the set labels merge as edges are accepted. Every dashed (skipped) edge joined two vertices that were already connected.",
    sources: [
      CPA("graph/mst_kruskal_with_dsu.html", "Kruskal with DSU"),
      WIKI("Minimum_spanning_tree"),
      WIKI("Kruskal%27s_algorithm", "Kruskal's algorithm"),
    ],
  },
  {
    n: 21,
    intro:
      "Backtracking explores a tree of choices depth-first and **abandons a branch the moment it can't lead to a valid answer**. That pruning is what makes exponential search spaces practical.",
    sections: [
      {
        heading: "The template",
        body: [
          "Every backtracking step follows the same shape: choose, check, recurse, undo. Keep a partial solution, try each option for the next decision, recurse if it's still valid, and remove the option afterwards so the next one starts clean.",
        ],
      },
      {
        heading: "Pruning",
        body: [
          "The earlier you reject a partial solution, the more of the tree you skip. In N-Queens, checking columns and diagonals as each queen is placed cuts the search from nⁿ placements to a tiny fraction. For n = 8 there are 92 solutions.",
        ],
      },
      {
        heading: "Classic problems",
        body: ["Problems that fit this template:"],
        bullets: [
          "Permutations, combinations and subsets.",
          "Constraint puzzles: N-Queens, Sudoku, crosswords.",
          "Path search in grids and word search.",
          "Branch and bound: backtracking that also prunes on a cost bound.",
        ],
      },
    ],
    costs: [
      { op: "N-Queens (worst case)", cost: "O(n!)" },
      { op: "All subsets", cost: "O(2ⁿ · n)" },
      { op: "Space", cost: "O(depth)" },
    ],
    pitfalls: [
      "Forgetting to undo the choice (`cols.pop()`) corrupts the state for later branches.",
      "Appending the same list object to your results. Append a copy instead.",
      "Validity checks that scan everything each time. Keep sets of used columns and diagonals for O(1) checks.",
    ],
    tryIt:
      "With n = 6 the first rows have to be undone several times; click line 9 to jump to each backtrack. Then try n = 5 and n = 7, which happen to succeed with no backtracking at all.",
    sources: [WIKI("Backtracking"), WIKI("Eight_queens_puzzle")],
  },
  {
    n: 22,
    intro:
      "Integers are already arrays of bits. Bitwise operators work on all of them at once, which gives **constant-time tricks** for flags, sets and counting.",
    sections: [
      {
        heading: "The operators",
        body: [
          "`&` (and), `|` (or), `^` (xor), `~` (not), and the shifts `<<` and `>>`. Multiplying or dividing by 2ᵏ is a shift. `x ^ x == 0` and `x ^ 0 == x`, so XOR-ing a list cancels out every value that appears twice.",
        ],
      },
      {
        heading: "Handy identities",
        body: ["A few identities come up constantly:"],
        bullets: [
          "`x & (x − 1)` clears the lowest set bit. Repeating it counts the set bits (Kernighan / Wegner).",
          "`x & −x` isolates the lowest set bit, which Fenwick trees rely on.",
          "`x & (1 << k)` tests bit k, `x | (1 << k)` sets it, and `x & ~(1 << k)` clears it.",
          "`x > 0 and x & (x − 1) == 0` is true exactly for powers of two.",
        ],
      },
      {
        heading: "Bitmasks as sets",
        body: [
          "An n-bit integer can represent a subset of n items. Looping `mask` from 0 to 2ⁿ − 1 enumerates every subset, which is the basis of bitmask DP for small n such as the travelling-salesman problem.",
        ],
      },
    ],
    costs: [
      { op: "Single bitwise operation", cost: "O(1)" },
      { op: "Popcount by x & (x − 1)", cost: "O(set bits)" },
      { op: "Enumerate all subsets", cost: "O(2ⁿ)" },
    ],
    pitfalls: [
      "Python integers are unbounded, so `~x` is `−x − 1`. Mask with `& 0xFFFF` to emulate a fixed width.",
      "Operator precedence: `x & 1 == 0` parses as `x & (1 == 0)`. Add parentheses.",
      "Right-shifting a negative number keeps the sign in Python.",
    ],
    tryIt:
      "Enter a power of two, then that number minus one. Compare how many times the loop runs with how many bits the number has.",
    sources: [
      WIKI("Hamming_weight"),
      WIKI("Bitwise_operation"),
      {
        title: "Python docs: int.bit_count",
        url: "https://docs.python.org/3/library/stdtypes.html#int.bit_count",
      },
    ],
  },
];
