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
}

# For problems whose answer may come in any order.
ANY_ORDER = {
    "3sum": lambda out: sorted(sorted(t) for t in out),
    "group-anagrams": lambda out: sorted(sorted(g) for g in out),
}


def check(problem):
    slug = problem["slug"]
    norm = ANY_ORDER.get(slug, lambda out: out)
    functions = []
    for code in problem["codes"]:
        namespace = {}
        exec(code, namespace)
        functions.append(namespace[problem["call"]])

    def run(fn, args):
        # Through JSON, so that tuples compare equal to the lists they were written as.
        return norm(json.loads(json.dumps(fn(*copy.deepcopy(args)))))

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
