import type { LessonDepth } from "./lessonTypes";

export const depth7to12: Record<number, LessonDepth> = {
  7: {
    how: [
      "**Spot it:** rows and columns, a board, an image, or a map you move around in.",
      "**Address cells as `(row, column)`.** Stored row by row, cell `(r, c)` of a grid with `w` columns is element `r * w + c`.",
      "**Neighbours:** loop over the four offsets and check the bounds in one place.",
      "**Lines:** cells on one diagonal share `r - c`, on the other `r + c`. A 3 × 3 box is `(r // 3, c // 3)`.",
      "**In place:** to avoid a second grid, encode extra state in the cells, use the first row and column as markers, or build the change from swaps.",
    ],
    example: {
      title: "zeroing rows and columns with no extra grid",
      steps: [
        "Task: if a cell is 0, set its whole row and column to 0.",
        "Writing zeros immediately would spread: a zero you wrote looks like an original one.",
        "First remember whether row 0 and column 0 themselves contain a zero.",
        "For every other zero at `(r, c)`, mark `grid[r][0] = 0` and `grid[0][c] = 0`.",
        "Zero the cells whose row or column is marked, then row 0 and column 0 if they needed it. O(1) extra space.",
      ],
    },
    compare: {
      columns: ["Task", "Technique", "Cost"],
      rows: [
        [
          "Find a value, rows and columns sorted",
          "start at the top-right corner and step left or down",
          "O(rows + columns)",
        ],
        [
          "Rows sorted, each starting after the last",
          "binary search on index `r * w + c`",
          "O(log(rows · columns))",
        ],
        ["Connected regions", "DFS or BFS over neighbours", "O(rows · columns)"],
        ["Many rectangle sums", "2D prefix sums", "O(1) per query after O(rows · columns)"],
        ["Best path moving right or down", "dynamic programming", "O(rows · columns)"],
      ],
    },
    interview: [
      {
        q: "What is wrong with `[[0] * 3] * 3` in Python?",
        a: "It makes three references to one row, so changing one cell changes a whole column. Use `[[0] * 3 for _ in range(3)]`.",
      },
      {
        q: "Why can traversing by columns be slower than by rows?",
        a: "In languages with contiguous row-major arrays, walking along a row reads neighbouring memory; jumping between rows misses the cache far more often.",
      },
      {
        q: "How do you get a sum of any rectangle quickly?",
        a: "With `p[r][c]` the sum above and left, a rectangle is `p[r2][c2] - p[r1][c2] - p[r2][c1] + p[r1][c1]`.",
      },
      {
        q: "Recursive DFS on a large grid fails. Why?",
        a: "The depth can reach the number of cells and exceed the recursion limit. Use an explicit stack or BFS.",
      },
    ],
  },
  8: {
    how: [
      "**Spot it:** the input is a linked list, or you need cheap insertion and removal at positions you already hold.",
      "**Draw three nodes** and write the assignments in an order that never loses a pointer you still need.",
      "**Use a dummy head** when the real head may change; it removes the special case.",
      "**Slow and fast pointers** find the middle, detect a cycle, and find where it starts.",
      "**Fixed gap pointers** find the n-th node from the end in one pass.",
    ],
    example: {
      title: "finding where a cycle begins",
      steps: [
        "List `1 → 2 → 3 → 4 → 5`, with 5 pointing back to 3.",
        "Move `slow` one step and `fast` two from the head: (2, 3), (3, 5), (4, 4). They meet at 4, so there is a cycle.",
        "Put one pointer back on the head and move both one step at a time.",
        "(1, 4) → (2, 5) → (3, 3): they meet at 3, the start of the cycle.",
        "It works because the distance walked by the slow pointer is a whole number of cycle lengths.",
      ],
    },
    compare: {
      columns: ["Operation", "Array", "Linked list"],
      rows: [
        ["Read the i-th item", "O(1)", "O(i)"],
        ["Insert or delete at the front", "O(n)", "O(1)"],
        ["Insert after a known position", "O(n)", "O(1)"],
        ["Append at the end", "amortized O(1)", "O(1) with a tail pointer"],
        ["Memory and locality", "compact, cache friendly", "a pointer per node, scattered"],
      ],
    },
    interview: [
      {
        q: "How would you build an LRU cache?",
        a: "A dictionary from key to node, plus a doubly linked list in order of use. Lookup, move to front and evict from the back are all O(1).",
      },
      {
        q: "Delete a node given only that node.",
        a: "Copy the next node's value into it and unlink the next one. It cannot work for the tail.",
      },
      {
        q: "Find where two lists join.",
        a: "Walk two pointers; when one ends, restart it at the other list's head. They travel equal distances and meet at the join, or both reach the end.",
      },
      {
        q: "Sort a linked list in O(n log n).",
        a: "Merge sort: split at the middle, sort both halves, merge by relinking. No random access is needed.",
      },
    ],
  },
  9: {
    how: [
      "**Spot it:** things that close in the reverse order they opened (brackets, calls, tags), or “the next or previous greater or smaller element”.",
      "**Matching:** push what opens; on a closer, the top must be its partner; at the end the stack must be empty.",
      "**Monotonic stack:** keep values in one order; a new value pops those it beats, and each popped one has just found its answer.",
      "**Expression evaluation:** push numbers; an operator takes the top two, and order matters for `-` and `/`.",
      "**Replace recursion:** push the work still to be done, which is what the call stack does for you.",
    ],
    example: {
      title: "evaluating `3 4 + 2 *`",
      steps: [
        "Read 3: push. Stack `[3]`.",
        "Read 4: push. Stack `[3, 4]`.",
        "Read `+`: pop 4, then 3, push 7. Stack `[7]`.",
        "Read 2: push. Stack `[7, 2]`.",
        "Read `*`: pop 2 and 7, push 14. One value left: the result.",
      ],
    },
    compare: {
      columns: ["Stack holds", "Solves", "Pop when"],
      rows: [
        ["opening brackets", "validity and matching", "a closer arrives"],
        ["decreasing values", "next greater element", "a larger value arrives"],
        ["increasing values", "next smaller element, histogram area", "a smaller value arrives"],
        ["operands", "postfix evaluation", "an operator arrives"],
        ["value with the minimum so far", "a stack with O(1) minimum", "normal pop"],
      ],
    },
    interview: [
      {
        q: "Why is a monotonic stack O(n) despite the inner loop?",
        a: "Each element is pushed once and popped at most once, so the loop runs at most `n` times in total.",
      },
      {
        q: "How do you get the minimum of a stack in O(1)?",
        a: "Store with each entry the minimum of everything at or below it, or keep a second stack of minima.",
      },
      {
        q: "Which Python type should be the stack?",
        a: "A list: `append` and `pop` at the end are amortized O(1). Removing from the front is O(n).",
      },
      {
        q: "Make a queue from two stacks.",
        a: "Push onto an inbox; to remove, pop from an outbox, refilling it from the inbox when empty. Each item moves once, so operations are amortized O(1).",
      },
    ],
  },
  10: {
    how: [
      "**Spot it:** first come, first served; processing **level by level**; shortest path when every step costs the same.",
      "**BFS:** queue the start, mark it seen, then repeatedly take the front and queue its unseen neighbours.",
      "**Levels:** read `len(queue)` before the inner loop to handle one distance at a time.",
      "**Several sources:** put them all in the queue at the start.",
      "**Deque:** items at both ends can be added and removed in O(1), which gives sliding window maximum.",
    ],
    example: {
      title: "shortest way from 0000 to 0102 on a lock",
      steps: [
        "Each state is four digits; one move turns one wheel by one, giving 8 neighbours.",
        "Level 0 is `0000`. Level 1 holds `1000`, `9000`, `0100`, …",
        "Because every state at distance `d` leaves the queue before any at `d + 1`, the first time a state appears is by a shortest route.",
        "`0102` is one turn of the second wheel and two of the fourth: it first appears at level 3.",
        "Forbidden states are simply marked as seen from the start.",
      ],
    },
    compare: {
      columns: ["Structure", "Order out", "Python"],
      rows: [
        ["queue", "first in, first out", "`collections.deque`"],
        ["stack", "last in, first out", "`list`"],
        ["deque", "either end", "`collections.deque`"],
        ["priority queue", "smallest first", "`heapq` on a list"],
        ["circular buffer", "FIFO in fixed space", "`deque(maxlen=k)` or array with a head index"],
      ],
    },
    interview: [
      {
        q: "Why not `list.pop(0)`?",
        a: "It shifts every remaining item, O(n). `deque.popleft()` is O(1).",
      },
      {
        q: "BFS or DFS for a shortest path?",
        a: "BFS, when every edge costs the same. With differing non-negative weights use Dijkstra, which replaces the queue with a priority queue.",
      },
      {
        q: "What does two-directional BFS gain?",
        a: "Searching from both ends explores about two searches of half the depth, far smaller than one of full depth when the branching is large.",
      },
      {
        q: "When should a node be marked as seen?",
        a: "When it is added to the queue. Marking on removal lets the same node be queued many times.",
      },
    ],
  },
  11: {
    how: [
      "**Spot it:** the input contains smaller copies of itself (trees, nested structures), or a choice leaves a smaller version of the same problem.",
      "**Write the contract:** say in one sentence what `f(x)` returns. Then trust it for smaller inputs.",
      "**Base case first:** the smallest input, answered without recursing. Every path must reach it.",
      "**Combine:** state how the answer is built from the smaller answers.",
      "**Cost:** count the calls (branches to the power of depth, unless repeated ones are cached) and the depth, which is stack memory.",
    ],
    example: {
      title: "moving 3 discs in the Towers of Hanoi",
      steps: [
        "Contract: `move(n, from, to, spare)` moves the top `n` discs, never putting a larger one on a smaller.",
        "Move 2 discs from A to B, using C.",
        "Move the largest disc from A to C.",
        "Move 2 discs from B to C, using A.",
        "`T(n) = 2T(n-1) + 1`, so 7 moves for 3 discs and `2ⁿ - 1` in general.",
      ],
    },
    compare: {
      columns: ["Shape", "Recurrence", "Example"],
      rows: [
        ["one call on n − 1", "O(n)", "list length, factorial"],
        ["one call on n / 2", "O(log n)", "binary search, fast power"],
        ["two calls on n / 2 plus linear work", "O(n log n)", "merge sort"],
        ["two calls on n − 1", "O(2ⁿ)", "Hanoi, all subsets"],
        ["overlapping calls, cached", "distinct inputs × work each", "Fibonacci with memoisation"],
      ],
    },
    interview: [
      {
        q: "What happens when recursion is too deep in Python?",
        a: "A `RecursionError` at about 1 000 frames by default. Rewrite with a loop or an explicit stack rather than only raising the limit.",
      },
      {
        q: "Does Python optimise tail calls?",
        a: "No. A tail-recursive function still uses one frame per call.",
      },
      {
        q: "Recursion or iteration?",
        a: "Recursion for tree-shaped problems where it mirrors the structure; iteration for a simple linear walk, which needs no stack.",
      },
      {
        q: "How do you turn a recursive DFS into a loop?",
        a: "Keep your own stack of what remains. For post-order work, push each node twice or keep a visited flag.",
      },
    ],
  },
  12: {
    how: [
      "**Spot it:** count the ways, find the best, or decide whether it is possible, over choices that leave **the same smaller problems** again and again.",
      "**State:** the few values that fully describe what remains, such as a position, an amount or two positions.",
      "**Transition:** the choices from a state, and the states they lead to.",
      "**Base cases** and the order: memoise the recursion, or fill a table so that every entry needed already exists.",
      "**Shrink memory** when a row depends only on the previous one or two.",
    ],
    example: {
      title: "house robber",
      steps: [
        "Houses hold `[2, 7, 9, 3, 1]` and neighbours cannot both be taken.",
        "State: `best[i]`, the most from the first `i` houses.",
        "Transition: skip house `i` (`best[i-1]`) or take it (`best[i-2] + value`).",
        "The table goes 2, 7, 11, 11, 12.",
        "Only the last two entries are ever read, so two variables are enough.",
      ],
    },
    compare: {
      columns: ["Family", "State", "Typical problems"],
      rows: [
        ["Linear", "position", "stairs, house robber"],
        ["Knapsack", "item and capacity or amount", "coin change, subset sum"],
        ["Two sequences", "position in each", "edit distance, common subsequence"],
        ["Grid", "row and column", "path counts and costs"],
        ["Interval", "left and right ends", "matrix chain, burst balloons"],
      ],
    },
    interview: [
      {
        q: "Memoisation or a table?",
        a: "Memoisation follows the recursion and computes only reachable states. A table avoids recursion depth and makes it easier to reduce memory.",
      },
      {
        q: "How is this different from divide and conquer?",
        a: "Divide and conquer splits into separate parts; dynamic programming's parts overlap, so caching them pays off.",
      },
      {
        q: "When is greedy enough?",
        a: "When a local choice can be shown never to hurt, usually by an exchange argument. Coin change with arbitrary coins shows it often is not.",
      },
      {
        q: "Is O(amount · coins) polynomial?",
        a: "It is pseudo-polynomial: linear in the value of the amount, which is exponential in the number of bits used to write it.",
      },
    ],
  },
};
