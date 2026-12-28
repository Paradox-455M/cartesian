import type { DsaSolution } from "./types";

export const chapters18to22: DsaSolution[] = [
  {
    chapter: 18,
    slug: "network-delay-time",
    prompt:
      "A signal starts at node `k` in a directed network. Each link `[from, to, time]` takes that long to cross. Return when the **last** node receives it, or −1 if some node never does.",
    constraints: ["1 ≤ n ≤ 100, nodes numbered 1 to n", "0 ≤ time ≤ 100"],
    call: "delay",
    params: ["times", "n", "k"],
    cases: [
      {
        args: [
          [
            [2, 1, 1],
            [2, 3, 1],
            [3, 4, 1],
          ],
          4,
          2,
        ],
        want: 2,
      },
      { args: [[[1, 2, 5]], 2, 2], want: -1 },
      { args: [[], 1, 1], want: 0 },
    ],
    spot: [
      "“When does everyone have it” is the **largest of the shortest distances** from one source.",
      "Weights differ and are never negative: **Dijkstra's algorithm**.",
    ],
    approaches: [
      {
        name: "Bellman-Ford: relax every link repeatedly",
        idea: "After `i` rounds, every shortest path of at most `i` links is right, and no shortest path needs more than `n - 1`. Simple, and it would cope with negative weights.",
        code: `def delay(times, n, k):
    distance = [float("inf")] * (n + 1)
    distance[k] = 0
    for _ in range(n - 1):
        for u, v, t in times:
            distance[v] = min(distance[v], distance[u] + t)
    latest = max(distance[1:])
    return -1 if latest == float("inf") else latest`,
        time: "O(V · E)",
        space: "O(V)",
      },
      {
        name: "Dijkstra with a heap",
        idea: "Always settle the closest unsettled node: with no negative weights nothing can later reach it more cheaply. Stale heap entries are skipped.",
        code: `import heapq

def delay(times, n, k):
    links = [[] for _ in range(n + 1)]
    for u, v, t in times:
        links[u].append((v, t))
    reached = {}
    heap = [(0, k)]
    while heap:
        time, node = heapq.heappop(heap)
        if node in reached:
            continue
        reached[node] = time
        for other, t in links[node]:
            if other not in reached:
                heapq.heappush(heap, (time + t, other))
    return max(reached.values()) if len(reached) == n else -1`,
        time: "O(E log E)",
        space: "O(V + E)",
      },
    ],
    edgeCases: [
      "A single node needs no time.",
      "Links are one-way.",
      "Several links between the same nodes are allowed; the shortest wins naturally.",
    ],
    followUps: [
      {
        q: "Why does Dijkstra fail with negative weights?",
        a: "It treats a settled node as final, but a later negative link could still shorten the way to it.",
      },
      {
        q: "All links take the same time?",
        a: "Plain breadth-first search does it in O(V + E).",
      },
    ],
  },
  {
    chapter: 18,
    slug: "course-schedule-ii",
    prompt:
      "Courses are numbered 0 to n − 1. A pair `[a, b]` means `b` must be taken **before** `a`. Return an order that takes them all, or an empty list if none exists. So that there is one answer, return the order that puts smaller numbers first whenever there is a choice.",
    constraints: ["1 ≤ n ≤ 2 000", "No pair is repeated and no course requires itself."],
    call: "order",
    params: ["n", "prerequisites"],
    cases: [
      {
        args: [
          4,
          [
            [1, 0],
            [2, 0],
            [3, 1],
            [3, 2],
          ],
        ],
        want: [0, 1, 2, 3],
      },
      {
        args: [
          2,
          [
            [0, 1],
            [1, 0],
          ],
        ],
        want: [],
      },
      { args: [3, [[0, 2]]], want: [1, 2, 0] },
    ],
    spot: [
      "Items with “this before that” rules: a **topological order** of a directed graph.",
      "No order exists exactly when the rules contain a **cycle**.",
    ],
    approaches: [
      {
        name: "Repeatedly take what is allowed",
        idea: "Scan for the smallest course whose prerequisites are all done, take it, and start again.",
        code: `def order(n, prerequisites):
    done, out = set(), []
    while len(out) < n:
        for course in range(n):
            if course not in done and all(b in done for a, b in prerequisites if a == course):
                done.add(course)
                out.append(course)
                break
        else:
            return []
    return out`,
        time: "O(n² · E)",
        space: "O(n)",
      },
      {
        name: "Kahn's algorithm",
        idea: "Count the prerequisites of each course and keep those at zero in a heap. Taking one lowers the counts of the courses waiting for it. If some are never taken, there is a cycle.",
        code: `import heapq

def order(n, prerequisites):
    waiting = [0] * n
    unlocks = [[] for _ in range(n)]
    for a, b in prerequisites:
        unlocks[b].append(a)
        waiting[a] += 1
    ready = [c for c in range(n) if waiting[c] == 0]
    heapq.heapify(ready)
    out = []
    while ready:
        course = heapq.heappop(ready)
        out.append(course)
        for other in unlocks[course]:
            waiting[other] -= 1
            if waiting[other] == 0:
                heapq.heappush(ready, other)
    return out if len(out) == n else []`,
        time: "O((V + E) log V); O(V + E) with a queue if any order will do",
        space: "O(V + E)",
      },
    ],
    edgeCases: [
      "No prerequisites: simply 0 to n − 1.",
      "A cycle anywhere, even far from course 0, means no order.",
    ],
    followUps: [
      {
        q: "LeetCode accepts any valid order. What changes?",
        a: "Use a queue instead of a heap, or a depth-first search that appends each course after its dependants and reverses the list.",
      },
      {
        q: "How many terms are needed if unlimited courses fit in a term?",
        a: "Process the queue level by level: the number of levels is the length of the longest chain.",
      },
    ],
  },
  {
    chapter: 19,
    slug: "number-of-provinces",
    prompt:
      "`connected[i][j]` is 1 if cities `i` and `j` are directly linked. Cities linked directly or through others form a **province**. Count them.",
    constraints: ["1 ≤ n ≤ 200", "The matrix is symmetric with 1s on the diagonal."],
    call: "provinces",
    params: ["connected"],
    cases: [
      {
        args: [
          [
            [1, 1, 0],
            [1, 1, 0],
            [0, 0, 1],
          ],
        ],
        want: 2,
      },
      {
        args: [
          [
            [1, 1, 0],
            [1, 1, 1],
            [0, 1, 1],
          ],
        ],
        want: 1,
      },
    ],
    spot: [
      "Connectivity through chains of links: **connected components**, by search or union-find.",
    ],
    approaches: [
      {
        name: "Spread the smallest number",
        idea: "Give each city its own number and copy smaller numbers across links until nothing changes.",
        code: `def provinces(connected):
    label = list(range(len(connected)))
    changed = True
    while changed:
        changed = False
        for i, row in enumerate(connected):
            for j, link in enumerate(row):
                if link and label[j] < label[i]:
                    label[i] = label[j]
                    changed = True
    return len(set(label))`,
        time: "O(n³) in the worst case",
        space: "O(n)",
      },
      {
        name: "Depth-first search",
        idea: "Each search from an unvisited city covers one province.",
        code: `def provinces(connected):
    seen = set()
    count = 0
    for start in range(len(connected)):
        if start in seen:
            continue
        count += 1
        stack = [start]
        while stack:
            city = stack.pop()
            if city in seen:
                continue
            seen.add(city)
            stack += [other for other, link in enumerate(connected[city]) if link]
    return count`,
        time: "O(n²), the size of the matrix",
        space: "O(n²) stack in the worst case",
      },
      {
        name: "Union-find",
        idea: "Start with `n` groups and merge the two ends of every link; each successful merge removes one group.",
        code: `def provinces(connected):
    n = len(connected)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    count = n
    for i in range(n):
        for j in range(i + 1, n):
            if connected[i][j]:
                a, b = find(i), find(j)
                if a != b:
                    parent[a] = b
                    count -= 1
    return count`,
        time: "Nearly O(n²)",
        space: "O(n)",
      },
    ],
    edgeCases: ["One city is one province.", "No links at all gives `n`."],
    followUps: [
      {
        q: "Links arrive one at a time and you must answer after each.",
        a: "Union-find: each link costs almost nothing. A fresh search each time would cost O(n²).",
      },
      {
        q: "Links can also be removed.",
        a: "Union-find cannot split groups. Process the events in reverse when they are all known in advance, or use a dynamic connectivity structure.",
      },
    ],
  },
  {
    chapter: 19,
    slug: "redundant-connection",
    prompt:
      "A tree on nodes 1 to n had **one extra edge** added. Return the edge that can be removed to leave a tree; if several would do, the one that appears last in the list.",
    constraints: [
      "3 ≤ n ≤ 1 000",
      "There are exactly n edges, none repeated.",
      "The graph is connected.",
    ],
    call: "redundant",
    params: ["edges"],
    cases: [
      {
        args: [
          [
            [1, 2],
            [1, 3],
            [2, 3],
          ],
        ],
        want: [2, 3],
      },
      {
        args: [
          [
            [1, 2],
            [2, 3],
            [3, 4],
            [1, 4],
            [1, 5],
          ],
        ],
        want: [1, 4],
      },
    ],
    spot: [
      "Edges added one by one, and you need the first that joins two nodes **already connected**: that is what union-find detects.",
    ],
    approaches: [
      {
        name: "Remove each edge and test",
        idea: "From the last edge backwards, drop it and check that everything is still reachable.",
        code: `def redundant(edges):
    n = len(edges)
    for skip in range(n - 1, -1, -1):
        seen = {1}
        grew = True
        while grew:
            grew = False
            for i, (a, b) in enumerate(edges):
                if i != skip and (a in seen) != (b in seen):
                    seen |= {a, b}
                    grew = True
        if len(seen) == n:
            return edges[skip]`,
        time: "O(n³) in the worst case",
        space: "O(n)",
      },
      {
        name: "Search before adding each edge",
        idea: "Build the graph edge by edge, asking first whether the two ends are already connected.",
        code: `def redundant(edges):
    links = {}
    for a, b in edges:
        seen, stack = set(), [a]
        while stack:
            node = stack.pop()
            if node == b:
                return [a, b]
            if node not in seen:
                seen.add(node)
                stack += links.get(node, [])
        links.setdefault(a, []).append(b)
        links.setdefault(b, []).append(a)`,
        time: "O(n²)",
        space: "O(n)",
      },
      {
        name: "Union-find",
        idea: "Two ends with the same representative are already connected, so this edge closes the cycle. Path halving and union by size keep the trees flat.",
        code: `def redundant(edges):
    parent = list(range(len(edges) + 1))
    size = [1] * (len(edges) + 1)

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b in edges:
        x, y = find(a), find(b)
        if x == y:
            return [a, b]
        if size[x] < size[y]:
            x, y = y, x
        parent[y] = x
        size[x] += size[y]`,
        time: "Nearly O(n)",
        space: "O(n)",
      },
    ],
    edgeCases: [
      "Exactly one cycle exists, so the edge that closes it in list order is also the last of the cycle's edges.",
    ],
    followUps: [
      {
        q: "The edges are directed and the result must be a rooted tree.",
        a: "Two faults are possible: a node with two parents, or a cycle. Check for the two-parent node first, then use union-find while skipping one of its edges.",
      },
      {
        q: "What does union by size guarantee on its own?",
        a: "Tree height at most log₂ n. Adding path compression makes the amortized cost nearly constant.",
      },
    ],
  },
  {
    chapter: 20,
    slug: "min-cost-to-connect-all-points",
    prompt:
      "Join all points so that every pair is connected, where joining two costs their **Manhattan distance** `|x₁−x₂| + |y₁−y₂|`. Return the smallest total cost.",
    constraints: ["1 ≤ points ≤ 1 000, all different", "−1 000 000 ≤ x, y ≤ 1 000 000"],
    call: "min_cost",
    params: ["points"],
    cases: [
      {
        args: [
          [
            [0, 0],
            [2, 2],
            [3, 10],
            [5, 2],
            [7, 0],
          ],
        ],
        want: 20,
      },
      { args: [[[4, 4]]], want: 0 },
    ],
    spot: [
      "Connect everything as cheaply as possible: a **minimum spanning tree**.",
      "Every pair is a possible edge, so the graph is **dense**, which favours Prim's algorithm without a heap.",
    ],
    approaches: [
      {
        name: "Try every set of n − 1 links",
        idea: "A spanning tree has `n - 1` edges: check each such set for connectivity. Only for a handful of points.",
        code: `from itertools import combinations

def min_cost(points):
    n = len(points)
    edges = [
        (abs(x1 - x2) + abs(y1 - y2), i, j)
        for (i, (x1, y1)), (j, (x2, y2)) in combinations(enumerate(points), 2)
    ]
    best = float("inf")
    for chosen in combinations(edges, n - 1):
        group = list(range(n))
        for _, i, j in chosen:
            old, new = group[i], group[j]
            group = [new if g == old else g for g in group]
        if len(set(group)) == 1:
            best = min(best, sum(cost for cost, _, _ in chosen))
    return best`,
        time: "Exponential",
        space: "O(n²)",
      },
      {
        name: "Kruskal: cheapest edge that joins two groups",
        idea: "Sort all pairs and take each that connects points not yet connected, tracked with union-find.",
        code: `def min_cost(points):
    n = len(points)
    edges = sorted(
        (abs(points[i][0] - points[j][0]) + abs(points[i][1] - points[j][1]), i, j)
        for i in range(n)
        for j in range(i + 1, n)
    )
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = 0
    for cost, i, j in edges:
        a, b = find(i), find(j)
        if a != b:
            parent[a] = b
            total += cost
    return total`,
        time: "O(n² log n)",
        space: "O(n²)",
      },
      {
        name: "Prim with an array",
        idea: "Grow one tree. Keep, for every outside point, its cheapest link to the tree; add the closest and update the rest.",
        code: `def min_cost(points):
    outside = {i: float("inf") for i in range(len(points))}
    outside[0] = 0
    total = 0
    while outside:
        near = min(outside, key=outside.get)
        total += outside.pop(near)
        x, y = points[near]
        for i in outside:
            cost = abs(points[i][0] - x) + abs(points[i][1] - y)
            outside[i] = min(outside[i], cost)
    return total`,
        time: "O(n²)",
        space: "O(n)",
      },
    ],
    edgeCases: [
      "One point costs nothing.",
      "Several trees may share the minimum cost; the total is unique.",
    ],
    followUps: [
      {
        q: "Why is the greedy choice safe?",
        a: "The cut property: the cheapest edge leaving any set of points belongs to some minimum spanning tree.",
      },
      {
        q: "Far more points?",
        a: "Only near neighbours in eight directions can matter for Manhattan distance, which leaves O(n) candidate edges and an O(n log n) method.",
      },
    ],
  },
  {
    chapter: 20,
    slug: "find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree",
    prompt:
      "For a weighted connected graph, list the **positions** of edges that are in every minimum spanning tree (critical), and of those in some but not all (pseudo-critical). Return `[critical, pseudo]`.",
    constraints: [
      "2 ≤ n ≤ 100, nodes 0 to n − 1",
      "1 ≤ edges ≤ 200, each `[a, b, weight]`, no pair repeated",
      "1 ≤ weight ≤ 1 000",
    ],
    call: "critical_edges",
    params: ["n", "edges"],
    cases: [
      {
        args: [
          4,
          [
            [0, 1, 1],
            [1, 2, 2],
            [2, 3, 2],
            [1, 3, 2],
          ],
        ],
        want: [[0], [1, 2, 3]],
      },
      {
        args: [
          3,
          [
            [0, 1, 1],
            [1, 2, 1],
            [0, 2, 5],
          ],
        ],
        want: [[0, 1], []],
      },
    ],
    spot: [
      "The questions “must it be used?” and “can it be used?” can each be answered by **building the tree again** with the edge banned or forced.",
    ],
    approaches: [
      {
        name: "List every minimum spanning tree",
        idea: "Try all sets of `n - 1` edges, keep the cheapest connected ones, then see which edges appear in all or some. Tiny graphs only.",
        code: `from itertools import combinations

def critical_edges(n, edges):
    best, trees = float("inf"), []
    for chosen in combinations(range(len(edges)), n - 1):
        group = list(range(n))
        for i in chosen:
            a, b, _ = edges[i]
            old, new = group[a], group[b]
            group = [new if g == old else g for g in group]
        if len(set(group)) != 1:
            continue
        cost = sum(edges[i][2] for i in chosen)
        if cost < best:
            best, trees = cost, []
        if cost == best:
            trees.append(set(chosen))
    every = set.intersection(*trees)
    some = set.union(*trees)
    return [sorted(every), sorted(some - every)]`,
        time: "Exponential",
        space: "Exponential",
      },
      {
        name: "Ban it, then force it",
        idea: "Without the edge, if the best tree costs more (or cannot be built), it is critical. Otherwise, if building with it taken first still reaches the minimum, it is pseudo-critical.",
        code: `def critical_edges(n, edges):
    by_weight = sorted(range(len(edges)), key=lambda i: edges[i][2])

    def cost(skip=None, force=None):
        parent = list(range(n))

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        total, used = 0, 0
        order = by_weight if force is None else [force] + by_weight
        for i in order:
            if i == skip:
                continue
            a, b, weight = edges[i]
            x, y = find(a), find(b)
            if x != y:
                parent[x] = y
                total += weight
                used += 1
        return total if used == n - 1 else float("inf")

    best = cost()
    critical, pseudo = [], []
    for i in range(len(edges)):
        if cost(skip=i) > best:
            critical.append(i)
        elif cost(force=i) == best:
            pseudo.append(i)
    return [critical, pseudo]`,
        time: "O(E²) after sorting",
        space: "O(V + E)",
      },
    ],
    edgeCases: [
      "A bridge is always critical: without it no spanning tree exists.",
      "An edge heavier than every alternative on its cycle is in neither list.",
    ],
    followUps: [
      {
        q: "Is there a faster method?",
        a: "Process edges of equal weight together on the groups formed by lighter ones; within that small graph, bridges are critical and the other group-joining edges pseudo-critical: O(E log E).",
      },
      {
        q: "When is the spanning tree unique?",
        a: "Certainly when all weights differ, and more generally when the pseudo-critical list is empty.",
      },
    ],
  },
  {
    chapter: 21,
    slug: "combination-sum",
    prompt:
      "Return every **combination** of the given numbers that adds to `target`. Each number may be used any number of times; the same numbers in a different order are the same combination.",
    constraints: ["1 ≤ candidates ≤ 30, all different", "2 ≤ candidate ≤ 40", "1 ≤ target ≤ 40"],
    call: "combinations_for",
    params: ["candidates", "target"],
    cases: [
      { args: [[2, 3, 6, 7], 7], want: [[2, 2, 3], [7]] },
      { args: [[5], 3], want: [] },
    ],
    spot: [
      "“Return **all** combinations” with small limits: **backtracking**.",
      "To count each combination once, choose numbers in a fixed order: never go back to an earlier candidate.",
    ],
    approaches: [
      {
        name: "Decide how many of each",
        idea: "For each candidate try 0, 1, 2, … copies, then check the total at the end. No pruning.",
        code: `from itertools import product

def combinations_for(candidates, target):
    out = []
    for counts in product(*(range(target // c + 1) for c in candidates)):
        if sum(c * k for c, k in zip(candidates, counts)) == target:
            out.append([c for c, k in zip(candidates, counts) for _ in range(k)])
    return out`,
        time: "Product of (target / candidate + 1) over all candidates",
        space: "O(target / smallest)",
      },
      {
        name: "Backtracking with pruning",
        idea: "Add a candidate, recurse from the same index (reuse is allowed), then remove it. With candidates sorted, stop as soon as one is too big.",
        code: `def combinations_for(candidates, target):
    candidates = sorted(candidates)
    out, chosen = [], []

    def extend(start, left):
        if left == 0:
            out.append(chosen[:])
            return
        for i in range(start, len(candidates)):
            if candidates[i] > left:
                break
            chosen.append(candidates[i])
            extend(i, left - candidates[i])
            chosen.pop()

    extend(0, target)
    return out`,
        time: "Exponential, bounded by the search tree",
        space: "O(target / smallest) besides the answer",
      },
      {
        name: "Build up all sums",
        idea: "For each candidate, extend the combinations of every smaller total. It reuses partial work but stores all of it.",
        code: `def combinations_for(candidates, target):
    ways = [[] for _ in range(target + 1)]
    ways[0] = [[]]
    for c in candidates:
        for total in range(c, target + 1):
            ways[total] += [combo + [c] for combo in ways[total - c]]
    return ways[target]`,
        time: "Proportional to all combinations for all totals",
        space: "Same",
      },
    ],
    edgeCases: [
      "No combination gives an empty list, not a list holding an empty list.",
      "Append a **copy** of the current choice; the same list is changed afterwards.",
    ],
    followUps: [
      {
        q: "Each number may be used once, and the input has repeats.",
        a: "Recurse from `i + 1`, and at one depth skip a value equal to the previous one.",
      },
      {
        q: "Only the number of combinations is wanted.",
        a: "Dynamic programming with counts, looping over candidates on the outside: O(candidates · target).",
      },
    ],
  },
  {
    chapter: 21,
    slug: "n-queens",
    prompt:
      "Place `n` queens on an `n × n` board so that no two share a row, column or diagonal. Return **every** board, as rows of `Q` and `.`.",
    constraints: ["1 ≤ n ≤ 9", "Any order."],
    call: "solve",
    params: ["n"],
    cases: [
      {
        args: [4],
        want: [
          [".Q..", "...Q", "Q...", "..Q."],
          ["..Q.", "Q...", "...Q", ".Q.."],
        ],
      },
      { args: [1], want: [["Q"]] },
      { args: [3], want: [] },
    ],
    spot: [
      "Place pieces under constraints and list all solutions: **backtracking**, one row at a time.",
      "Conflicts can be tested in O(1): cells on a diagonal share `row - col` or `row + col`.",
    ],
    approaches: [
      {
        name: "Try every column permutation",
        idea: "One queen per row in different columns is a permutation; keep those with no diagonal clash.",
        code: `from itertools import permutations

def solve(n):
    boards = []
    for cols in permutations(range(n)):
        if len({r - c for r, c in enumerate(cols)}) == n and len(
            {r + c for r, c in enumerate(cols)}
        ) == n:
            boards.append(["." * c + "Q" + "." * (n - c - 1) for c in cols])
    return boards`,
        time: "O(n! · n)",
        space: "O(n) besides the answer",
      },
      {
        name: "Backtrack, pruning attacked squares",
        idea: "Keep sets of used columns and diagonals. A bad placement is rejected immediately, cutting off everything below it.",
        code: `def solve(n):
    boards, placed = [], []
    columns, down, up = set(), set(), set()

    def place(r):
        if r == n:
            boards.append(["." * c + "Q" + "." * (n - c - 1) for c in placed])
            return
        for c in range(n):
            if c in columns or r - c in down or r + c in up:
                continue
            columns.add(c)
            down.add(r - c)
            up.add(r + c)
            placed.append(c)
            place(r + 1)
            placed.pop()
            columns.remove(c)
            down.remove(r - c)
            up.remove(r + c)

    place(0)
    return boards`,
        time: "O(n!) upper bound, far fewer in practice",
        space: "O(n) besides the answer",
      },
      {
        name: "Bit masks",
        idea: "Three integers record attacked columns in the current row. Moving down a row shifts the diagonal masks. `free & -free` picks one free column.",
        code: `def solve(n):
    boards, placed = [], []

    def place(columns, left, right):
        if len(placed) == n:
            boards.append(["." * c + "Q" + "." * (n - c - 1) for c in placed])
            return
        free = ~(columns | left | right) & ((1 << n) - 1)
        while free:
            bit = free & -free
            free -= bit
            placed.append(bit.bit_length() - 1)
            place(columns | bit, (left | bit) << 1, (right | bit) >> 1)
            placed.pop()

    place(0, 0, 0)
    return boards`,
        time: "Same search, much cheaper steps",
        space: "O(n) besides the answer",
      },
    ],
    edgeCases: [
      "`n = 2` and `n = 3` have no solution.",
      "Undo every change after the recursive call.",
    ],
    followUps: [
      {
        q: "Only count the solutions.",
        a: "Same search without building boards. Use left-right symmetry to search half the first row.",
      },
      {
        q: "Is there a formula?",
        a: "No simple formula is known for the number of solutions. A single solution for n ≥ 4 can be written down directly.",
      },
    ],
  },
  {
    chapter: 22,
    slug: "single-number",
    prompt:
      "Every value appears **twice** except one, which appears once. Find it, using constant extra space.",
    constraints: ["1 ≤ length ≤ 30 000", "−30 000 ≤ value ≤ 30 000"],
    call: "single",
    params: ["nums"],
    cases: [
      { args: [[4, 1, 2, 1, 2]], want: 4 },
      { args: [[-7]], want: -7 },
    ],
    spot: [
      "Things that **cancel in pairs**, with O(1) space demanded: **XOR**, since `a ^ a = 0` and `a ^ 0 = a`.",
    ],
    approaches: [
      {
        name: "Count each value",
        idea: "Clear and linear, but it uses memory for the counts.",
        code: `from collections import Counter

def single(nums):
    return next(x for x, count in Counter(nums).items() if count == 1)`,
        time: "O(n)",
        space: "O(n)",
      },
      {
        name: "Sort and check pairs",
        idea: "After sorting, pairs sit together; the first mismatch is the single one.",
        code: `def single(nums):
    nums = sorted(nums)
    for i in range(0, len(nums) - 1, 2):
        if nums[i] != nums[i + 1]:
            return nums[i]
    return nums[-1]`,
        time: "O(n log n)",
        space: "O(n) for the copy, O(1) if sorted in place",
      },
      {
        name: "XOR everything",
        idea: "XOR is commutative and associative, so pairs cancel wherever they are and the single value remains. It works for negative numbers too.",
        code: `def single(nums):
    result = 0
    for x in nums:
        result ^= x
    return result`,
        time: "O(n)",
        space: "O(1)",
      },
    ],
    edgeCases: ["One element is the answer.", "0 may be the single value."],
    followUps: [
      {
        q: "Two values appear once, the rest twice.",
        a: "XOR everything to get `a ^ b`. Take any set bit of it, split the numbers by that bit and XOR each half.",
      },
      {
        q: "Every value appears three times except one.",
        a: "Count each bit position modulo 3, then rebuild the number (handling the sign bit in Python).",
      },
    ],
  },
  {
    chapter: 22,
    slug: "counting-bits",
    prompt: "For every number from 0 to `n`, return how many **1 bits** its binary form has.",
    constraints: ["0 ≤ n ≤ 100 000", "Aim for O(n) without a built-in count."],
    call: "count_bits",
    params: ["n"],
    cases: [
      { args: [5], want: [0, 1, 1, 2, 1, 2] },
      { args: [0], want: [0] },
    ],
    spot: [
      "Each answer is closely related to the answer for a **smaller number**: dynamic programming over bits.",
    ],
    approaches: [
      {
        name: "Count each number separately",
        idea: "Convert to binary and count the ones.",
        code: `def count_bits(n):
    return [bin(i).count("1") for i in range(n + 1)]`,
        time: "O(n log n)",
        space: "O(1) besides the answer",
      },
      {
        name: "Clear the lowest bit",
        idea: "`i & (i - 1)` is `i` without its lowest 1, a smaller number already solved.",
        code: `def count_bits(n):
    bits = [0] * (n + 1)
    for i in range(1, n + 1):
        bits[i] = bits[i & (i - 1)] + 1
    return bits`,
        time: "O(n)",
        space: "O(1) besides the answer",
      },
      {
        name: "Drop the last bit",
        idea: "`i >> 1` removes the last bit; add it back if it was 1.",
        code: `def count_bits(n):
    bits = [0] * (n + 1)
    for i in range(1, n + 1):
        bits[i] = bits[i >> 1] + (i & 1)
    return bits`,
        time: "O(n)",
        space: "O(1) besides the answer",
      },
    ],
    edgeCases: ["`n = 0` returns a list with one 0.", "The list has `n + 1` entries."],
    followUps: [
      {
        q: "Total number of 1 bits from 0 to n, for n up to 10¹⁸?",
        a: "Count each bit position: in every block of `2^(k+1)` numbers, bit `k` is set in `2^k` of them. O(log n).",
      },
      {
        q: "Test whether a number is a power of two.",
        a: "`n > 0 and n & (n - 1) == 0`: exactly one bit is set.",
      },
    ],
  },
];
