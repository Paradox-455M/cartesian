"""Runs the Python shown in each DSA session and compares it with a brute-force reference.

Reads {"algorithms": [{"id", "source", "input"}]} on stdin and writes {id: error or null}.
Driven by python.test.ts. Each check builds its own inputs: the session's default, then random ones.
"""

import json
import random
import sys
import traceback
from collections import deque
from heapq import heapify, heappop, heappush
from itertools import combinations, permutations
from math import ceil, inf

RUNS = 200
CHECKS = {}


def check(name):
    def register(fn):
        CHECKS[name] = fn
        return fn

    return register


def load(source, **helpers):
    """Executes a snippet with the imports and helpers it assumes, and returns its namespace."""
    ns = dict(deque=deque, heapify=heapify, heappop=heappop, heappush=heappush, inf=inf, ceil=ceil)
    ns.update(helpers)
    exec(source, ns)
    return ns


def eq(got, want, case):
    assert got == want, f"for {case!r}: got {got!r}, expected {want!r}"


def nums(rng, low=-9, high=9, most=10, least=1):
    return [rng.randint(low, high) for _ in range(rng.randint(least, most))]


def word(rng, alphabet, most=8, least=0):
    return "".join(rng.choice(alphabet) for _ in range(rng.randint(least, most)))


def cases(default, make, rng):
    yield default
    for _ in range(RUNS):
        yield make(rng)


# --- arrays, strings and numbers ---


@check("count-pairs")
def _(src, d, rng):
    f = load(src)["count_equal_pairs"]
    for a in cases(d["values"], nums, rng):
        eq(f(list(a)), sum(x == y for x, y in combinations(a, 2)), a)


@check("contains-duplicate")
def _(src, d, rng):
    f = load(src)["contains_duplicate"]
    for a in cases(d["values"], nums, rng):
        eq(f(list(a)), len(set(a)) != len(a), a)


@check("pair-sum")
def _(src, d, rng):
    f = load(src)["pair_sum"]
    make = lambda r: (sorted(nums(r)), r.randint(-18, 18))
    for a, t in cases((d["values"], d["target"]), make, rng):
        got = f(list(a), t)
        if any(x + y == t for x, y in combinations(a, 2)):
            assert got and got[0] < got[1] and a[got[0]] + a[got[1]] == t, f"{a}, {t}: {got}"
        else:
            eq(got, None, (a, t))


@check("kadane")
def _(src, d, rng):
    f = load(src)["max_subarray"]
    for a in cases(d["values"], nums, rng):
        eq(f(list(a)), max(sum(a[i:j]) for i in range(len(a)) for j in range(i + 1, len(a) + 1)), a)


@check("hash-probing")
def _(src, d, rng):
    f = load(src)["insert_all"]
    make = lambda r: (nums(r, 0, 99, 8), r.randint(9, 13))
    for keys, size in cases((d["keys"], d["size"]), make, rng):
        table = f(list(keys), size)
        eq(sorted(k for k in table if k is not None), sorted(keys), (keys, size))
        for slot, key in enumerate(table):
            if key is None:
                continue
            # Every slot between the home slot and where the key landed must be taken.
            probe = key % size
            while probe != slot:
                assert table[probe] is not None, f"{keys}: {key} is unreachable"
                probe = (probe + 1) % size


@check("two-sum-hash")
def _(src, d, rng):
    f = load(src)["two_sum"]
    make = lambda r: (nums(r), r.randint(-18, 18))
    for a, t in cases((d["values"], d["target"]), make, rng):
        got = f(list(a), t)
        if any(x + y == t for x, y in combinations(a, 2)):
            assert got and got[0] < got[1] and a[got[0]] + a[got[1]] == t, f"{a}, {t}: {got}"
        else:
            eq(got, None, (a, t))


@check("binary-search")
def _(src, d, rng):
    f = load(src)["binary_search"]
    make = lambda r: (sorted(set(nums(r))), r.randint(-10, 10))
    for a, t in cases((d["values"], d["target"]), make, rng):
        eq(f(list(a), t), a.index(t) if t in a else -1, (a, t))


@check("koko")
def _(src, d, rng):
    f = load(src)["min_speed"]

    def make(r):
        piles = nums(r, 1, 40, 6)
        return piles, r.randint(len(piles), len(piles) + 20)

    for piles, h in cases((d["piles"], d["h"]), make, rng):
        want = next(k for k in range(1, max(piles) + 1) if sum(-(-p // k) for p in piles) <= h)
        eq(f(list(piles), h), want, (piles, h))


@check("insertion-sort")
def _(src, d, rng):
    f = load(src)["insertion_sort"]
    for a in cases(d["values"], nums, rng):
        eq(f(list(a)), sorted(a), a)


@check("quicksort")
def _(src, d, rng):
    f = load(src)["quicksort"]
    for a in cases(d["values"], nums, rng):
        got = list(a)
        f(got, 0, len(got) - 1)
        eq(got, sorted(a), a)


@check("longest-unique")
def _(src, d, rng):
    f = load(src)["longest_unique"]
    for s in cases(d["s"], lambda r: word(r, "abcd", 12), rng):
        lengths = [j - i for i in range(len(s)) for j in range(i + 1, len(s) + 1) if len(set(s[i:j])) == j - i]
        eq(f(s), max(lengths, default=0), s)


@check("valid-palindrome")
def _(src, d, rng):
    f = load(src)["is_palindrome"]
    for s in cases(d["s"], lambda r: word(r, "aAb1 ,!", 9), rng):
        kept = [c.lower() for c in s if c.isalnum()]
        eq(f(s), kept == kept[::-1], s)


@check("spiral")
def _(src, d, rng):
    f = load(src)["spiral"]
    for rows, cols in cases((d["rows"], d["cols"]), lambda r: (r.randint(1, 6), r.randint(1, 6)), rng):
        grid = [[r * cols + c for c in range(cols)] for r in range(rows)]
        # Reference: take the top row, rotate what is left a quarter turn, repeat.
        rest, want = [row[:] for row in grid], []
        while rest:
            want += rest.pop(0)
            rest = [list(row) for row in zip(*rest)][::-1]
        eq(f(grid), want, (rows, cols))


@check("rotate-image")
def _(src, d, rng):
    f = load(src)["rotate"]
    for n in cases(d["n"], lambda r: r.randint(1, 6), rng):
        grid = [[r * n + c for c in range(n)] for r in range(n)]
        want = [list(row) for row in zip(*grid[::-1])]
        eq(f(grid), want, n)


@check("count-bits")
def _(src, d, rng):
    f = load(src)["count_bits"]
    for x in cases(d["x"], lambda r: r.randint(0, 65535), rng):
        eq(f(x), bin(x).count("1"), x)


@check("single-number")
def _(src, d, rng):
    f = load(src)["single_number"]

    def make(r):
        picked = r.sample(range(1, 30), r.randint(1, 5))
        a = picked + picked[1:]
        r.shuffle(a)
        return a

    for a in cases(d["values"], make, rng):
        eq(f(list(a)), next(x for x in a if a.count(x) == 1), a)


# --- linked lists ---


class ListNode:
    def __init__(self, val):
        self.val, self.next = val, None


def linked(values, tail_to=-1):
    nodes = [ListNode(v) for v in values]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if 0 <= tail_to < len(nodes):
        nodes[-1].next = nodes[tail_to]
    return nodes[0] if nodes else None


@check("reverse-list")
def _(src, d, rng):
    f = load(src)["reverse"]
    for a in cases(d["values"], nums, rng):
        node, got = f(linked(a)), []
        while node:
            got.append(node.val)
            node = node.next
        eq(got, a[::-1], a)


@check("floyd-cycle")
def _(src, d, rng):
    f = load(src)["has_cycle"]

    def make(r):
        a = nums(r, most=8)
        return a, r.randint(-1, len(a) - 1)

    for a, pos in cases((d["values"], d["pos"]), make, rng):
        eq(f(linked(a, pos)), pos >= 0, (a, pos))


# --- stacks, queues, heaps and recursion ---


@check("brackets")
def _(src, d, rng):
    f = load(src)["is_balanced"]
    for s in cases(d["text"], lambda r: word(r, "()[]{}a", 8), rng):
        rest = "".join(c for c in s if c in "()[]{}")
        while "()" in rest or "[]" in rest or "{}" in rest:
            rest = rest.replace("()", "").replace("[]", "").replace("{}", "")
        eq(f(s), rest == "", s)


@check("daily-temps")
def _(src, d, rng):
    f = load(src)["daily_temperatures"]
    for a in cases(d["temps"], nums, rng):
        want = [next((j - i for j in range(i + 1, len(a)) if a[j] > x), 0) for i, x in enumerate(a)]
        eq(f(list(a)), want, a)


@check("sliding-max")
def _(src, d, rng):
    f = load(src)["max_sliding_window"]

    def make(r):
        a = nums(r)
        return a, r.randint(1, len(a))

    for a, k in cases((d["values"], d["k"]), make, rng):
        eq(f(list(a), k), [max(a[i : i + k]) for i in range(len(a) - k + 1)], (a, k))


@check("hanoi")
def _(src, d, rng):
    for n in cases(d["disks"], lambda r: r.randint(1, 5), rng):
        pegs = {"A": list(range(n, 0, -1)), "B": [], "C": []}
        moves = []

        def move(a, b):
            disc = pegs[a].pop()
            assert not pegs[b] or pegs[b][-1] > disc, f"{n} disks: {disc} placed on a smaller disc"
            pegs[b].append(disc)
            moves.append((a, b))

        load(src, move=move)["hanoi"](n, "A", "C", "B")
        eq((pegs["C"], len(moves)), (list(range(n, 0, -1)), 2**n - 1), n)


@check("fast-power")
def _(src, d, rng):
    f = load(src)["power"]
    for x, n in cases((d["x"], d["n"]), lambda r: (r.randint(-5, 5), r.randint(0, 20)), rng):
        eq(f(x, n), x**n, (x, n))


@check("heapify")
def _(src, d, rng):
    f = load(src)["heapify"]
    for a in cases(d["values"], nums, rng):
        got = f(list(a))
        eq(sorted(got), sorted(a), a)
        assert all(got[(i - 1) // 2] <= got[i] for i in range(1, len(got))), f"{a}: not a heap {got}"


@check("kth-largest")
def _(src, d, rng):
    f = load(src)["kth_largest"]

    def make(r):
        a = nums(r)
        return a, r.randint(1, len(a))

    for a, k in cases((d["values"], d["k"]), make, rng):
        eq(f(list(a), k), sorted(a, reverse=True)[k - 1], (a, k))


# --- dynamic programming and backtracking ---


@check("lcs")
def _(src, d, rng):
    f = load(src)["lcs"]
    make = lambda r: (word(r, "ABC", 7), word(r, "ABC", 7))

    def subsequences(s):
        return {"".join(c) for n in range(len(s) + 1) for c in combinations(s, n)}

    for a, b in cases((d["a"], d["b"]), make, rng):
        eq(f(a, b), max(map(len, subsequences(a) & subsequences(b))), (a, b))


@check("coin-change")
def _(src, d, rng):
    f = load(src)["coin_change"]
    make = lambda r: (nums(r, 1, 9, 4), r.randint(0, 20))
    for coins, amount in cases((d["coins"], d["amount"]), make, rng):
        reach, used = {0}, 0
        while reach and amount not in reach:
            reach, used = {a + c for a in reach for c in coins if a + c <= amount}, used + 1
        eq(f(list(coins), amount), used if reach else -1, (coins, amount))


@check("n-queens")
def _(src, d, rng):
    def safe(cols, row, c):
        return all(c != q and abs(c - q) != row - r for r, q in enumerate(cols))

    place = load(src, safe=safe)["place"]
    for n in [d["n"], 1, 2, 3, 4, 5, 6, 7]:
        cols = []
        solvable = any(
            len({r + c for r, c in enumerate(p)}) == n == len({r - c for r, c in enumerate(p)})
            for p in permutations(range(n))
        )
        eq(place(n, 0, cols), solvable, n)
        if solvable:
            assert len(cols) == n and all(safe(cols[:r], r, c) for r, c in enumerate(cols)), cols


@check("subsets")
def _(src, d, rng):
    f = load(src)["subsets"]
    for a in cases(d["values"], lambda r: r.sample(range(20), r.randint(0, 4)), rng):
        want = sorted(list(c) for n in range(len(a) + 1) for c in combinations(a, n))
        eq(sorted(f(list(a))), want, a)


# --- trees and tries ---


class Node:
    def __init__(self, val):
        self.val, self.left, self.right = val, None, None


def tree(slots, i=0):
    """Slots use array layout: the children of i are at 2i+1 and 2i+2."""
    if i >= len(slots) or slots[i] is None:
        return None
    node = Node(slots[i])
    node.left, node.right = tree(slots, 2 * i + 1), tree(slots, 2 * i + 2)
    return node


def inorder_values(node):
    return inorder_values(node.left) + [node.val] + inorder_values(node.right) if node else []


def height(node):
    return 1 + max(height(node.left), height(node.right)) if node else 0


def random_slots(r):
    return [r.randint(0, 30) if i == 0 or r.random() < 0.7 else None for i in range(r.randint(1, 15))]


@check("inorder")
def _(src, d, rng):
    f = load(src)["inorder"]
    for slots in cases(d["slots"], random_slots, rng):
        out = []
        f(tree(slots), out)
        eq(out, inorder_values(tree(slots)), slots)


@check("max-depth")
def _(src, d, rng):
    f = load(src)["max_depth"]
    for slots in cases(d["slots"], random_slots, rng):
        eq(f(tree(slots)), height(tree(slots)), slots)


@check("validate-bst")
def _(src, d, rng):
    f = load(src)["valid"]
    for slots in cases(d["slots"], random_slots, rng):
        values = inorder_values(tree(slots))
        eq(f(tree(slots)), all(a < b for a, b in zip(values, values[1:])), slots)


@check("bst-insert")
def _(src, d, rng):
    f = load(src, Node=Node)["insert"]
    for keys in cases(d["keys"], lambda r: r.sample(range(99), r.randint(1, 12)), rng):
        root = None
        for key in keys:
            root = f(root, key)
        eq(inorder_values(root), sorted(keys), keys)


class TrieNode:
    def __init__(self):
        self.children, self.is_word = {}, False


def add_word(root, text):
    for ch in text:
        root = root.children.setdefault(ch, TrieNode())
    root.is_word = True


def words_in(node, prefix=""):
    found = [prefix] if node.is_word else []
    for ch, child in node.children.items():
        found += words_in(child, prefix + ch)
    return found


def random_words(r):
    return [word(r, "abc", 4, 1) for _ in range(r.randint(1, 6))]


@check("trie")
def _(src, d, rng):
    f = load(src, TrieNode=TrieNode)["insert"]
    for words in cases(d["words"].split(), random_words, rng):
        root = TrieNode()
        for w in words:
            f(root, w)
        eq(sorted(words_in(root)), sorted(set(words)), words)


@check("trie-search")
def _(src, d, rng):
    f = load(src)["search"]
    make = lambda r: (random_words(r), word(r, "abc.", 4, 1))
    for words, query in cases((d["words"].split(), d["query"]), make, rng):
        root = TrieNode()
        for w in words:
            add_word(root, w)
        want = any(len(w) == len(query) and all(q in (".", c) for q, c in zip(query, w)) for w in words)
        eq(f(root, query, 0), want, (words, query))


# --- grids, union-find and graphs ---


@check("islands")
def _(src, d, rng):
    def in_bounds(grid, r, c):
        return 0 <= r < len(grid) and 0 <= c < len(grid[0])

    f = load(src, in_bounds=in_bounds)["num_islands"]

    def make(r):
        cols = r.randint(1, 6)
        return [word(r, "01", cols, cols) for _ in range(r.randint(1, 6))]

    default = [row.strip() for row in d["rows"].split(",")]
    for rows in cases(default, make, rng):
        land = {(r, c) for r, row in enumerate(rows) for c, v in enumerate(row) if v == "1"}
        count = 0
        while land:
            count += 1
            stack = [land.pop()]
            while stack:
                r, c = stack.pop()
                for n in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if n in land:
                        land.remove(n)
                        stack.append(n)
        eq(f([[int(v) for v in row] for row in rows]), count, rows)


def connected(edges, a, b):
    seen, stack = {a}, [a]
    while stack:
        u = stack.pop()
        for x, y in edges:
            for p, q in ((x, y), (y, x)):
                if p == u and q not in seen:
                    seen.add(q)
                    stack.append(q)
    return b in seen


@check("union-find")
def _(src, d, rng):
    union = load(src)["union"]
    default = (d["n"], [tuple(map(int, p.split("-"))) for p in d["unions"].split(",")])

    def make(r):
        n = r.randint(2, 8)
        return n, [(r.randrange(n), r.randrange(n)) for _ in range(r.randint(0, 10))]

    for n, pairs in cases(default, make, rng):
        parent, size, done = list(range(n)), [1] * n, []
        for a, b in pairs:
            eq(union(parent, size, a, b), not connected(done, a, b), (n, pairs))
            done.append((a, b))


def random_graph(r, connect=True):
    """Nodes and weighted edges (u, v, w), connected unless told otherwise."""
    names = "ABCDEF"[: r.randint(2, 6)]
    pairs = {(names[r.randrange(i)], names[i]) for i in range(1, len(names))} if connect else set()
    pairs |= {p for p in combinations(names, 2) if r.random() < 0.35}
    return list(names), [(u, v, r.randint(1, 9)) for u, v in sorted(pairs)]


def of(d):
    g = d["graph"]
    return [n["id"] for n in g["nodes"]], [(e["from"], e["to"], e["w"]) for e in g["edges"]]


def adjacency(nodes, edges, weighted=False, directed=False):
    graph = {n: [] for n in nodes}
    for u, v, w in edges:
        graph[u].append((v, w) if weighted else v)
        if not directed:
            graph[v].append((u, w) if weighted else u)
    return graph


def distances(nodes, edges, source, unit=False):
    """Bellman-Ford over an undirected graph."""
    dist = {n: inf for n in nodes}
    dist[source] = 0
    for _ in nodes:
        for u, v, w in edges:
            step = 1 if unit else w
            dist[v] = min(dist[v], dist[u] + step)
            dist[u] = min(dist[u], dist[v] + step)
    return dist


@check("bfs")
def _(src, d, rng):
    f = load(src)["bfs"]
    for nodes, edges in cases(of(d), random_graph, rng):
        want = distances(nodes, edges, nodes[0], unit=True)
        eq(f(adjacency(nodes, edges), nodes[0]), want, edges)


@check("dfs")
def _(src, d, rng):
    f = load(src)["dfs"]
    for nodes, edges in cases(of(d), random_graph, rng):
        graph = adjacency(nodes, edges)
        want, stack = [], [nodes[0]]
        while stack:
            u = stack.pop()
            if u not in want:
                want.append(u)
                stack.extend(reversed(graph[u]))
        eq(f(graph, nodes[0], set(), []), want, edges)


@check("dijkstra")
def _(src, d, rng):
    f = load(src)["dijkstra"]
    for nodes, edges in cases(of(d), random_graph, rng):
        eq(f(adjacency(nodes, edges, weighted=True), nodes[0]), distances(nodes, edges, nodes[0]), edges)


@check("topo-sort")
def _(src, d, rng):
    f = load(src)["topo_order"]

    def make(r):
        nodes, edges = random_graph(r, connect=False)
        # Sometimes add a back edge, so that cycles are covered too.
        if edges and r.random() < 0.4:
            u, v, w = r.choice(edges)
            edges.append((v, u, w))
        return nodes, edges

    for nodes, edges in cases(of(d), make, rng):
        order = f(adjacency(nodes, edges, directed=True))
        fits = lambda o: all(o.index(u) < o.index(v) for u, v, _ in edges)
        if any(fits(p) for p in permutations(nodes)):
            assert sorted(order) == sorted(nodes) and fits(order), f"{edges}: bad order {order}"
        else:
            eq(order, [], edges)


def find(parent, x):
    while parent[x] != x:
        x = parent[x]
    return x


@check("redundant")
def _(src, d, rng):
    f = load(src, find=find)["redundant_connection"]
    for _, edges in cases(of(d), random_graph, rng):
        pairs = [(u, v) for u, v, _ in edges]
        want = next((e for i, e in enumerate(pairs) if connected(pairs[:i], *e)), None)
        eq(f(pairs), want, pairs)


def cheapest_tree(nodes, edges):
    """Total weight of the minimum spanning tree, by trying every set of n-1 edges."""
    return min(
        sum(w for _, _, w in picked)
        for picked in combinations(edges, len(nodes) - 1)
        if all(connected([(u, v) for u, v, _ in picked], nodes[0], n) for n in nodes)
    )


@check("kruskal")
def _(src, d, rng):
    f = load(src, find=find)["kruskal"]
    for nodes, edges in cases(of(d), random_graph, rng):
        picked = f(nodes, [(w, u, v) for u, v, w in edges])
        eq(len(picked), len(nodes) - 1, edges)
        assert all(connected([(u, v) for u, v, _ in picked], nodes[0], n) for n in nodes), picked
        if len(nodes) <= 6:
            eq(sum(w for _, _, w in picked), cheapest_tree(nodes, edges), edges)


@check("prim")
def _(src, d, rng):
    f = load(src)["prim"]
    # The default graph is too large to brute force, so only random ones are compared.
    for _ in range(RUNS):
        nodes, edges = random_graph(rng)
        eq(f(adjacency(nodes, edges, weighted=True), nodes[0]), cheapest_tree(nodes, edges), edges)
    nodes, edges = of(d)
    f(adjacency(nodes, edges, weighted=True), nodes[0])


def main():
    results = {}
    for algo in json.load(sys.stdin)["algorithms"]:
        fn = CHECKS.get(algo["id"])
        if fn is None:
            results[algo["id"]] = "no check in python_check.py"
            continue
        try:
            fn(algo["source"], algo["input"], random.Random(1))
            results[algo["id"]] = None
        except Exception:
            results[algo["id"]] = traceback.format_exc(limit=3)
    json.dump(results, sys.stdout)


main()
