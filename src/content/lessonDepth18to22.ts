import type { LessonDepth } from "./lessonTypes";

export const depth18to22: Record<number, LessonDepth> = {
  18: {
    how: [
      "**Spot it:** cheapest, fastest or safest route; an order that respects dependencies; limits such as a maximum number of stops.",
      "**Check the weights.** All equal: BFS. Non-negative: Dijkstra. Some negative: Bellman-Ford. All pairs on a small graph: Floyd-Warshall.",
      "**Relaxation** is the common step: if going through `u` is cheaper than the best known way to `v`, update it.",
      "**Dijkstra** settles the closest node first, using a heap, and skips entries that are out of date.",
      "**Extra rules go into the state:** `(node, stops used)` or `(cell, keys held)`.",
    ],
    example: {
      title: "Dijkstra on four nodes",
      steps: [
        "Edges: A→B 4, A→C 1, C→B 2, B→D 5, C→D 8. Start at A.",
        "Settle A (0). Offer B = 4 and C = 1.",
        "Settle C (1). Through C, B costs 3 (better than 4) and D costs 9.",
        "Settle B (3). Through B, D costs 8, better than 9.",
        "Settle D (8). The stale entry for B at 4 is ignored when it surfaces.",
      ],
    },
    compare: {
      columns: ["Algorithm", "Handles", "Cost"],
      rows: [
        ["BFS", "equal weights", "O(V + E)"],
        ["Dijkstra with a heap", "non-negative weights", "O((V + E) log V)"],
        ["Bellman-Ford", "negative weights, detects negative cycles", "O(V · E)"],
        ["Floyd-Warshall", "all pairs, negative edges", "O(V³)"],
        ["Topological order + relax", "any weights, no cycles", "O(V + E)"],
      ],
    },
    interview: [
      {
        q: "Why can Dijkstra not take negative edges?",
        a: "It assumes a settled node's distance is final. A negative edge found later could lower it.",
      },
      {
        q: "Cheapest route with at most k stops?",
        a: "Run Bellman-Ford for k + 1 rounds, relaxing from a copy of the previous round, so each round adds one edge.",
      },
      {
        q: "What is A*?",
        a: "Dijkstra ordered by cost so far plus an estimate of the cost remaining. With an estimate that never overstates, and is also consistent if settled nodes are not reopened, the answer stays optimal and fewer nodes are explored.",
      },
      {
        q: "Path that minimises the largest single step?",
        a: "Dijkstra where a path's cost is the maximum of its edges, or binary search on that limit with a BFS test.",
      },
    ],
  },
  19: {
    how: [
      "**Spot it:** groups that only ever **merge**, and questions of the form “are these in the same group?” or “how many groups?”.",
      "**Each group is a tree**; its root is the representative.",
      "**find** walks to the root, shortening the path as it goes.",
      "**union** joins two roots, the smaller tree under the larger.",
      "**Count groups** by starting at n and subtracting one for every union that joins two different roots.",
    ],
    example: {
      title: "merging accounts that share an email",
      steps: [
        "Accounts: 0 has a@, b@; 1 has c@; 2 has b@, d@.",
        "Remember the first account that used each email.",
        "Account 2 has b@, already owned by account 0, so union(0, 2).",
        "Now there are two groups: {0, 2} and {1}.",
        "Gather emails by the root of their account and sort them.",
      ],
    },
    compare: {
      columns: ["Approach", "Cost per operation", "Use when"],
      rows: [
        ["Union-find", "nearly constant", "links are only added"],
        ["BFS or DFS", "O(V + E) per question", "one-off questions, or you need the path"],
        ["Relabelling a whole group", "O(n)", "never, beyond tiny inputs"],
        ["Union-find with rollback", "O(log n)", "undoing unions in reverse order"],
      ],
    },
    interview: [
      {
        q: "What do path compression and union by size buy?",
        a: "Together, amortized O(α(n)) per operation, where α is the inverse Ackermann function and is at most about 4 for any realistic n.",
      },
      {
        q: "Can union-find split a group?",
        a: "Not efficiently. If all removals are known in advance, process time backwards so they become additions.",
      },
      {
        q: "How do you detect a cycle in an undirected graph with it?",
        a: "Union each edge; an edge whose ends already share a root closes a cycle.",
      },
      {
        q: "Does it work for directed graphs?",
        a: "It ignores direction, so it cannot find directed cycles. Use DFS or topological sorting.",
      },
    ],
  },
  20: {
    how: [
      "**Spot it:** connect everything at the smallest total cost: cables, roads, clustering.",
      "**A spanning tree** of V nodes has exactly V − 1 edges and no cycle.",
      "**Cut property:** the cheapest edge between any set of nodes and the rest is safe to take.",
      "**Kruskal:** sort edges, take each that joins two different groups (union-find).",
      "**Prim:** grow one tree, always adding the cheapest edge leaving it; an array for dense graphs, a heap for sparse ones.",
    ],
    example: {
      title: "Kruskal on four nodes",
      steps: [
        "Edges by weight: AB 1, CD 2, BC 3, AC 4, BD 5.",
        "Take AB: groups {A, B}, {C}, {D}.",
        "Take CD: groups {A, B}, {C, D}.",
        "Take BC: everything is one group, with 3 edges.",
        "Total 6. AC and BD would only close cycles.",
      ],
    },
    compare: {
      columns: ["Algorithm", "Cost", "Best for"],
      rows: [
        ["Kruskal", "O(E log E)", "sparse graphs, edges already listed"],
        ["Prim with a heap", "O(E log V)", "adjacency lists"],
        ["Prim with an array", "O(V²)", "dense graphs such as all pairs of points"],
        ["Borůvka", "O(E log V)", "parallel processing"],
      ],
    },
    interview: [
      {
        q: "Is a minimum spanning tree the shortest path between two nodes?",
        a: "No. It minimises the total of all edges, not the distance between any particular pair.",
      },
      {
        q: "Is it unique?",
        a: "Yes when all weights differ. With ties there may be several, all with the same total.",
      },
      {
        q: "Do negative weights matter?",
        a: "Not for spanning trees: both algorithms only compare weights.",
      },
      {
        q: "Split points into k clusters that are far apart?",
        a: "Run Kruskal and stop when k groups remain, which maximises the smallest gap between clusters.",
      },
    ],
  },
  21: {
    how: [
      "**Spot it:** “all”, “every way”, or a puzzle with constraints, and small limits such as n ≤ 20.",
      "**Choose, explore, un-choose:** make one decision, recurse, then restore the state exactly.",
      "**Define the decision** at each level: which element next, whether to include it, which column in this row.",
      "**Prune early:** reject a partial answer as soon as it cannot be completed.",
      "**Avoid duplicates** by fixing an order (a start index), or by skipping equal values at the same depth.",
    ],
    example: {
      title: "all subsets of [1, 2, 3]",
      steps: [
        "At each element decide: include it or not.",
        "Start empty. Include 1, include 2, include 3: record `[1, 2, 3]`.",
        "Undo 3: record `[1, 2]`. Undo 2 and include 3: `[1, 3]`, then `[1]`.",
        "Undo 1 and repeat for `[2, 3]`, `[2]`, `[3]`, `[]`.",
        "2³ = 8 results, each copied when recorded.",
      ],
    },
    compare: {
      columns: ["Problem", "Choices per step", "Results"],
      rows: [
        ["Subsets", "take or skip", "2ⁿ"],
        ["Permutations", "any unused element", "n!"],
        ["Combinations of size k", "next element after the last", "C(n, k)"],
        ["Grid word search", "four neighbours", "bounded by 4 · 3^(L−1) per start"],
        ["N-queens", "a safe column in the next row", "far fewer than n!"],
      ],
    },
    interview: [
      {
        q: "How is backtracking different from brute force?",
        a: "It builds answers piece by piece and abandons a branch as soon as it cannot succeed, instead of generating complete candidates and testing them.",
      },
      {
        q: "Why copy the path when saving it?",
        a: "The same list keeps changing. Saving a reference leaves every result pointing at one list, usually empty by the end.",
      },
      {
        q: "When does dynamic programming replace it?",
        a: "When only a count or a best value is wanted and many branches share the same remaining state.",
      },
      {
        q: "What makes pruning effective?",
        a: "Checking constraints as early as possible and trying the most constrained choice first.",
      },
    ],
  },
  22: {
    how: [
      "**Spot it:** powers of two, pairs that cancel, sets of at most about 20–60 items, or a demand for O(1) space on integers.",
      "**The operators:** `&` keeps bits set in both, `|` in either, `^` in exactly one, `~` inverts, `<<` and `>>` shift.",
      "**Single bit:** test `x >> i & 1`, set `x | 1 << i`, clear `x & ~(1 << i)`, toggle `x ^ 1 << i`.",
      "**Lowest set bit:** `x & -x` isolates it; `x & (x - 1)` removes it.",
      "**Sets as integers:** union `|`, intersection `&`, difference `a & ~b`; loop `range(1 << n)` for all subsets.",
    ],
    example: {
      title: "listing subsets of {a, b, c} with a mask",
      steps: [
        "Numbers 0 to 7 have three bits, one per element.",
        "Mask `000` is the empty set, `001` is {a}, `010` is {b}.",
        "Mask `101` is {a, c}: bits 0 and 2 are set.",
        "For each mask, include element `i` when `mask >> i & 1` is 1.",
        "All 8 subsets appear exactly once, with no recursion.",
      ],
    },
    compare: {
      columns: ["Goal", "Expression", "Note"],
      rows: [
        ["is a power of two", "`x > 0 and x & (x - 1) == 0`", "one bit set"],
        ["count set bits", "`bin(x).count('1')`", "`int.bit_count()` from Python 3.10"],
        ["odd or even", "`x & 1`", "works for negatives in Python"],
        ["multiply or divide by 2ᵏ", "`x << k`, `x >> k`", "`>>` rounds towards minus infinity"],
        ["swap without a temporary", "three XORs", "a curiosity; tuple swap is clearer"],
      ],
    },
    interview: [
      {
        q: "How are negative numbers stored?",
        a: "In two's complement: invert the bits and add one, so `-x == ~x + 1`.",
      },
      {
        q: "Why do bit puzzles behave differently in Python?",
        a: "Integers have no fixed width. To imitate 32 bits, mask with `0xFFFFFFFF` and convert back when the top bit is set.",
      },
      {
        q: "Add two numbers without `+`.",
        a: "`a ^ b` is the sum without carries and `(a & b) << 1` the carries; repeat until there is no carry. In Python, mask to 32 bits each round, or some negative inputs never finish.",
      },
      {
        q: "What is a bitmask DP?",
        a: "A dynamic program whose state includes the set of items used, as an integer: for example the travelling salesman in O(2ⁿ · n²).",
      },
    ],
  },
};
