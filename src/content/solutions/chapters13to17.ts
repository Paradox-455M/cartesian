import type { DsaSolution } from "./types";

export const chapters13to17: DsaSolution[] = [
  {
    chapter: 13,
    slug: "diameter-of-binary-tree",
    prompt:
      "Return the length, counted in **edges**, of the longest path between any two nodes of a binary tree. The path need not pass through the root.",
    constraints: [
      "1 ≤ nodes ≤ 10 000",
      "A node has `val`, `left` and `right`.",
      "Trees are written level by level, with `null` for a missing child.",
    ],
    call: "diameter",
    params: ["root"],
    cases: [
      { args: [[1, 2, 3, 4, 5]], want: 3, note: "4 → 2 → 1 → 3" },
      { args: [[1]], want: 0 },
      { args: [[1, 2, null, 3, 4, 5, null, null, 6]], want: 4, note: "Stays below the root." },
    ],
    spot: [
      "Every path has a single **highest node**, where it goes down one side and up from the other.",
      "At that node the length is left height plus right height, so one **post-order** pass that returns heights can check every node.",
    ],
    approaches: [
      {
        name: "Measure both heights at every node",
        idea: "For each node compute the two heights from scratch. Lower parts of the tree are measured again and again.",
        code: `def diameter(root):
    def height(node):
        if not node:
            return 0
        return 1 + max(height(node.left), height(node.right))

    if not root:
        return 0
    through = height(root.left) + height(root.right)
    return max(through, diameter(root.left), diameter(root.right))`,
        time: "O(n²) for a chain",
        space: "O(height)",
      },
      {
        name: "One pass that returns heights",
        idea: "The recursive function returns the height, which its parent needs, and records the path through the node as a side effect.",
        code: `def diameter(root):
    best = 0

    def height(node):
        nonlocal best
        if not node:
            return 0
        left, right = height(node.left), height(node.right)
        best = max(best, left + right)
        return 1 + max(left, right)

    height(root)
    return best`,
        time: "O(n)",
        space: "O(height)",
      },
    ],
    edgeCases: [
      "A single node has diameter 0.",
      "A chain has height equal to its node count; in Python a very deep one needs an explicit stack.",
    ],
    followUps: [
      {
        q: "Why return one thing and record another?",
        a: "A parent can only extend **one** side of a path, so it needs the height. A path that uses both sides ends there and can only be recorded.",
      },
      {
        q: "And for a general tree given as an edge list?",
        a: "Search from any node to find the farthest one, then search again from there: the farthest distance found by this second search is the diameter.",
      },
    ],
  },
  {
    chapter: 13,
    slug: "binary-tree-maximum-path-sum",
    prompt:
      "A path follows parent-child links and uses each node at most once. Return the **largest sum** of values on any non-empty path.",
    constraints: [
      "1 ≤ nodes ≤ 30 000",
      "−1 000 ≤ value ≤ 1 000",
      "Trees are written level by level, with `null` for a missing child.",
    ],
    call: "max_path",
    params: ["root"],
    cases: [
      { args: [[1, 2, 3]], want: 6 },
      { args: [[-10, 9, 20, null, null, 15, 7]], want: 42, note: "15 → 20 → 7" },
      { args: [[-3]], want: -3 },
    ],
    spot: [
      "The same shape as the diameter: each path has one highest node.",
      "Values can be negative, so a side is worth taking **only if it adds something**.",
    ],
    approaches: [
      {
        name: "Walk out from every node",
        idea: "Treat the tree as a graph and follow every path from every starting node.",
        code: `def max_path(root):
    links = {}
    stack = [(root, None)]
    while stack:
        node, parent = stack.pop()
        links[node] = [parent] if parent else []
        for child in (node.left, node.right):
            if child:
                stack.append((child, node))
    for node, around in list(links.items()):
        for child in (node.left, node.right):
            if child:
                around.append(child)

    best = root.val
    for start in links:
        stack = [(start, None, start.val)]
        while stack:
            node, came_from, total = stack.pop()
            best = max(best, total)
            for other in links[node]:
                if other is not came_from:
                    stack.append((other, node, total + other.val))
    return best`,
        time: "O(n²)",
        space: "O(n)",
      },
      {
        name: "Best downward gain, post-order",
        idea: "Each call returns the best sum going down from that node, never counting a negative side. The best path peaking here uses both sides.",
        code: `def max_path(root):
    best = root.val

    def gain(node):
        nonlocal best
        if not node:
            return 0
        left = max(gain(node.left), 0)
        right = max(gain(node.right), 0)
        best = max(best, node.val + left + right)
        return node.val + max(left, right)

    gain(root)
    return best`,
        time: "O(n)",
        space: "O(height)",
      },
    ],
    edgeCases: [
      "All values negative: the answer is the largest single value, so do not start `best` at 0.",
      "Recursion on a 10 000-deep chain exceeds Python's default limit; an explicit stack avoids that.",
      "The best path may be one node.",
    ],
    followUps: [
      {
        q: "Return the path as well.",
        a: "Let `gain` return the sum together with its chain of nodes, or store at each node which child it chose and rebuild from the best peak.",
      },
      {
        q: "The path must go from a leaf to a leaf.",
        a: "You may no longer drop a negative side when a child exists, and only nodes with two children can be a peak.",
      },
    ],
  },
  {
    chapter: 14,
    slug: "kth-largest-element-in-an-array",
    prompt:
      "Return the `k`-th largest value, counting repeats. Do better than a full sort if you can.",
    constraints: ["1 ≤ k ≤ length ≤ 100 000", "−10 000 ≤ value ≤ 10 000"],
    call: "kth_largest",
    params: ["nums", "k"],
    cases: [
      { args: [[3, 2, 1, 5, 6, 4], 2], want: 5 },
      { args: [[3, 3, 3, 1], 3], want: 3 },
    ],
    spot: [
      "Only the **top k** matter, not the order of the rest: a min-heap of size `k`.",
      "Only **one position** of the sorted order matters: quickselect.",
    ],
    approaches: [
      {
        name: "Sort",
        idea: "The baseline: sort downwards and take position `k - 1`.",
        code: `def kth_largest(nums, k):
    return sorted(nums, reverse=True)[k - 1]`,
        time: "O(n log n)",
        space: "O(n)",
      },
      {
        name: "Min-heap of size k",
        idea: "The heap holds the `k` largest seen; its smallest is the answer so far. It works on a stream too large to store.",
        code: `import heapq

def kth_largest(nums, k):
    heap = []
    for x in nums:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)
    return heap[0]`,
        time: "O(n log k)",
        space: "O(k)",
      },
      {
        name: "Quickselect",
        idea: "Partition around a random pivot and follow only the part holding position `k`. Splitting into larger, equal and smaller copes with many repeats.",
        code: `import random

def kth_largest(nums, k):
    pivot = random.choice(nums)
    larger = [x for x in nums if x > pivot]
    equal = nums.count(pivot)
    if k <= len(larger):
        return kth_largest(larger, k)
    if k <= len(larger) + equal:
        return pivot
    smaller = [x for x in nums if x < pivot]
    return kth_largest(smaller, k - len(larger) - equal)`,
        time: "O(n) expected, O(n²) worst",
        space: "O(n) here; O(1) if partitioned in place",
      },
    ],
    edgeCases: [
      "Repeats count separately: in `[3, 3, 1]` the second largest is 3.",
      "`k` equal to the length asks for the minimum.",
    ],
    followUps: [
      {
        q: "Numbers keep arriving; report the k-th largest after each.",
        a: "Keep the size-`k` min-heap: each new value costs O(log k).",
      },
      {
        q: "Values are only between −10 000 and 10 000. Anything better?",
        a: "Count each value and walk the counts from the top: O(n + range).",
      },
    ],
  },
  {
    chapter: 14,
    slug: "task-scheduler",
    prompt:
      "Each task takes one time unit and has a letter. Two tasks with the **same letter** need at least `n` units between them; the machine may idle. Return the shortest total time.",
    constraints: ["1 ≤ tasks ≤ 10 000", "Upper case letters.", "0 ≤ n ≤ 100"],
    call: "least_time",
    params: ["tasks", "n"],
    cases: [
      { args: [["A", "A", "A", "B", "B", "B"], 2], want: 8, note: "A B idle A B idle A B" },
      { args: [["A", "B", "C"], 3], want: 3 },
      { args: [["A", "A"], 0], want: 2 },
    ],
    spot: [
      "Always running the letter with **most copies left** among those allowed is the natural greedy choice: a **max-heap** plus a cooldown queue.",
      "Only the counts matter, not the order of the input, and the most frequent letter dictates the frame: a formula follows.",
    ],
    approaches: [
      {
        name: "Search every schedule",
        idea: "Try each allowed letter at every step, idling only when none is allowed (idling otherwise never helps), and remember states already solved. Exact, but only for tiny inputs.",
        code: `from functools import lru_cache

def least_time(tasks, n):
    letters = sorted(set(tasks))

    @lru_cache(maxsize=None)
    def best(left, waiting):
        if not any(left):
            return 0
        cooled = tuple(max(0, w - 1) for w in waiting)
        options = []
        for i, count in enumerate(left):
            if count and not waiting[i]:
                after = left[:i] + (count - 1,) + left[i + 1 :]
                wait = cooled[:i] + (n,) + cooled[i + 1 :]
                options.append(best(after, wait))
        if not options:
            options.append(best(left, cooled))
        return 1 + min(options)

    start = tuple(tasks.count(c) for c in letters)
    return best(start, (0,) * len(letters))`,
        time: "Exponential",
        space: "Exponential",
      },
      {
        name: "Heap of remaining counts",
        idea: "Run the largest ready count, then park it until it has cooled. The clock jumps forward over idle stretches.",
        code: `import heapq
from collections import Counter, deque

def least_time(tasks, n):
    ready = [-c for c in Counter(tasks).values()]
    heapq.heapify(ready)
    cooling = deque()
    time = 0
    while ready or cooling:
        time += 1
        if not ready:
            time = max(time, cooling[0][0])
        if cooling and cooling[0][0] <= time:
            heapq.heappush(ready, cooling.popleft()[1])
        count = heapq.heappop(ready) + 1
        if count:
            cooling.append((time + n + 1, count))
    return time`,
        time: "O(total tasks), with at most 26 letters",
        space: "O(26)",
      },
      {
        name: "Count the frame",
        idea: "With the top count `m`, the schedule is `m - 1` blocks of length `n + 1` plus a last block holding every letter that occurs `m` times. If there are more tasks than that, no idling is needed at all.",
        code: `from collections import Counter

def least_time(tasks, n):
    counts = Counter(tasks).values()
    top = max(counts)
    at_top = sum(1 for c in counts if c == top)
    return max(len(tasks), (top - 1) * (n + 1) + at_top)`,
        time: "O(total tasks)",
        space: "O(26)",
      },
    ],
    edgeCases: [
      "`n = 0`: the answer is the number of tasks.",
      "Many different letters fill every gap, so the answer is again the number of tasks.",
    ],
    followUps: [
      {
        q: "Also return the schedule.",
        a: "The heap simulation produces it: keep the letter beside each count, record each one run, and add idle markers when the clock jumps.",
      },
      {
        q: "The tasks must run in the given order.",
        a: "No choice is left: keep the last time each letter ran and jump the clock to `last + n + 1` when needed.",
      },
    ],
  },
  {
    chapter: 15,
    slug: "validate-binary-search-tree",
    prompt:
      "Is this a valid binary search tree? Everything in a left subtree must be **strictly smaller** than the node, everything in a right subtree strictly larger.",
    constraints: [
      "1 ≤ nodes ≤ 10 000",
      "Values are 32-bit integers.",
      "Trees are written level by level, with `null` for a missing child.",
    ],
    call: "is_bst",
    params: ["root"],
    cases: [
      { args: [[5, 3, 8, 1, 4]], want: true },
      { args: [[5, 3, 8, 1, 6]], want: false, note: "6 is in the left subtree of 5." },
      { args: [[2, 2]], want: false },
    ],
    spot: [
      "Checking each node only against its **children** is the classic mistake: the rule is about whole subtrees.",
      "Either pass **bounds** down, or use the fact that in-order traversal of a BST is strictly increasing.",
    ],
    approaches: [
      {
        name: "Check every subtree",
        idea: "For each node, gather all values on each side and compare.",
        code: `def is_bst(root):
    def values(node):
        return values(node.left) + [node.val] + values(node.right) if node else []

    if not root:
        return True
    return (
        all(v < root.val for v in values(root.left))
        and all(v > root.val for v in values(root.right))
        and is_bst(root.left)
        and is_bst(root.right)
    )`,
        time: "O(n³) for a chain, as the lists are rebuilt at every level",
        space: "O(n²) at most",
      },
      {
        name: "Pass the allowed range down",
        idea: "Going left lowers the upper bound to the node; going right raises the lower bound.",
        code: `def is_bst(root):
    def fits(node, low, high):
        if not node:
            return True
        if not low < node.val < high:
            return False
        return fits(node.left, low, node.val) and fits(node.right, node.val, high)

    return fits(root, float("-inf"), float("inf"))`,
        time: "O(n)",
        space: "O(height)",
      },
      {
        name: "In-order must increase",
        idea: "Visit left, node, right with a stack, comparing each value with the one before. It stops at the first fault.",
        code: `def is_bst(root):
    stack, previous = [], float("-inf")
    node = root
    while stack or node:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        if node.val <= previous:
            return False
        previous = node.val
        node = node.right
    return True`,
        time: "O(n)",
        space: "O(height)",
      },
    ],
    edgeCases: [
      "Equal values are not allowed here.",
      "Recursion on a 10 000-deep chain exceeds Python's default limit; an explicit stack avoids that.",
      "Do not use the smallest or largest integer as the starting bound: a node may hold it.",
    ],
    followUps: [
      {
        q: "Two nodes of a BST were swapped. Repair it.",
        a: "Walk in order and note where the sequence drops: the larger of the first drop and the smaller of the last drop are the two to swap back.",
      },
      {
        q: "Can it be done in O(1) space?",
        a: "Morris traversal does an in-order walk by temporarily threading each predecessor back to its successor, then removing the thread.",
      },
    ],
  },
  {
    chapter: 15,
    slug: "kth-smallest-element-in-a-bst",
    prompt: "Return the `k`-th smallest value in a binary search tree, counting from 1.",
    constraints: [
      "1 ≤ k ≤ nodes ≤ 10 000",
      "Values are distinct.",
      "Trees are written level by level, with `null` for a missing child.",
    ],
    call: "kth_smallest",
    params: ["root", "k"],
    cases: [
      { args: [[5, 3, 8, 1, 4], 3], want: 4 },
      { args: [[2], 1], want: 2 },
    ],
    spot: [
      "“k-th smallest” in a BST: **in-order traversal visits values in sorted order**, so count and stop.",
    ],
    approaches: [
      {
        name: "Collect everything and sort",
        idea: "Ignores that the tree is a search tree.",
        code: `def kth_smallest(root, k):
    values, stack = [], [root]
    while stack:
        node = stack.pop()
        if node:
            values.append(node.val)
            stack += [node.left, node.right]
    return sorted(values)[k - 1]`,
        time: "O(n log n)",
        space: "O(n)",
      },
      {
        name: "In-order, stopping at k",
        idea: "Go as far left as possible, then take nodes one at a time. Only the path and the first `k` nodes are touched.",
        code: `def kth_smallest(root, k):
    stack, node = [], root
    while True:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        k -= 1
        if k == 0:
            return node.val
        node = node.right`,
        time: "O(height + k)",
        space: "O(height)",
      },
    ],
    edgeCases: ["`k = 1` is the leftmost node.", "`k` equal to the size is the rightmost."],
    followUps: [
      {
        q: "The tree changes often and you query many times.",
        a: "Store in each node the size of its subtree. Then descend: go left if `k` fits there, else subtract and go right. O(height) per query, and sizes are updated on insert and delete.",
      },
      {
        q: "k-th largest instead.",
        a: "Mirror the traversal: right, node, left.",
      },
    ],
  },
  {
    chapter: 16,
    slug: "implement-trie-prefix-tree",
    prompt:
      "Build a structure with `insert(word)`, `search(word)` (was this exact word inserted?) and `starts_with(prefix)` (does any inserted word begin with it?; LeetCode calls it `startsWith`).",
    constraints: [
      "1 ≤ length of word or prefix ≤ 2 000",
      "Lowercase letters.",
      "Up to 30 000 calls.",
    ],
    call: "Trie",
    params: ["operations"],
    cases: [
      {
        args: [
          [
            ["insert", "apple"],
            ["search", "apple"],
            ["search", "app"],
            ["starts_with", "app"],
            ["insert", "app"],
            ["search", "app"],
          ],
        ],
        want: [null, true, false, true, null, true],
        note: "`insert` returns nothing.",
      },
    ],
    spot: [
      "Questions about **prefixes** of many words: a tree with one letter per edge, so shared beginnings are stored once.",
      "A hash set answers `search` but not `starts_with` without looking at every word.",
    ],
    approaches: [
      {
        name: "A set of words",
        idea: "Simple, and exact search is fast, but a prefix question scans the whole set.",
        code: `class Trie:
    def __init__(self):
        self.words = set()

    def insert(self, word):
        self.words.add(word)

    def search(self, word):
        return word in self.words

    def starts_with(self, prefix):
        return any(w.startswith(prefix) for w in self.words)`,
        time: "O(length) search, O(words · length) prefix",
        space: "O(total letters)",
      },
      {
        name: "Trie of nested dictionaries",
        idea: "Each node maps a letter to the next node. A marker records that a word ends there, which is what separates a word from a mere prefix.",
        code: `class Trie:
    def __init__(self):
        self.root = {}

    def insert(self, word):
        node = self.root
        for letter in word:
            node = node.setdefault(letter, {})
        node["end"] = True

    def _walk(self, text):
        node = self.root
        for letter in text:
            if letter not in node:
                return None
            node = node[letter]
        return node

    def search(self, word):
        node = self._walk(word)
        return node is not None and "end" in node

    def starts_with(self, prefix):
        return self._walk(prefix) is not None`,
        time: "O(length) for every operation",
        space: "O(total letters)",
      },
    ],
    edgeCases: [
      "A word that is a prefix of another must still be found by `search`.",
      'The marker must not collide with a letter: `"end"` is three characters, a letter is one.',
    ],
    followUps: [
      {
        q: "Add deletion.",
        a: "Remove the end marker, then prune nodes that are left with no children on the way back up. Or keep a count per node.",
      },
      {
        q: "Support `.` as any letter in search.",
        a: "Recurse into every child when the pattern has a dot. The worst case visits the whole trie.",
      },
    ],
  },
  {
    chapter: 16,
    slug: "search-suggestions-system",
    prompt:
      "A user types `word` letter by letter. After each letter, return up to **three** products that start with what has been typed, the alphabetically smallest first.",
    constraints: [
      "1 ≤ products ≤ 1 000, no two the same",
      "1 ≤ length of word ≤ 1 000",
      "Lowercase letters.",
    ],
    call: "suggestions",
    params: ["products", "word"],
    cases: [
      {
        args: [["mouse", "mobile", "moneypot", "monitor", "mousepad"], "mou"],
        want: [
          ["mobile", "moneypot", "monitor"],
          ["mobile", "moneypot", "monitor"],
          ["mouse", "mousepad"],
        ],
      },
      { args: [["a"], "b"], want: [[]] },
    ],
    spot: [
      "Prefix lookups that narrow as typing continues: a **trie**, or a **sorted list** where all words with a prefix sit together.",
    ],
    approaches: [
      {
        name: "Filter at every keystroke",
        idea: "Sort once, then for each prefix scan all products.",
        code: `def suggestions(products, word):
    products = sorted(products)
    out = []
    for i in range(1, len(word) + 1):
        prefix = word[:i]
        out.append([p for p in products if p.startswith(prefix)][:3])
    return out`,
        time: "O(length of word · total letters)",
        space: "O(products)",
      },
      {
        name: "Trie holding three words per node",
        idea: "Insert in sorted order, letting each node keep the first three words that pass through. Typing then just walks down.",
        code: `def suggestions(products, word):
    root = {}
    for product in sorted(products):
        node = root
        for letter in product:
            node = node.setdefault(letter, {})
            top = node.setdefault("top", [])
            if len(top) < 3:
                top.append(product)
    out, node = [], root
    for letter in word:
        node = node.get(letter, {}) if node else {}
        out.append(node.get("top", []))
    return out`,
        time: "O(n log n) comparisons to sort and O(total letters) to build, then O(1) per keystroke",
        space: "O(total letters)",
      },
      {
        name: "Sorted list and binary search",
        idea: "All matches for a prefix form one block starting where the prefix would be inserted. Check the next three.",
        code: `from bisect import bisect_left

def suggestions(products, word):
    products = sorted(products)
    out, start = [], 0
    for i in range(1, len(word) + 1):
        prefix = word[:i]
        start = bisect_left(products, prefix, start)
        out.append([p for p in products[start : start + 3] if p.startswith(prefix)])
    return out`,
        time: "O(n log n) to sort, then O(log n) comparisons per keystroke",
        space: "O(products)",
      },
    ],
    edgeCases: [
      "Once a prefix matches nothing, every longer one gives an empty list.",
      "A product shorter than the prefix does not match it.",
    ],
    followUps: [
      {
        q: "Rank by popularity instead of alphabet.",
        a: "Keep the top three by score in each trie node and update the path when a score changes.",
      },
      {
        q: "Products are too many for one machine.",
        a: "Shard by the first letters, precompute the top suggestions per prefix and cache the popular prefixes.",
      },
    ],
  },
  {
    chapter: 17,
    slug: "number-of-islands",
    prompt:
      "A grid of **strings** holds land `'1'` and water `'0'`. Count the **islands**: groups of land joined up, down, left or right.",
    constraints: ["1 ≤ rows, columns ≤ 300", "Each cell is the string '0' or '1', not a number."],
    call: "islands",
    params: ["grid"],
    cases: [
      {
        args: [
          [
            ["1", "1", "0", "0"],
            ["1", "0", "0", "1"],
            ["0", "0", "1", "1"],
          ],
        ],
        want: 2,
      },
      {
        args: [
          [
            ["1", "0"],
            ["0", "1"],
          ],
        ],
        want: 2,
        note: "Diagonals do not join.",
      },
    ],
    spot: [
      "Counting **connected components** in a grid: start a search at each unvisited land cell and mark all it reaches.",
    ],
    approaches: [
      {
        name: "Spread labels until nothing changes",
        idea: "Give every land cell its own label and repeatedly copy the smaller label between neighbours. No graph search needed, but many passes.",
        code: `def islands(grid):
    label = {}
    for r, row in enumerate(grid):
        for c, cell in enumerate(row):
            if cell == "1":
                label[(r, c)] = (r, c)
    changed = True
    while changed:
        changed = False
        for r, c in label:
            for near in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if near in label and label[near] < label[(r, c)]:
                    label[(r, c)] = label[near]
                    changed = True
    return len(set(label.values()))`,
        time: "O(cells²) in the worst case",
        space: "O(cells)",
      },
      {
        name: "Flood fill from each new cell",
        idea: "Each time unvisited land is found, count one island and sink everything connected to it, using a stack rather than recursion.",
        code: `def islands(grid):
    rows, cols = len(grid), len(grid[0])
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] != "1":
                continue
            count += 1
            grid[r][c] = "0"
            stack = [(r, c)]
            while stack:
                x, y = stack.pop()
                for i, j in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= i < rows and 0 <= j < cols and grid[i][j] == "1":
                        grid[i][j] = "0"
                        stack.append((i, j))
    return count`,
        time: "O(rows · columns)",
        space: "O(rows · columns)",
      },
      {
        name: "Union-find",
        idea: "Join each land cell with the land above and to the left; count the distinct groups. It also copes with land being added later.",
        code: `def islands(grid):
    parent = {}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for r, row in enumerate(grid):
        for c, cell in enumerate(row):
            if cell != "1":
                continue
            parent[(r, c)] = (r, c)
            for near in ((r - 1, c), (r, c - 1)):
                if near in parent:
                    parent[find(near)] = find((r, c))
    return sum(1 for x in parent if find(x) == x)`,
        time: "Nearly O(rows · columns)",
        space: "O(rows · columns)",
      },
    ],
    edgeCases: [
      "All water gives 0.",
      "Recursive depth-first search can exceed Python's limit on a 300 × 300 grid of land.",
      "Sinking cells changes the input; ask whether that is allowed.",
    ],
    followUps: [
      {
        q: "Land is added one cell at a time; report the count after each.",
        a: "Union-find: add the cell as a new group, then union with its land neighbours, reducing the count on each merge.",
      },
      {
        q: "Find the largest island's area.",
        a: "Count the cells each flood fill sinks and keep the maximum.",
      },
    ],
  },
  {
    chapter: 17,
    slug: "pacific-atlantic-water-flow",
    prompt:
      "Heights form a grid. The **Pacific** touches the top and left edges, the **Atlantic** the bottom and right. Water flows to a neighbour of equal or lower height. Return every cell `[row, column]` from which it can reach both.",
    constraints: ["1 ≤ rows, columns ≤ 200", "0 ≤ height ≤ 100 000", "Any order."],
    call: "both_oceans",
    params: ["heights"],
    cases: [
      {
        args: [
          [
            [3, 3],
            [3, 1],
          ],
        ],
        want: [
          [0, 0],
          [0, 1],
          [1, 0],
        ],
      },
      { args: [[[7]]], want: [[0, 0]] },
    ],
    spot: [
      "Many starting cells, two fixed targets: search **backwards from the targets** instead.",
      "Reversed, water climbs: from each ocean's edge move to neighbours that are **equal or higher**, then intersect.",
    ],
    approaches: [
      {
        name: "Search from every cell",
        idea: "Follow water downhill from each cell and see which edges it touches.",
        code: `def both_oceans(heights):
    rows, cols = len(heights), len(heights[0])
    out = []
    for r in range(rows):
        for c in range(cols):
            seen, stack = {(r, c)}, [(r, c)]
            while stack:
                x, y = stack.pop()
                for i, j in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if (
                        0 <= i < rows
                        and 0 <= j < cols
                        and (i, j) not in seen
                        and heights[i][j] <= heights[x][y]
                    ):
                        seen.add((i, j))
                        stack.append((i, j))
            pacific = any(x == 0 or y == 0 for x, y in seen)
            atlantic = any(x == rows - 1 or y == cols - 1 for x, y in seen)
            if pacific and atlantic:
                out.append([r, c])
    return out`,
        time: "O((rows · columns)²)",
        space: "O(rows · columns)",
      },
      {
        name: "Climb inwards from each ocean",
        idea: "One search from all Pacific edge cells and one from all Atlantic edge cells. Cells in both sets qualify.",
        code: `def both_oceans(heights):
    rows, cols = len(heights), len(heights[0])

    def climb(starts):
        seen, stack = set(starts), list(starts)
        while stack:
            x, y = stack.pop()
            for i, j in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if (
                    0 <= i < rows
                    and 0 <= j < cols
                    and (i, j) not in seen
                    and heights[i][j] >= heights[x][y]
                ):
                    seen.add((i, j))
                    stack.append((i, j))
        return seen

    pacific = climb([(0, c) for c in range(cols)] + [(r, 0) for r in range(rows)])
    atlantic = climb(
        [(rows - 1, c) for c in range(cols)] + [(r, cols - 1) for r in range(rows)]
    )
    return [list(cell) for cell in pacific & atlantic]`,
        time: "O(rows · columns)",
        space: "O(rows · columns)",
      },
    ],
    edgeCases: [
      "A single row or column touches both oceans everywhere.",
      "Flat areas: equal heights flow both ways, so mark cells as seen to avoid looping.",
    ],
    followUps: [
      {
        q: "Why is reversing the direction valid?",
        a: "A path downhill from a cell to the sea is the same path climbing from the sea to the cell.",
      },
      {
        q: "Which cells reach neither ocean?",
        a: "Those in neither set: they drain into a basin inside the grid.",
      },
    ],
  },
];
