"""Runs every approach of the worked DSA problems (see solutions.test.ts).

Reads the JSON file named by the first argument: [{slug, call, cases, codes}]. Prints
{slug: message} for each problem where an approach gives a wrong answer on a written example,
or disagrees with the first approach on a random input.
"""

import copy
import json
import random
import sys

ROUNDS = 300


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def linked(values):
    head = None
    for v in reversed(values):
        head = ListNode(v, head)
    return head


def unlinked(head):
    out = []
    while head:
        out.append(head.val)
        assert len(out) <= 1000, "the list loops"
        head = head.next
    return out


# Problems whose first argument and result are linked lists, written here as arrays.
LINKED = {"reverse-linked-list", "remove-nth-node-from-end-of-list"}


def letters(r, alphabet, lo, hi):
    return "".join(r.choice(alphabet) for _ in range(r.randint(lo, hi)))


def ints(r, lo, hi, at_least, at_most):
    return [r.randint(lo, hi) for _ in range(r.randint(at_least, at_most))]


def two_sum(r):
    """Exactly one pair adds up to the target, as the problem promises."""
    while True:
        nums = ints(r, -9, 9, 2, 8)
        i, j = r.sample(range(len(nums)), 2)
        target = nums[i] + nums[j]
        n = len(nums)
        pairs = sum(nums[a] + nums[b] == target for a in range(n) for b in range(a + 1, n))
        if pairs == 1:
            return [nums, target]


def intervals(r):
    out = []
    for _ in range(r.randint(1, 8)):
        start = r.randint(0, 20)
        out.append([start, start + r.randint(0, 6)])
    return [out]


def rotated(r):
    nums = sorted(r.sample(range(-20, 20), r.randint(1, 10)))
    k = r.randrange(len(nums))
    target = r.choice(nums) if r.random() < 0.6 else r.randint(-22, 22)
    return [nums[k:] + nums[:k], target]


def koko(r):
    piles = ints(r, 1, 30, 1, 6)
    return [piles, r.randint(len(piles), 40)]


def grid(r, values, square=False):
    rows = r.randint(1, 5)
    cols = rows if square else r.randint(1, 5)
    return [[r.choice(values) for _ in range(cols)] for _ in range(rows)]


def list_and_n(r):
    nums = ints(r, -9, 9, 1, 8)
    return [nums, r.randint(1, len(nums))]


def expression(r):
    out = str(r.randint(0, 20))
    for _ in range(r.randint(0, 4)):
        out += r.choice("+-*") + str(r.randint(0, 20))
    return [out]


def base_and_power(r):
    x = r.choice([-3.0, -2.0, -1.5, -0.5, 0.0, 0.5, 1.0, 1.1, 2.0, 3.0])
    return [x, r.randint(0 if x == 0 else -12, 12)]


def windows(r):
    nums = ints(r, -9, 9, 1, 10)
    return [nums, r.randint(1, len(nums))]


# Random arguments for each problem, inside its constraints and small enough for brute force.
INPUTS = {
    "contains-duplicate": lambda r: [ints(r, -6, 6, 1, 8)],
    "product-of-array-except-self": lambda r: [ints(r, -4, 4, 2, 7)],
    "best-time-to-buy-and-sell-stock": lambda r: [ints(r, 0, 20, 1, 10)],
    "3sum": lambda r: [ints(r, -5, 5, 3, 9)],
    "two-sum": two_sum,
    "group-anagrams": lambda r: [[letters(r, "abc", 0, 3) for _ in range(r.randint(1, 8))]],
    "koko-eating-bananas": koko,
    "search-in-rotated-sorted-array": rotated,
    "merge-intervals": intervals,
    "sort-colors": lambda r: [ints(r, 0, 2, 1, 10)],
    "longest-substring-without-repeating-characters": lambda r: [letters(r, "abcd ", 0, 10)],
    "minimum-window-substring": lambda r: [letters(r, "abc", 1, 10), letters(r, "abc", 1, 4)],
    "spiral-matrix": lambda r: [grid(r, range(-9, 10))],
    "rotate-image": lambda r: [grid(r, range(-9, 10), square=True)],
    "reverse-linked-list": lambda r: [ints(r, -9, 9, 0, 8)],
    "remove-nth-node-from-end-of-list": list_and_n,
    "daily-temperatures": lambda r: [ints(r, 30, 40, 1, 10)],
    "largest-rectangle-in-histogram": lambda r: [ints(r, 0, 8, 1, 10)],
    "rotting-oranges": lambda r: [grid(r, [0, 1, 1, 1, 2])],
    "sliding-window-maximum": windows,
    "powx-n": base_and_power,
    "different-ways-to-add-parentheses": expression,
    "coin-change": lambda r: [r.sample(range(1, 10), r.randint(1, 3)), r.randint(0, 20)],
    "longest-increasing-subsequence": lambda r: [ints(r, -9, 9, 1, 10)],
}

# For problems whose answer may come in any order.
ANY_ORDER = {
    "3sum": lambda out: sorted(sorted(t) for t in out),
    "group-anagrams": lambda out: sorted(sorted(g) for g in out),
    "different-ways-to-add-parentheses": sorted,
    # Different multiplication orders differ in the last bits.
    "powx-n": lambda out: float(f"{out:.9g}"),
}


def check(problem):
    slug = problem["slug"]
    norm = ANY_ORDER.get(slug, lambda out: out)
    functions = []
    for code in problem["codes"]:
        namespace = {"ListNode": ListNode}
        exec(code, namespace)
        functions.append(namespace[problem["call"]])

    def run(fn, args):
        # Through JSON, so that tuples compare equal to the lists they were written as.
        args = copy.deepcopy(args)
        if slug in LINKED:
            return norm(unlinked(fn(linked(args[0]), *args[1:])))
        return norm(json.loads(json.dumps(fn(*args))))

    for case in problem["cases"]:
        for i, fn in enumerate(functions):
            got = run(fn, case["args"])
            if got != norm(case["want"]):
                return f"approach {i + 1} on {case['args']}: {got}, expected {case['want']}"
    rng = random.Random(slug)
    for _ in range(ROUNDS):
        args = INPUTS[slug](rng)
        first = run(functions[0], args)
        for i, fn in enumerate(functions[1:], 2):
            got = run(fn, args)
            if got != first:
                return f"approach {i} on {args}: {got}, approach 1 says {first}"
    return None


with open(sys.argv[1]) as f:
    problems = json.load(f)

errors = {}
for problem in problems:
    try:
        message = check(problem)
    except Exception as e:
        message = f"{type(e).__name__}: {e}"
    if message:
        errors[problem["slug"]] = message
print(json.dumps(errors))
