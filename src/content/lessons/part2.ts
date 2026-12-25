import { MIT_6006, ODS, WIKI, type Lesson } from "../lessonTypes";

export const part2: Lesson[] = [
  {
    n: 7,
    intro:
      "A matrix is a grid stored as rows of rows. Most matrix problems are about **walking the grid in the right order** without losing track of the boundaries.",
    sections: [
      {
        heading: "Layout in memory",
        body: [
          "Languages store 2-D arrays either row by row (row-major, as in C and NumPy by default) or column by column (column-major, as in Fortran). Looping along the stored direction is far more cache-friendly.",
        ],
      },
      {
        heading: "Traversal patterns",
        body: ["The main ways to walk a grid:"],
        bullets: [
          "**Row-wise** or **column-wise**: two nested loops.",
          "**Diagonals**: every cell on one diagonal shares `r − c` (or `r + c` for anti-diagonals).",
          "**Spiral**: keep four shrinking bounds (`top`, `bottom`, `left`, `right`) and peel one edge at a time.",
          "**Neighbours**: use direction arrays such as `[(0,1),(1,0),(0,-1),(-1,0)]` and check bounds before you read.",
        ],
      },
      {
        heading: "Transforms",
        body: [
          "Rotating a square matrix 90° is a transpose followed by reversing each row. Both steps work in place with O(1) extra space.",
        ],
      },
    ],
    costs: [
      { op: "Read cell [r][c]", cost: "O(1)" },
      { op: "Visit every cell", cost: "O(rows · cols)" },
      { op: "Transpose (square, in place)", cost: "O(n²)" },
    ],
    pitfalls: [
      "`[[0] * n] * m` creates m references to the **same** row. Use a list comprehension instead.",
      "Non-square grids: `len(grid)` is the number of rows and `len(grid[0])` the number of columns. Swapping them breaks non-square inputs.",
      "Spiral traversal on a single row or column reads it twice unless you re-check the bounds.",
    ],
    tryIt:
      "Try a 1×5 grid, a 5×1 grid and a 3×3 grid. Watch which edges get skipped by the `if` guards on lines 12 and 16.",
    sources: [
      WIKI("Row-_and_column-major_order", "Row- and column-major order"),
      WIKI("Matrix_(mathematics)", "Matrix (mathematics)"),
    ],
  },
  {
    n: 8,
    intro:
      "A linked list stores each item in its own node with a pointer to the next one. Splicing is **O(1)** once you're at the right spot, but there's no fast indexing.",
    sections: [
      {
        heading: "Nodes and pointers",
        body: [
          "A singly linked list node holds `val` and `next`. A doubly linked node also holds `prev`, which allows O(1) removal given only the node itself. Python has no built-in linked list, but `collections.deque` is built from blocks of linked nodes.",
        ],
      },
      {
        heading: "Pointer surgery",
        body: [
          "Most list algorithms re-wire a few pointers per step. The order of the assignments matters: save `curr.next` **before** you overwrite it, or you lose the rest of the list.",
          "A **dummy head** node removes the special case of changing the first element.",
        ],
      },
      {
        heading: "Fast and slow pointers",
        body: [
          "Advance one pointer one step and another two steps at a time. They meet inside a cycle if one exists (Floyd's algorithm), and when the fast pointer reaches the end, the slow one is at the middle.",
        ],
      },
    ],
    costs: [
      { op: "Insert or delete after a known node", cost: "O(1)" },
      { op: "Access the kth element", cost: "O(k)" },
      { op: "Search by value", cost: "O(n)" },
      { op: "Reverse", cost: "O(n) time, O(1) space" },
    ],
    pitfalls: [
      "Losing the rest of the list by overwriting `next` too early.",
      "Forgetting the empty list and the single-node list.",
      "Cycles make a naive traversal loop forever.",
    ],
    tryIt:
      "Watch the arrows flip one at a time. At every step `prev` heads the reversed part and `curr` heads the untouched part.",
    sources: [
      WIKI("Linked_list"),
      ODS,
      {
        title: "Python docs: collections.deque",
        url: "https://docs.python.org/3/library/collections.html#collections.deque",
      },
    ],
  },
  {
    n: 9,
    intro:
      "A stack only lets you touch the most recent item: **last in, first out**. That one rule fits undo, parsing, backtracking and the call stack itself.",
    sections: [
      {
        heading: "Operations",
        body: [
          "`push` adds to the top, `pop` removes from the top, and `peek` reads the top. In Python, `list.append` and `list.pop()` are both amortized O(1), so a plain list makes a fine stack.",
        ],
      },
      {
        heading: "When to reach for one",
        body: ["Common uses:"],
        bullets: [
          "**Matching** pairs: brackets, HTML tags, function calls.",
          "**Deferred work**: depth-first search, and undo history.",
          "**Monotonic stacks**: keep the stack sorted to find the next greater or smaller element in O(n).",
          "**Expression evaluation**: shunting-yard and postfix (RPN) evaluation.",
        ],
      },
      {
        heading: "The call stack",
        body: [
          "Every function call pushes a frame holding its local variables, and every return pops it. Recursion is just using this stack implicitly. That's why very deep recursion raises `RecursionError` in Python.",
        ],
      },
    ],
    costs: [
      { op: "push / pop / peek", cost: "O(1)", note: "amortized for dynamic arrays" },
      { op: "Search for a value", cost: "O(n)" },
    ],
    pitfalls: [
      "Popping from an empty stack. Check `if stack` first.",
      "Forgetting the final check: when the input ends, the stack must be empty for the brackets to balance.",
      "Using `list.pop(0)` gives you queue behaviour at O(n) per pop.",
    ],
    tryIt:
      "Enter a string with a mismatch near the end, such as `{[(a)b]}(c]`. The stack shows exactly which opener the closer was compared against.",
    sources: [
      WIKI("Stack_(abstract_data_type)", "Stack (abstract data type)"),
      WIKI("Call_stack"),
      ODS,
    ],
  },
  {
    n: 10,
    intro:
      "A queue serves items in arrival order: **first in, first out**. That fairness is what makes breadth-first search find the fewest-edge paths.",
    sections: [
      {
        heading: "Implementations",
        body: [
          "A circular buffer, a linked list or Python's `collections.deque` all give O(1) at both ends. Avoid `list.pop(0)`, which shifts every remaining element.",
        ],
      },
      {
        heading: "Breadth-first search",
        body: [
          "Start from a source, then repeatedly take the vertex at the front and enqueue its undiscovered neighbours. Vertices leave the queue in non-decreasing distance, so the first time you discover a vertex is along a shortest (fewest-edge) path.",
          "Mark vertices as discovered when you **enqueue** them, not when you dequeue them, or the same vertex can enter the queue many times.",
        ],
      },
      {
        heading: "Variants",
        body: ["Variants worth knowing:"],
        bullets: [
          "**Deque**: push and pop at both ends. 0-1 BFS uses one for edges weighted 0 or 1.",
          "**Priority queue**: serves the smallest key first rather than the oldest. See Heaps and Dijkstra.",
          "**Multi-source BFS**: enqueue several starting points at level 0.",
        ],
      },
    ],
    costs: [
      { op: "enqueue / dequeue (deque)", cost: "O(1)" },
      { op: "BFS over a graph", cost: "O(V + E)" },
    ],
    pitfalls: [
      "Marking visited on dequeue inflates the queue and can repeat work.",
      "BFS distances only mean shortest paths when every edge has the same weight.",
    ],
    tryIt:
      "Click different vertices to change the source. The level numbers spread outward in rings, and the queue never holds more than two adjacent levels at once.",
    sources: [
      WIKI("Queue_(abstract_data_type)", "Queue (abstract data type)"),
      WIKI("Breadth-first_search"),
      MIT_6006,
    ],
  },
  {
    n: 11,
    intro:
      "A recursive function solves a problem by calling itself on **smaller instances** until it reaches a case it can answer directly.",
    sections: [
      {
        heading: "Two ingredients",
        body: ["Every recursive function needs both:"],
        bullets: [
          "A **base case** that returns without recursing.",
          "A **recursive case** that makes progress towards it, so the input gets strictly smaller.",
          "Trust the recursion: assume the smaller call is correct, and only reason about how to use its answer.",
        ],
      },
      {
        heading: "Cost from recurrences",
        body: [
          "Write the cost as a recurrence, then solve it. Tower of Hanoi gives T(n) = 2T(n−1) + 1, which is 2ⁿ − 1 moves. Merge sort gives T(n) = 2T(n/2) + n, which is O(n log n).",
          "The space used is the maximum **depth** of the call stack, not the total number of calls.",
        ],
      },
      {
        heading: "Recursion versus iteration",
        body: [
          "Any recursion can be turned into a loop with an explicit stack. Python doesn't optimise tail calls, so very deep recursion (over about 1000 levels by default) should be rewritten that way.",
        ],
      },
    ],
    costs: [
      { op: "Hanoi with n disks", cost: "2ⁿ − 1 moves" },
      { op: "Naive Fibonacci", cost: "O(φⁿ)", note: "fix it with memoization" },
      { op: "Call stack space", cost: "O(depth)" },
    ],
    pitfalls: [
      "A missing or unreachable base case means infinite recursion and a `RecursionError`.",
      "Recomputing the same subproblems again and again. That is the gateway to dynamic programming.",
      "Mutable default arguments (`def f(x, seen=[])`) are shared between calls.",
    ],
    tryIt:
      "Run Hanoi with 3 disks and follow the call stack. The biggest disk moves exactly once, halfway through.",
    sources: [
      WIKI("Recursion_(computer_science)", "Recursion (computer science)"),
      WIKI("Tower_of_Hanoi"),
      MIT_6006,
    ],
  },
  {
    n: 12,
    intro:
      "Dynamic programming is recursion that **remembers**. When the same subproblems keep coming up, solve each one once and store the answer.",
    sections: [
      {
        heading: "When DP applies",
        body: ["Two properties must hold:"],
        bullets: [
          "**Optimal substructure**: the best answer is built from the best answers to subproblems.",
          "**Overlapping subproblems**: a naive recursion would solve the same subproblem many times.",
        ],
      },
      {
        heading: "Top-down or bottom-up",
        body: [
          "**Memoization** keeps the recursive code and caches results (`functools.cache`). **Tabulation** fills a table in an order where each entry's dependencies are already done.",
          "Either way, the design steps are the same: define the state, write the transition, set the base cases, and say where the answer lives.",
        ],
      },
      {
        heading: "Reading the table",
        body: [
          "In longest common subsequence (LCS), `dp[i][j]` is the answer for the first `i` letters of `a` and the first `j` letters of `b`. Each cell looks at most three neighbours, so the table costs O(m·n). Walking back from the corner rebuilds an actual subsequence, not just its length.",
        ],
      },
    ],
    costs: [
      { op: "LCS / edit distance", cost: "O(m · n)" },
      { op: "0/1 knapsack", cost: "O(n · capacity)", note: "pseudo-polynomial" },
      { op: "Space with a rolling row", cost: "O(n)", note: "when you only need the value" },
    ],
    pitfalls: [
      "A state that's missing information gives wrong answers. One with too much blows up the table.",
      "Filling the table in the wrong order reads entries that haven't been computed yet.",
      "Off-by-one between string indices and table indices. That's why the table has an extra empty row and column.",
    ],
    tryIt:
      "Watch which neighbours light up for each cell: the diagonal on a match, up and left otherwise. The green path at the end spells out one LCS.",
    sources: [WIKI("Dynamic_programming"), WIKI("Longest_common_subsequence"), MIT_6006],
  },
];
