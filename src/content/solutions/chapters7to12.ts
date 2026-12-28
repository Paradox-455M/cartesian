import type { DsaSolution } from "./types";

export const chapters7to12: DsaSolution[] = [
  {
    chapter: 7,
    slug: "spiral-matrix",
    prompt:
      "Return all the values of a grid in **spiral order**: along the top, down the right side, back along the bottom, up the left, and inwards.",
    constraints: ["1 ≤ rows, columns ≤ 10", "The grid need not be square."],
    call: "spiral",
    params: ["matrix"],
    cases: [
      {
        args: [
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
          ],
        ],
        want: [1, 2, 3, 6, 9, 8, 7, 4, 5],
      },
      { args: [[[1, 2, 3, 4]]], want: [1, 2, 3, 4] },
      { args: [[[1], [2], [3]]], want: [1, 2, 3] },
    ],
    spot: [
      "A traversal with a fixed shape: no clever algorithm, only **careful boundaries**.",
      "Each lap leaves a smaller rectangle, so describe the unvisited part with four numbers and shrink them.",
    ],
    approaches: [
      {
        name: "Walk and turn, marking visited cells",
        idea: "Move forward; turn right whenever the next cell is outside the grid or already taken. Easy to get right, at the price of a second grid.",
        code: `def spiral(matrix):
    rows, cols = len(matrix), len(matrix[0])
    seen = [[False] * cols for _ in range(rows)]
    r, c, dr, dc = 0, 0, 0, 1
    out = []
    for _ in range(rows * cols):
        out.append(matrix[r][c])
        seen[r][c] = True
        nr, nc = r + dr, c + dc
        if not (0 <= nr < rows and 0 <= nc < cols) or seen[nr][nc]:
            dr, dc = dc, -dr
            nr, nc = r + dr, c + dc
        r, c = nr, nc
    return out`,
        time: "O(rows · columns)",
        space: "O(rows · columns)",
      },
      {
        name: "Shrink four boundaries",
        idea: "Take the top row and move `top` down, take the right column and move `right` in, and so on. Before the bottom row and left column, check that anything is left, or a single row is read twice.",
        code: `def spiral(matrix):
    top, bottom = 0, len(matrix) - 1
    left, right = 0, len(matrix[0]) - 1
    out = []
    while top <= bottom and left <= right:
        out += matrix[top][left : right + 1]
        top += 1
        for r in range(top, bottom + 1):
            out.append(matrix[r][right])
        right -= 1
        if top <= bottom:
            for c in range(right, left - 1, -1):
                out.append(matrix[bottom][c])
            bottom -= 1
        if left <= right:
            for r in range(bottom, top - 1, -1):
                out.append(matrix[r][left])
            left += 1
    return out`,
        time: "O(rows · columns)",
        space: "O(1) besides the answer",
      },
    ],
    edgeCases: [
      "A single row or a single column: the two inner checks are there for these.",
      "A wide grid ends with a row in the middle, a tall one with a column.",
    ],
    followUps: [
      {
        q: "Fill an `n × n` grid with 1 to n² in spiral order.",
        a: "The same four boundaries, writing a counter instead of reading.",
      },
      {
        q: "Give the k-th value without walking all of them.",
        a: "Skip whole rings: each ring's length is known from its size, so subtract until `k` falls inside one, then step along its sides.",
      },
    ],
  },
  {
    chapter: 7,
    slug: "rotate-image",
    prompt: "Rotate a square grid **90° clockwise**, changing it in place. Return the same grid.",
    constraints: [
      "1 ≤ n ≤ 20",
      "The grid is n × n.",
      "Do not build a second grid in the best answer.",
    ],
    call: "rotate",
    params: ["matrix"],
    cases: [
      {
        args: [
          [
            [1, 2],
            [3, 4],
          ],
        ],
        want: [
          [3, 1],
          [4, 2],
        ],
      },
      {
        args: [
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
          ],
        ],
        want: [
          [7, 4, 1],
          [8, 5, 2],
          [9, 6, 3],
        ],
      },
    ],
    spot: [
      "“In place” on a grid: look for a way to build the change from **swaps**.",
      "Work out where one cell goes: `(r, c)` moves to `(c, n - 1 - r)`. Following it four times returns to the start.",
    ],
    approaches: [
      {
        name: "Build a new grid",
        idea: "Read each column from bottom to top to make each new row, then copy the result back.",
        code: `def rotate(matrix):
    turned = [list(column) for column in zip(*matrix[::-1])]
    matrix[:] = turned
    return matrix`,
        time: "O(n²)",
        space: "O(n²)",
      },
      {
        name: "Move four cells at a time",
        idea: "Each cell belongs to a cycle of four. Rotate each cycle once by visiting one quarter of the grid: `n // 2` rows and `(n + 1) // 2` columns.",
        code: `def rotate(matrix):
    n = len(matrix)
    for r in range(n // 2):
        for c in range((n + 1) // 2):
            a, b = n - 1 - r, n - 1 - c
            matrix[r][c], matrix[c][a], matrix[a][b], matrix[b][r] = (
                matrix[b][r],
                matrix[r][c],
                matrix[c][a],
                matrix[a][b],
            )
    return matrix`,
        time: "O(n²)",
        space: "O(1)",
      },
      {
        name: "Transpose, then mirror each row",
        idea: "Swapping across the diagonal and then reversing every row gives the same turn, with much less index arithmetic to get wrong.",
        code: `def rotate(matrix):
    n = len(matrix)
    for r in range(n):
        for c in range(r + 1, n):
            matrix[r][c], matrix[c][r] = matrix[c][r], matrix[r][c]
    for row in matrix:
        row.reverse()
    return matrix`,
        time: "O(n²)",
        space: "O(1)",
      },
    ],
    edgeCases: [
      "A 1 × 1 grid does not change.",
      "For odd `n` the centre cell stays put.",
      "Transpose only above the diagonal, or every swap is undone.",
    ],
    followUps: [
      {
        q: "Rotate anticlockwise.",
        a: "Transpose, then reverse the order of the rows (or mirror first, then transpose).",
      },
      { q: "Rotate by 180°.", a: "Reverse the order of the rows and reverse each row." },
    ],
  },
  {
    chapter: 8,
    slug: "reverse-linked-list",
    prompt: "Reverse a singly linked list and return its new head. Lists are shown here as arrays.",
    constraints: ["0 ≤ nodes ≤ 5 000", "A node has `val` and `next`."],
    call: "reverse",
    params: ["head"],
    cases: [
      { args: [[1, 2, 3, 4]], want: [4, 3, 2, 1] },
      { args: [[]], want: [] },
    ],
    spot: [
      "Pointer rewiring: the only difficulty is **not losing the rest of the list** while turning a link around.",
      "It is a building block in reordering, palindrome checks and reversing in groups, so know it by heart.",
    ],
    approaches: [
      {
        name: "Copy values out and write them back",
        idea: "Collect the values, then assign them in reverse. It works, but it moves data instead of links, which an interviewer usually rules out.",
        code: `def reverse(head):
    values = []
    node = head
    while node:
        values.append(node.val)
        node = node.next
    node = head
    while node:
        node.val = values.pop()
        node = node.next
    return head`,
        time: "O(n)",
        space: "O(n)",
      },
      {
        name: "Recursion",
        idea: "Reverse everything after the head, then make the node that used to follow the head point back to it. Neat, but the call stack is as deep as the list, and Python's default limit is about 1 000.",
        code: `def reverse(head):
    if not head or not head.next:
        return head
    new_head = reverse(head.next)
    head.next.next = head
    head.next = None
    return new_head`,
        time: "O(n)",
        space: "O(n) call stack",
      },
      {
        name: "Three pointers",
        idea: "Save `next`, point the current node backwards, then step both pointers. `previous` ends on the new head.",
        code: `def reverse(head):
    previous = None
    while head:
        following = head.next
        head.next = previous
        previous, head = head, following
    return previous`,
        time: "O(n)",
        space: "O(1)",
      },
    ],
    edgeCases: [
      "Empty list and single node are returned as they are.",
      "Forgetting `head.next = None` in the recursive version leaves a two-node cycle.",
    ],
    followUps: [
      {
        q: "Reverse only positions `m` to `n`.",
        a: "Stop at the node before `m`, then repeatedly move the node after the segment's first to the front of the segment, `n - m` times.",
      },
      {
        q: "Check whether a list is a palindrome in O(1) space.",
        a: "Find the middle with slow and fast pointers, reverse the second half, compare, and reverse it back.",
      },
    ],
  },
  {
    chapter: 8,
    slug: "remove-nth-node-from-end-of-list",
    prompt:
      "Delete the `n`-th node **counting from the end** of a linked list and return the head.",
    constraints: ["1 ≤ nodes ≤ 30", "1 ≤ n ≤ number of nodes", "A node has `val` and `next`."],
    call: "remove_nth",
    params: ["head", "n"],
    cases: [
      { args: [[1, 2, 3, 4, 5], 2], want: [1, 2, 3, 5] },
      { args: [[7], 1], want: [] },
      { args: [[1, 2], 2], want: [2] },
    ],
    spot: [
      "“From the end” in a list you can only walk forwards: keep **two pointers a fixed distance apart**.",
      "Deleting needs the node *before* the target, and the target may be the head: add a **dummy node** in front.",
    ],
    approaches: [
      {
        name: "Count, then walk again",
        idea: "Find the length, then stop at the node before position `length - n`.",
        code: `def remove_nth(head, n):
    length, node = 0, head
    while node:
        length, node = length + 1, node.next
    if n == length:
        return head.next
    node = head
    for _ in range(length - n - 1):
        node = node.next
    node.next = node.next.next
    return head`,
        time: "O(length), two passes",
        space: "O(1)",
      },
      {
        name: "Two pointers, one pass",
        idea: "Start both at a dummy. Move `fast` ahead `n` steps, then move both until `fast` is on the last node: `slow` is now just before the target.",
        code: `def remove_nth(head, n):
    dummy = ListNode(0, head)
    slow = fast = dummy
    for _ in range(n):
        fast = fast.next
    while fast.next:
        slow, fast = slow.next, fast.next
    slow.next = slow.next.next
    return dummy.next`,
        time: "O(length), one pass",
        space: "O(1)",
      },
    ],
    edgeCases: [
      "Removing the head: the dummy node makes it an ordinary case.",
      "A one-node list becomes empty.",
    ],
    followUps: [
      {
        q: "Find the middle node in one pass.",
        a: "Move one pointer one step and another two; when the fast one runs out, the slow one is in the middle.",
      },
      {
        q: "Is one pass really faster than two?",
        a: "Both follow about the same number of links. The point is that it works when the list can be read only once.",
      },
    ],
  },
  {
    chapter: 9,
    slug: "daily-temperatures",
    prompt:
      "For each day, say **how many days you wait** for a warmer one. Write 0 if it never comes.",
    constraints: ["1 ≤ days ≤ 100 000", "30 ≤ temperature ≤ 100"],
    call: "warmer",
    params: ["temps"],
    cases: [
      { args: [[70, 68, 65, 72, 71, 76]], want: [3, 2, 1, 2, 1, 0] },
      { args: [[50, 50, 50]], want: [0, 0, 0] },
    ],
    spot: [
      "“The **next greater** element to the right” is the signature of a **monotonic stack**.",
      "Days still waiting for an answer are resolved in reverse order of arrival: the most recent, coolest one first. That is last in, first out.",
    ],
    approaches: [
      {
        name: "Look ahead from each day",
        idea: "Scan forward until a warmer temperature appears.",
        code: `def warmer(temps):
    out = [0] * len(temps)
    for i, t in enumerate(temps):
        for j in range(i + 1, len(temps)):
            if temps[j] > t:
                out[i] = j - i
                break
    return out`,
        time: "O(n²)",
        space: "O(1) besides the answer",
      },
      {
        name: "Stack of days still waiting",
        idea: "The stack holds positions whose temperatures never rise from bottom to top. A warmer day pops everyone it beats and gives them their answer. Each day is pushed once and popped at most once.",
        code: `def warmer(temps):
    out = [0] * len(temps)
    waiting = []
    for i, t in enumerate(temps):
        while waiting and temps[waiting[-1]] < t:
            day = waiting.pop()
            out[day] = i - day
        waiting.append(i)
    return out`,
        time: "O(n)",
        space: "O(n)",
      },
    ],
    edgeCases: [
      "Equal temperatures do not count as warmer: pop only on `<`.",
      "Days left on the stack keep their 0.",
    ],
    followUps: [
      {
        q: "Find the next warmer day going round in a circle.",
        a: "Walk the list twice (index `i % n`), pushing only during the first pass.",
      },
      {
        q: "Can you use O(1) extra space?",
        a: "Yes: fill the answer from right to left and jump forward using answers already computed, stopping when a jump finds 0.",
      },
    ],
  },
  {
    chapter: 9,
    slug: "largest-rectangle-in-histogram",
    prompt:
      "Bars of width 1 stand side by side. Find the area of the **largest rectangle** that fits under them.",
    constraints: ["1 ≤ bars ≤ 100 000", "0 ≤ height ≤ 10 000"],
    call: "largest",
    params: ["heights"],
    cases: [
      { args: [[2, 4, 5, 1, 3]], want: 8, note: "Height 4 across two bars." },
      { args: [[3, 3, 3]], want: 9 },
      { args: [[0]], want: 0 },
    ],
    spot: [
      "Every best rectangle is as tall as **some bar** in it, and stretches until a shorter bar on each side.",
      "So the question is “nearest smaller element on the left and right”, which a **monotonic stack** answers in one pass.",
    ],
    approaches: [
      {
        name: "Every left and right edge",
        idea: "Extend from each starting bar, keeping the lowest height seen.",
        code: `def largest(heights):
    best = 0
    for i in range(len(heights)):
        lowest = heights[i]
        for j in range(i, len(heights)):
            lowest = min(lowest, heights[j])
            best = max(best, lowest * (j - i + 1))
    return best`,
        time: "O(n²)",
        space: "O(1)",
      },
      {
        name: "Stack of rising bars",
        idea: "Keep bars in rising order. A lower bar ends every taller one: its right edge is here, and its left edge is the bar below it in the stack. A final bar of height 0 empties the stack.",
        code: `def largest(heights):
    best = 0
    stack = []
    for i, h in enumerate(heights + [0]):
        while stack and heights[stack[-1]] >= h:
            height = heights[stack.pop()]
            left = stack[-1] + 1 if stack else 0
            best = max(best, height * (i - left))
        stack.append(i)
    return best`,
        time: "O(n)",
        space: "O(n)",
      },
    ],
    edgeCases: [
      "Equal heights: popping on `>=` computes a short width for the first, but the last of them gets the full width.",
      "Heights rising to the end are handled by the added 0.",
    ],
    followUps: [
      {
        q: "Largest rectangle of 1s in a binary grid.",
        a: "For each row, make a histogram of consecutive 1s ending there and run this on it: O(rows · columns).",
      },
      {
        q: "How is this different from trapping rain water?",
        a: "Water is bounded by taller bars on both sides; a rectangle is bounded by shorter ones. Both can use a stack, with the comparison turned round.",
      },
    ],
  },
  {
    chapter: 10,
    slug: "rotting-oranges",
    prompt:
      "A grid holds empty cells (0), fresh oranges (1) and rotten ones (2). Each minute, fresh oranges next to a rotten one (up, down, left, right) rot. Return the minutes until none is fresh, or −1 if some never rots.",
    constraints: ["1 ≤ rows, columns ≤ 10", "Each cell is 0, 1 or 2."],
    call: "minutes",
    params: ["grid"],
    cases: [
      {
        args: [
          [
            [2, 1, 1],
            [1, 1, 0],
            [0, 1, 1],
          ],
        ],
        want: 4,
      },
      { args: [[[2, 0, 1]]], want: -1 },
      { args: [[[0, 2]]], want: 0 },
    ],
    spot: [
      "Something spreads **one step per unit of time** from several places at once: **multi-source breadth-first search**.",
      "The answer is the distance from the furthest fresh cell to its nearest rotten one.",
    ],
    approaches: [
      {
        name: "Simulate minute by minute",
        idea: "Each minute, scan the whole grid for fresh oranges beside a rotten one, then rot them together. Stop when nothing changes.",
        code: `def minutes(grid):
    rows, cols = len(grid), len(grid[0])
    time = 0
    while True:
        turning = []
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] != 1:
                    continue
                for x, y in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if 0 <= x < rows and 0 <= y < cols and grid[x][y] == 2:
                        turning.append((r, c))
                        break
        if not turning:
            break
        for r, c in turning:
            grid[r][c] = 2
        time += 1
    return -1 if any(1 in row for row in grid) else time`,
        time: "O((rows · columns)²)",
        space: "O(rows · columns)",
      },
      {
        name: "Breadth-first search from all rotten oranges",
        idea: "Put every rotten orange in the queue first. Process the queue one level at a time: each level is one minute, and each cell is visited once.",
        code: `from collections import deque

def minutes(grid):
    rows, cols = len(grid), len(grid[0])
    queue = deque()
    fresh = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 2:
                queue.append((r, c))
            elif grid[r][c] == 1:
                fresh += 1
    time = 0
    while queue and fresh:
        time += 1
        for _ in range(len(queue)):
            r, c = queue.popleft()
            for x, y in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= x < rows and 0 <= y < cols and grid[x][y] == 1:
                    grid[x][y] = 2
                    fresh -= 1
                    queue.append((x, y))
    return -1 if fresh else time`,
        time: "O(rows · columns)",
        space: "O(rows · columns)",
      },
    ],
    edgeCases: [
      "No fresh oranges at the start: 0 minutes, even with nothing rotten.",
      "Fresh oranges and no rotten one: −1.",
      "Mark a cell rotten when it is **queued**, not when it is taken out, or it is queued twice.",
    ],
    followUps: [
      {
        q: "Why not depth-first search?",
        a: "Depth-first follows one path to its end, so the first time it reaches a cell is not necessarily the shortest.",
      },
      {
        q: "Distance from every cell to the nearest zero.",
        a: "The same idea: queue every zero at distance 0 and expand outwards.",
      },
    ],
  },
  {
    chapter: 10,
    slug: "sliding-window-maximum",
    prompt:
      "A window of `k` values slides along the list one step at a time. Return the **maximum** in each position.",
    constraints: ["1 ≤ k ≤ length ≤ 100 000", "−10 000 ≤ value ≤ 10 000"],
    call: "window_max",
    params: ["nums", "k"],
    cases: [
      { args: [[4, 2, 6, 1, 3, 5], 3], want: [6, 6, 6, 5] },
      { args: [[9, 8], 1], want: [9, 8] },
    ],
    spot: [
      "A **maximum over a moving window**: removing the value that leaves is the hard part.",
      "A value that is smaller than a newer one can never be the maximum again, so drop it at once. What remains is a **decreasing deque**.",
    ],
    approaches: [
      {
        name: "Recompute each window",
        idea: "Take the maximum of every slice.",
        code: `def window_max(nums, k):
    return [max(nums[i : i + k]) for i in range(len(nums) - k + 1)]`,
        time: "O(n · k)",
        space: "O(k)",
      },
      {
        name: "Heap with lazy removal",
        idea: "Keep `(-value, position)` in a heap. The top may belong to a position that has left the window: discard it only when it surfaces.",
        code: `import heapq

def window_max(nums, k):
    heap, out = [], []
    for i, x in enumerate(nums):
        heapq.heappush(heap, (-x, i))
        while heap[0][1] <= i - k:
            heapq.heappop(heap)
        if i >= k - 1:
            out.append(-heap[0][0])
    return out`,
        time: "O(n log n)",
        space: "O(n)",
      },
      {
        name: "Decreasing deque",
        idea: "Positions in the deque have falling values. Remove smaller ones from the back before adding, and the expired one from the front. The front is the maximum.",
        code: `from collections import deque

def window_max(nums, k):
    window, out = deque(), []
    for i, x in enumerate(nums):
        while window and nums[window[-1]] <= x:
            window.pop()
        window.append(i)
        if window[0] <= i - k:
            window.popleft()
        if i >= k - 1:
            out.append(nums[window[0]])
    return out`,
        time: "O(n)",
        space: "O(k)",
      },
    ],
    edgeCases: ["`k = 1` returns the list itself.", "`k` equal to the length returns one value."],
    followUps: [
      {
        q: "Minimum instead of maximum?",
        a: "Keep the deque increasing: remove larger values from the back.",
      },
      {
        q: "Longest window where max − min is at most `limit`.",
        a: "Keep one deque for the maximum and one for the minimum, and move the left edge while their difference is too large.",
      },
    ],
  },
  {
    chapter: 11,
    slug: "powx-n",
    prompt:
      "Compute `x` raised to the integer power `n` without using the built-in power operator.",
    constraints: [
      "−100 < x < 100",
      "n is a 32-bit integer and may be negative.",
      "If n < 0 then x is not 0.",
    ],
    call: "power",
    params: ["x", "n"],
    cases: [
      { args: [2, 10], want: 1024 },
      { args: [2, -2], want: 0.25 },
      { args: [5, 0], want: 1 },
    ],
    spot: [
      "The problem of size `n` is solved by **one** problem of size `n / 2`, used twice: divide and conquer with a single recursive call.",
      "`n` can be about two billion, so one multiplication per step is too slow.",
    ],
    approaches: [
      {
        name: "Multiply n times",
        idea: "The definition. Fine for small `n`, hopeless for two billion.",
        code: `def power(x, n):
    result = 1.0
    for _ in range(abs(n)):
        result *= x
    return 1 / result if n < 0 else result`,
        time: "O(|n|)",
        space: "O(1)",
      },
      {
        name: "Recursive halving",
        idea: "`x^n` is `(x^(n//2))²`, times `x` once more if `n` is odd. Compute the half **once** and square it; calling twice would make it linear again.",
        code: `def power(x, n):
    if n < 0:
        return 1 / power(x, -n)
    if n == 0:
        return 1.0
    half = power(x, n // 2)
    return half * half * (x if n % 2 else 1)`,
        time: "O(log |n|)",
        space: "O(log |n|) call stack",
      },
      {
        name: "Iterative, bit by bit",
        idea: "Write `n` in binary. Square `x` at every step and multiply it into the result when that bit is 1.",
        code: `def power(x, n):
    if n < 0:
        x, n = 1 / x, -n
    result = 1.0
    while n:
        if n & 1:
            result *= x
        x *= x
        n >>= 1
    return result`,
        time: "O(log |n|)",
        space: "O(1)",
      },
    ],
    edgeCases: [
      "`n = 0` gives 1, including for `x = 0`.",
      "In fixed-width languages, negating the smallest 32-bit integer overflows; widen first.",
      "Very large results overflow a float.",
    ],
    followUps: [
      {
        q: "Compute `a^b mod m` for huge `b`.",
        a: "The same loop, taking `% m` after every multiplication. Python's `pow(a, b, m)` does this.",
      },
      {
        q: "What else does repeated squaring speed up?",
        a: "Any associative operation: matrix powers (the n-th Fibonacci number in O(log n)) or composing a permutation with itself.",
      },
    ],
  },
  {
    chapter: 11,
    slug: "different-ways-to-add-parentheses",
    prompt:
      "An expression holds numbers joined by `+`, `-` and `*`. Return the result of **every way of bracketing** it.",
    constraints: [
      "1 ≤ length ≤ 20",
      "Numbers are between 0 and 99.",
      "Equal results are listed once per bracketing; order does not matter.",
    ],
    call: "all_results",
    params: ["expression"],
    cases: [
      { args: ["2-1-1"], want: [0, 2] },
      { args: ["2*3-4*5"], want: [-34, -14, -10, -10, 10] },
      { args: ["11"], want: [11] },
    ],
    spot: [
      "Every bracketing has one operator applied **last**. Choosing it splits the expression into two independent smaller ones.",
      "“All results” over all splits is divide and conquer; repeated sub-expressions invite memoisation.",
    ],
    approaches: [
      {
        name: "Split at every operator",
        idea: "For each operator, solve the left and right parts and combine every pair of results. A part with no operator is just a number.",
        code: `def all_results(expression):
    out = []
    for i, ch in enumerate(expression):
        if ch in "+-*":
            for a in all_results(expression[:i]):
                for b in all_results(expression[i + 1 :]):
                    out.append(a + b if ch == "+" else a - b if ch == "-" else a * b)
    return out or [int(expression)]`,
        time: "Grows like the Catalan numbers",
        space: "Proportional to the number of results",
      },
      {
        name: "Memoise each piece",
        idea: "The same substring appears in many splits. Cache its list of results. The output itself is still Catalan-sized, so this saves repeated work, not the growth.",
        code: `from functools import lru_cache

def all_results(expression):
    @lru_cache(maxsize=None)
    def solve(part):
        out = []
        for i, ch in enumerate(part):
            if ch in "+-*":
                for a in solve(part[:i]):
                    for b in solve(part[i + 1 :]):
                        out.append(a + b if ch == "+" else a - b if ch == "-" else a * b)
        return tuple(out) or (int(part),)

    return list(solve(expression))`,
        time: "Still proportional to the number of bracketings",
        space: "All sub-results",
      },
    ],
    edgeCases: [
      "A single number, possibly of two digits, has one result: itself.",
      "Different bracketings may give the same value; keep both.",
    ],
    followUps: [
      {
        q: "Only the largest possible value?",
        a: "Keep the largest and smallest of each piece (a negative times a negative can be the largest). That is interval DP in O(n³).",
      },
      {
        q: "How many bracketings are there for k operators?",
        a: "The k-th Catalan number: 1, 1, 2, 5, 14, 42, …",
      },
    ],
  },
  {
    chapter: 12,
    slug: "coin-change",
    prompt:
      "Given coin values, each usable any number of times, return the **fewest coins** that add to `amount`, or −1 if none can.",
    constraints: ["1 ≤ coin types ≤ 12", "0 ≤ amount ≤ 10 000"],
    call: "fewest",
    params: ["coins", "amount"],
    cases: [
      { args: [[1, 3, 4], 6], want: 2, note: "3 + 3; taking 4 first would need three coins." },
      { args: [[5], 3], want: -1 },
      { args: [[2], 0], want: 0 },
    ],
    spot: [
      "“Fewest” over many choices, where **greedy fails** (see the first example): try every last coin.",
      "The best answer for an amount is built from best answers for **smaller amounts**, which recur many times: dynamic programming.",
    ],
    approaches: [
      {
        name: "Try every last coin",
        idea: "The answer for `a` is one more than the best answer for `a - coin`. Without a memory it recomputes the same amounts exponentially often.",
        code: `def fewest(coins, amount):
    def best(a):
        if a == 0:
            return 0
        options = [best(a - c) for c in coins if c <= a]
        return 1 + min(options, default=float("inf"))

    result = best(amount)
    return -1 if result == float("inf") else result`,
        time: "Exponential",
        space: "O(amount) call stack",
      },
      {
        name: "Fill a table from 0 up",
        idea: "`table[a]` is the fewest coins for `a`. Every entry needed is already filled, so each is computed once. Infinity marks amounts that cannot be made.",
        code: `def fewest(coins, amount):
    table = [0] + [float("inf")] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:
                table[a] = min(table[a], table[a - c] + 1)
    return -1 if table[amount] == float("inf") else table[amount]`,
        time: "O(amount · coins)",
        space: "O(amount)",
      },
      {
        name: "Breadth-first search over amounts",
        idea: "Think of amounts as places and coins as steps: the fewest coins is the shortest path from 0. It stops as soon as the target appears.",
        code: `from collections import deque

def fewest(coins, amount):
    queue, seen = deque([(0, 0)]), {0}
    while queue:
        total, used = queue.popleft()
        if total == amount:
            return used
        for c in coins:
            if total + c <= amount and total + c not in seen:
                seen.add(total + c)
                queue.append((total + c, used + 1))
    return -1`,
        time: "O(amount · coins)",
        space: "O(amount)",
      },
    ],
    edgeCases: ["Amount 0 needs no coins.", "No combination reaches the amount: −1, not infinity."],
    followUps: [
      {
        q: "Count the combinations that make the amount instead.",
        a: "Loop over coins on the outside and amounts inside, adding `ways[a - c]`. With the loops the other way round you count ordered sequences.",
      },
      {
        q: "Also return the coins used.",
        a: "Remember which coin produced each best entry, then walk back from the amount.",
      },
    ],
  },
  {
    chapter: 12,
    slug: "longest-increasing-subsequence",
    prompt:
      "Return the length of the longest **strictly increasing subsequence**: values in their original order, not necessarily next to each other.",
    constraints: ["1 ≤ length ≤ 2 500", "−10 000 ≤ value ≤ 10 000"],
    call: "lis",
    params: ["nums"],
    cases: [
      { args: [[5, 1, 6, 2, 3, 0, 4]], want: 4, note: "`1, 2, 3, 4`" },
      { args: [[7, 7, 7]], want: 1 },
    ],
    spot: [
      "“Longest **subsequence**” (gaps allowed) is usually dynamic programming: the best ending at each position depends on earlier ones.",
      "The faster idea: for each length, remember only the **smallest possible last value**.",
    ],
    approaches: [
      {
        name: "Take or skip each value",
        idea: "Recurse over positions, carrying the last value taken. Two choices per value.",
        code: `def lis(nums):
    def best(i, last):
        if i == len(nums):
            return 0
        skipped = best(i + 1, last)
        if nums[i] > last:
            return max(skipped, 1 + best(i + 1, nums[i]))
        return skipped

    return best(0, float("-inf"))`,
        time: "O(2ⁿ)",
        space: "O(n) call stack",
      },
      {
        name: "Best ending at each position",
        idea: "`ending[i]` is one more than the longest among earlier, smaller values.",
        code: `def lis(nums):
    ending = []
    for i, x in enumerate(nums):
        ending.append(1 + max((ending[j] for j in range(i) if nums[j] < x), default=0))
    return max(ending)`,
        time: "O(n²)",
        space: "O(n)",
      },
      {
        name: "Smallest tails with binary search",
        idea: "`tails[k]` is the smallest value that ends an increasing run of length `k + 1`. It stays sorted, so each new value replaces the first tail that is not smaller, or extends the list.",
        code: `from bisect import bisect_left

def lis(nums):
    tails = []
    for x in nums:
        i = bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)`,
        time: "O(n log n)",
        space: "O(n)",
      },
    ],
    edgeCases: [
      "Equal values do not increase: `bisect_left` replaces them instead of extending.",
      "`tails` is not itself a subsequence of the input; only its length is meaningful.",
    ],
    followUps: [
      {
        q: "Non-decreasing instead of strictly increasing?",
        a: "Use `bisect_right`, so equal values extend the run.",
      },
      {
        q: "Return one such subsequence.",
        a: "For each value store its predecessor (the tail before its position) and the index at each tail, then walk back from the last.",
      },
    ],
  },
];
