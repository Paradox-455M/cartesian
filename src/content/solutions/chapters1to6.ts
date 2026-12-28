import type { DsaSolution } from "./types";

export const chapters1to6: DsaSolution[] = [
  {
    chapter: 1,
    slug: "contains-duplicate",
    prompt: "Given a list of integers, say whether any value appears **more than once**.",
    constraints: ["1 ≤ length ≤ 100 000", "Values may be negative."],
    call: "has_duplicate",
    params: ["nums"],
    cases: [
      { args: [[4, 1, 7, 1]], want: true },
      { args: [[3, 9, 2]], want: false },
      { args: [[5]], want: false },
    ],
    spot: [
      "The question is only **have I seen this before?** That is membership, which a hash set answers in average O(1).",
      "Only yes or no is wanted, not positions or counts, so a set is enough and a dictionary is more than you need.",
    ],
    approaches: [
      {
        name: "Compare every pair",
        idea: "Check each value against every later one. It needs no extra memory, but 100 000 values make about 5 billion comparisons.",
        code: `def has_duplicate(nums):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] == nums[j]:
                return True
    return False`,
        time: "O(n²)",
        space: "O(1)",
      },
      {
        name: "Sort, then look at neighbours",
        idea: "Sorting puts equal values side by side, so one pass over neighbouring pairs finds them. Worth knowing for when hashing is ruled out.",
        code: `def has_duplicate(nums):
    ordered = sorted(nums)
    return any(a == b for a, b in zip(ordered, ordered[1:]))`,
        time: "O(n log n)",
        space: "O(n) for the sorted copy",
      },
      {
        name: "Remember what you have seen",
        idea: "Walk once, asking the set before adding to it. It can stop at the first repeat, and it works on a stream you cannot sort.",
        code: `def has_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False`,
        time: "O(n) on average",
        space: "O(n)",
      },
    ],
    edgeCases: [
      "One element: there is no pair, so the answer is no.",
      "All values equal: the set version stops at the second one.",
    ],
    followUps: [
      {
        q: "What if a repeat only counts when the two are at most `k` positions apart?",
        a: "Keep a set of the last `k` values only: add the new one and remove the one that fell out. O(n) time, O(k) space.",
      },
      {
        q: "The values do not fit in memory. What now?",
        a: "Sort on disk (external merge sort) and scan, or split by hash into files small enough to check one at a time. A Bloom filter can rule values out but cannot confirm a repeat.",
      },
    ],
  },
  {
    chapter: 1,
    slug: "product-of-array-except-self",
    prompt:
      "For each position, return the product of **all the other** numbers. Do it without division.",
    constraints: [
      "2 ≤ length ≤ 100 000",
      "Division is not allowed, so zeros need no special case.",
      "Every prefix and suffix product fits in a 32-bit integer.",
    ],
    call: "product_except_self",
    params: ["nums"],
    cases: [
      { args: [[2, 3, 4, 5]], want: [60, 40, 30, 24] },
      { args: [[1, 0, 3]], want: [0, 3, 0] },
      { args: [[0, 0]], want: [0, 0] },
    ],
    spot: [
      "Each answer is **everything to the left** combined with **everything to the right**. That split calls for prefix and suffix totals.",
      "The same work is repeated between neighbouring positions, so carry it along instead of recomputing it.",
    ],
    approaches: [
      {
        name: "Multiply the others each time",
        idea: "The direct reading of the question: for every position, multiply everything else.",
        code: `def product_except_self(nums):
    out = []
    for i in range(len(nums)):
        product = 1
        for j, x in enumerate(nums):
            if j != i:
                product *= x
        out.append(product)
    return out`,
        time: "O(n²)",
        space: "O(1) besides the answer",
      },
      {
        name: "Prefix and suffix arrays",
        idea: "`left[i]` is the product before `i` and `right[i]` the product after it. Each is built in one pass, and the answer is their product.",
        code: `def product_except_self(nums):
    n = len(nums)
    left, right = [1] * n, [1] * n
    for i in range(1, n):
        left[i] = left[i - 1] * nums[i - 1]
    for i in range(n - 2, -1, -1):
        right[i] = right[i + 1] * nums[i + 1]
    return [a * b for a, b in zip(left, right)]`,
        time: "O(n)",
        space: "O(n)",
      },
      {
        name: "One output array and a running product",
        idea: "Write the prefix products straight into the answer, then walk backwards keeping the suffix product in one variable. Same idea, without the two helper arrays.",
        code: `def product_except_self(nums):
    out = [1] * len(nums)
    before = 1
    for i, x in enumerate(nums):
        out[i] = before
        before *= x
    after = 1
    for i in range(len(nums) - 1, -1, -1):
        out[i] *= after
        after *= nums[i]
    return out`,
        time: "O(n)",
        space: "O(1) besides the answer",
      },
    ],
    edgeCases: [
      "One zero: every answer is 0 except at the zero itself.",
      "Two or more zeros: every answer is 0.",
      "Negative numbers need nothing special.",
    ],
    followUps: [
      {
        q: "Why is dividing the total product a weak answer?",
        a: "It is ruled out here, and it also breaks on zeros: you would have to count them and handle the cases separately.",
      },
      {
        q: "Where else does the prefix and suffix idea work?",
        a: "Anywhere each position needs a summary of both sides: trapping rain water uses the highest bar on each side, and splitting an array uses the sum on each side.",
      },
    ],
  },
  {
    chapter: 2,
    slug: "best-time-to-buy-and-sell-stock",
    prompt:
      "Given a price for each day, buy on one day and sell on a **later** day. Return the largest profit, or 0 if no trade makes money.",
    constraints: ["1 ≤ days ≤ 100 000", "0 ≤ price ≤ 10 000", "At most one purchase and one sale."],
    call: "max_profit",
    params: ["prices"],
    cases: [
      { args: [[8, 2, 6, 3, 9, 1]], want: 7, note: "Buy at 2, sell at 9." },
      { args: [[9, 7, 4]], want: 0, note: "Prices only fall." },
    ],
    spot: [
      "You want the largest `later − earlier`. Order matters, so sorting is out.",
      "Fix the selling day, and the best buying day is simply the **cheapest one so far**. One running minimum is all the memory needed.",
    ],
    approaches: [
      {
        name: "Try every pair of days",
        idea: "Every buying day with every later selling day.",
        code: `def max_profit(prices):
    best = 0
    for buy in range(len(prices)):
        for sell in range(buy + 1, len(prices)):
            best = max(best, prices[sell] - prices[buy])
    return best`,
        time: "O(n²)",
        space: "O(1)",
      },
      {
        name: "Keep the cheapest price so far",
        idea: "At each day, the best sale today is today's price minus the lowest price seen. Update both as you go.",
        code: `def max_profit(prices):
    cheapest, best = prices[0], 0
    for price in prices:
        cheapest = min(cheapest, price)
        best = max(best, price - cheapest)
    return best`,
        time: "O(n)",
        space: "O(1)",
      },
    ],
    edgeCases: [
      "One day: no trade is possible, so 0.",
      "The overall lowest price may come after the best sale, which is why `max - min` is wrong.",
    ],
    followUps: [
      {
        q: "What if you may trade as many times as you like, holding one share at a time?",
        a: "Add up every rise: `sum(max(0, b - a))` over neighbouring days. Any longer climb is the sum of its daily steps.",
      },
      {
        q: "How does this relate to maximum subarray?",
        a: "The profit of a trade is the sum of the daily changes between the two days, so the best trade is the best subarray of the changes (or empty).",
      },
    ],
  },
  {
    chapter: 2,
    slug: "3sum",
    prompt:
      "Return every set of **three values** from the list, taken from three different positions, that adds to zero. No triple may appear twice.",
    constraints: [
      "3 ≤ length ≤ 3 000",
      "−100 000 ≤ value ≤ 100 000",
      "The order of the triples and of the values inside them does not matter.",
    ],
    call: "three_sum",
    params: ["nums"],
    cases: [
      {
        args: [[-2, 0, 1, 1, 2]],
        want: [
          [-2, 0, 2],
          [-2, 1, 1],
        ],
      },
      { args: [[0, 0, 0, 0]], want: [[0, 0, 0]] },
      { args: [[1, 2, 3]], want: [] },
    ],
    spot: [
      "Three-value sum: fix one value and the rest is a **two-sum** for its negation.",
      "Only values are returned, not positions, so you are free to **sort**, which enables two pointers and makes skipping duplicates easy.",
      "A length of 3 000 allows O(n²) but not O(n³).",
    ],
    approaches: [
      {
        name: "Try every triple",
        idea: "Three nested loops, with a set of sorted triples to drop repeats.",
        code: `def three_sum(nums):
    found = set()
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                if nums[i] + nums[j] + nums[k] == 0:
                    found.add(tuple(sorted((nums[i], nums[j], nums[k]))))
    return [list(t) for t in found]`,
        time: "O(n³)",
        space: "O(number of triples)",
      },
      {
        name: "Fix one, hash the rest",
        idea: "For each first value, walk the values after it and ask whether the value that completes the triple was already seen.",
        code: `def three_sum(nums):
    found = set()
    for i, first in enumerate(nums):
        seen = set()
        for second in nums[i + 1 :]:
            third = -first - second
            if third in seen:
                found.add(tuple(sorted((first, second, third))))
            seen.add(second)
    return [list(t) for t in found]`,
        time: "O(n²) on average",
        space: "O(n + number of triples)",
      },
      {
        name: "Sort and close in with two pointers",
        idea: "After sorting, fix `nums[i]` and search the rest from both ends: too small a sum moves the left pointer up, too large moves the right down. Skipping equal neighbours removes duplicates without a set.",
        code: `def three_sum(nums):
    nums = sorted(nums)
    out = []
    for i, first in enumerate(nums):
        if first > 0:
            break
        if i and first == nums[i - 1]:
            continue
        lo, hi = i + 1, len(nums) - 1
        while lo < hi:
            total = first + nums[lo] + nums[hi]
            if total < 0:
                lo += 1
            elif total > 0:
                hi -= 1
            else:
                out.append([first, nums[lo], nums[hi]])
                lo += 1
                while lo < hi and nums[lo] == nums[lo - 1]:
                    lo += 1
    return out`,
        time: "O(n²)",
        space: "O(n) for the sorted copy",
      },
    ],
    edgeCases: [
      "All zeros give one triple, not many.",
      "Once the fixed value is positive, no later triple can sum to zero.",
      "Fewer than three values of one sign is fine; `0, 0, 0` needs neither sign.",
    ],
    followUps: [
      {
        q: "Why is moving a pointer safe?",
        a: "If the sum is too small, the left value cannot work with any partner at or below the current right one, so it can be discarded. The same argument applies to the right.",
      },
      {
        q: "What about four values?",
        a: "Fix two and use two pointers for the other two: O(n³). In general kSum recurses down to the two-pointer case.",
      },
    ],
  },
  {
    chapter: 3,
    slug: "two-sum",
    prompt:
      "Return the **positions** of the two numbers that add up to `target`. Exactly one pair does, and one position cannot be used twice.",
    constraints: [
      "2 ≤ length ≤ 10 000",
      "Exactly one valid pair exists.",
      "Return positions, smaller first.",
    ],
    call: "two_sum",
    params: ["nums", "target"],
    cases: [
      { args: [[3, 8, 11, 4], 12], want: [1, 3] },
      { args: [[5, 5], 10], want: [0, 1] },
    ],
    spot: [
      "For each number you know exactly what partner you need: `target - x`. Looking up a known value is a **hash table** job.",
      "Positions are asked for, so sorting loses information unless you keep the original indices.",
    ],
    approaches: [
      {
        name: "Try every pair",
        idea: "Check each pair until one adds up.",
        code: `def two_sum(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]`,
        time: "O(n²)",
        space: "O(1)",
      },
      {
        name: "Sort indices, then two pointers",
        idea: "Sort the positions by their values and close in from both ends. It shows the technique, and it is the natural choice if the input already arrives sorted.",
        code: `def two_sum(nums, target):
    order = sorted(range(len(nums)), key=lambda i: nums[i])
    lo, hi = 0, len(order) - 1
    while lo < hi:
        total = nums[order[lo]] + nums[order[hi]]
        if total < target:
            lo += 1
        elif total > target:
            hi -= 1
        else:
            return sorted([order[lo], order[hi]])`,
        time: "O(n log n)",
        space: "O(n)",
      },
      {
        name: "One pass with a dictionary",
        idea: "Before storing each value, ask whether its partner is already stored. Asking first is what stops a number pairing with itself.",
        code: `def two_sum(nums, target):
    index = {}
    for i, x in enumerate(nums):
        if target - x in index:
            return [index[target - x], i]
        index[x] = i`,
        time: "O(n) on average",
        space: "O(n)",
      },
    ],
    edgeCases: [
      "Two equal values that make the target, such as `5 + 5`, work because the first is stored before the second is checked.",
      "Negative numbers and a negative target need no change.",
    ],
    followUps: [
      {
        q: "The array is already sorted and you may use only O(1) space.",
        a: "Two pointers from the ends, with no sorting step: O(n) time.",
      },
      {
        q: "The pair is requested many times for different targets.",
        a: "Build the value-to-positions dictionary once. Each query is then one pass over the values with average O(1) lookups.",
      },
    ],
  },
  {
    chapter: 3,
    slug: "group-anagrams",
    prompt:
      "Group the words that are **anagrams** of each other: the same letters, the same number of times, in any order.",
    constraints: [
      "1 ≤ words ≤ 10 000",
      "0 ≤ word length ≤ 100",
      "Lowercase English letters only.",
      "Groups and words may be returned in any order.",
    ],
    call: "group_anagrams",
    params: ["words"],
    cases: [
      {
        args: [["pat", "tap", "cow", "apt"]],
        want: [["pat", "tap", "apt"], ["cow"]],
      },
      { args: [[""]], want: [[""]] },
    ],
    spot: [
      "“Group things that are equivalent” means: invent a **key** that is the same for equivalent items, and collect by it in a dictionary.",
      "Order of letters is irrelevant, so the key must erase order: sorted letters, or a count of each letter.",
    ],
    approaches: [
      {
        name: "Compare with each group",
        idea: "Put each word in the first group whose letter counts match, or start a new group. Slow when there are many groups.",
        code: `from collections import Counter

def group_anagrams(words):
    groups = []
    for word in words:
        for group in groups:
            if Counter(group[0]) == Counter(word):
                group.append(word)
                break
        else:
            groups.append([word])
    return groups`,
        time: "O(n² · k) for n words of length k",
        space: "O(n · k)",
      },
      {
        name: "Sorted letters as the key",
        idea: "Anagrams sort to the same string, so one dictionary lookup places each word.",
        code: `from collections import defaultdict

def group_anagrams(words):
    groups = defaultdict(list)
    for word in words:
        groups["".join(sorted(word))].append(word)
    return list(groups.values())`,
        time: "O(n · k log k)",
        space: "O(n · k)",
      },
      {
        name: "Letter counts as the key",
        idea: "With only 26 letters, count them instead of sorting. A tuple can be a dictionary key, a list cannot. It wins for long words; for short ones sorting is often just as fast in practice.",
        code: `from collections import defaultdict

def group_anagrams(words):
    groups = defaultdict(list)
    for word in words:
        counts = [0] * 26
        for letter in word:
            counts[ord(letter) - ord("a")] += 1
        groups[tuple(counts)].append(word)
    return list(groups.values())`,
        time: "O(n · (k + 26))",
        space: "O(n · (k + 26))",
      },
    ],
    edgeCases: [
      "The empty string is a word: it forms its own group.",
      "Repeated words belong to the same group and are all kept.",
    ],
    followUps: [
      {
        q: "What if the words contain any Unicode characters?",
        a: "The fixed array of 26 no longer works. Sort the characters, or use a frozen set of `(character, count)` pairs; normalise the text first so that equal-looking characters are equal.",
      },
      {
        q: "Could you use a product of primes as the key?",
        a: "It is correct with exact big integers, but the numbers grow with word length; with fixed-width integers overflow can merge different words.",
      },
    ],
  },
  {
    chapter: 4,
    slug: "koko-eating-bananas",
    prompt:
      "There are piles of bananas and `h` hours. Each hour you choose one pile and eat up to `k` from it; a smaller pile still takes the whole hour. Find the **smallest** `k` that finishes every pile in time.",
    constraints: [
      "1 ≤ piles ≤ 10 000, and piles ≤ h ≤ 1 000 000 000",
      "1 ≤ pile size ≤ 1 000 000 000",
    ],
    call: "min_speed",
    params: ["piles", "h"],
    cases: [
      { args: [[5, 9, 14], 8], want: 5 },
      { args: [[10, 20], 2], want: 20, note: "One hour per pile." },
    ],
    spot: [
      "“The smallest value that still works” where **bigger always works too**: that yes/no pattern can be binary searched.",
      "The answer lies in a known range, 1 to the biggest pile, and checking one guess is cheap.",
    ],
    approaches: [
      {
        name: "Try speeds from 1 upwards",
        idea: "The first speed that fits is the answer. With piles up to a billion this is far too slow.",
        code: `def min_speed(piles, h):
    k = 1
    while sum((p + k - 1) // k for p in piles) > h:
        k += 1
    return k`,
        time: "O(n · m) for largest pile m",
        space: "O(1)",
      },
      {
        name: "Binary search on the answer",
        idea: "Hours needed only fall as `k` rises, so search the range for the first `k` that fits. `(p + k - 1) // k` is the pile divided by `k`, rounded up, in whole numbers.",
        code: `def min_speed(piles, h):
    lo, hi = 1, max(piles)
    while lo < hi:
        mid = (lo + hi) // 2
        if sum((p + mid - 1) // mid for p in piles) <= h:
            hi = mid
        else:
            lo = mid + 1
    return lo`,
        time: "O(n log m)",
        space: "O(1)",
      },
    ],
    edgeCases: [
      "`h` equal to the number of piles forces `k` to be the largest pile.",
      "`hi = mid` keeps a working speed in range; `lo = mid + 1` drops a failing one, so the loop always shrinks.",
      "Avoid floating-point division for the rounding up.",
    ],
    followUps: [
      {
        q: "Which other problems have this shape?",
        a: "Smallest ship capacity to move packages in D days, smallest divisor under a threshold, splitting an array to minimise the largest part.",
      },
      {
        q: "Can the range be tightened?",
        a: "Yes: at least `ceil(total / h)` per hour is needed. It saves a few steps and does not change the order of growth.",
      },
    ],
  },
  {
    chapter: 4,
    slug: "search-in-rotated-sorted-array",
    prompt:
      "A sorted list of distinct numbers was **rotated**: some front part was moved to the back. Return the position of `target`, or −1. Aim for O(log n).",
    constraints: ["1 ≤ length ≤ 5 000", "All values are distinct."],
    call: "search",
    params: ["nums", "target"],
    cases: [
      { args: [[30, 40, 50, 10, 20], 10], want: 3 },
      { args: [[30, 40, 50, 10, 20], 35], want: -1 },
      { args: [[1], 1], want: 0 },
    ],
    spot: [
      "Sorted data and a demand for O(log n) means **binary search**, even though the order is broken in one place.",
      "Cut anywhere and **at least one half is still sorted**. A sorted half tells you for certain whether the target is inside it.",
    ],
    approaches: [
      {
        name: "Look at every element",
        idea: "Correct, but it ignores the order entirely.",
        code: `def search(nums, target):
    for i, x in enumerate(nums):
        if x == target:
            return i
    return -1`,
        time: "O(n)",
        space: "O(1)",
      },
      {
        name: "Find the smallest, then search",
        idea: "First binary search for the rotation point, the smallest value. Then run an ordinary binary search on whichever side can hold the target.",
        code: `def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            lo = mid + 1
        else:
            hi = mid
    start = lo
    lo, hi = 0, len(nums) - 1
    if nums[start] <= target <= nums[hi]:
        lo = start
    else:
        hi = start - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
        time: "O(log n)",
        space: "O(1)",
      },
      {
        name: "One binary search",
        idea: "At each step one side of `mid` is sorted. If the target lies within that side's ends, go there; otherwise go to the other side.",
        code: `def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        elif nums[mid] < target <= nums[hi]:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
        time: "O(log n)",
        space: "O(1)",
      },
    ],
    edgeCases: [
      "Not rotated at all: the whole array is the sorted half.",
      "Two elements: `lo` and `mid` coincide, so the test must be `<=`, not `<`.",
    ],
    followUps: [
      {
        q: "What if duplicates are allowed?",
        a: "When `nums[lo] == nums[mid] == nums[hi]` you cannot tell which half is sorted. Shrink both ends by one; the worst case becomes O(n).",
      },
      {
        q: "How would you find how far it was rotated?",
        a: "That is the position of the smallest value, found by the first loop of the second approach.",
      },
    ],
  },
  {
    chapter: 5,
    slug: "merge-intervals",
    prompt:
      "Given intervals `[start, end]`, merge all that overlap or touch, and return the result ordered by start.",
    constraints: [
      "1 ≤ intervals ≤ 10 000",
      "start ≤ end",
      "`[1, 4]` and `[4, 5]` touch and merge.",
    ],
    call: "merge",
    params: ["intervals"],
    cases: [
      {
        args: [
          [
            [8, 10],
            [1, 4],
            [3, 6],
          ],
        ],
        want: [
          [1, 6],
          [8, 10],
        ],
      },
      {
        args: [
          [
            [1, 4],
            [4, 5],
          ],
        ],
        want: [[1, 5]],
      },
    ],
    spot: [
      "Overlap questions become simple once intervals are **sorted by start**: anything that can join the current block comes next.",
      "Meetings, bookings and ranges are the same problem under different words.",
    ],
    approaches: [
      {
        name: "Merge any overlapping pair until none is left",
        idea: "Take each interval and absorb every stored one it overlaps, growing as it goes. No sorting insight needed, but it rescans constantly.",
        code: `def merge(intervals):
    done = []
    for start, end in intervals:
        changed = True
        while changed:
            changed = False
            for other in done:
                if other[0] <= end and start <= other[1]:
                    start, end = min(start, other[0]), max(end, other[1])
                    done.remove(other)
                    changed = True
                    break
        done.append([start, end])
    return sorted(done)`,
        time: "O(n²) in the worst case",
        space: "O(n)",
      },
      {
        name: "Sort by start, extend the last block",
        idea: "After sorting, an interval either overlaps the last block, which then extends to the larger end, or starts a new one.",
        code: `def merge(intervals):
    out = []
    for start, end in sorted(intervals):
        if out and start <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)
        else:
            out.append([start, end])
    return out`,
        time: "O(n log n)",
        space: "O(n)",
      },
    ],
    edgeCases: [
      "One interval inside another: take the **maximum** end, not the new one.",
      "Touching ends merge here. Check this with the interviewer; for half-open time slots they often should not.",
    ],
    followUps: [
      {
        q: "A new interval arrives in an already merged, sorted list.",
        a: "Copy those that end before it, absorb those that overlap it, copy the rest: O(n) with no sorting.",
      },
      {
        q: "How many meeting rooms are needed?",
        a: "Sort starts and ends separately and sweep, or keep a min-heap of end times. The answer is the largest number active at once.",
      },
    ],
  },
  {
    chapter: 5,
    slug: "sort-colors",
    prompt:
      "A list holds only 0, 1 and 2. Sort it **in place** without using the library sort, ideally in one pass. Return the same list.",
    constraints: ["1 ≤ length ≤ 300", "Every value is 0, 1 or 2."],
    call: "sort_colors",
    params: ["nums"],
    cases: [
      { args: [[2, 0, 1, 2, 0]], want: [0, 0, 1, 2, 2] },
      { args: [[1]], want: [1] },
    ],
    spot: [
      "Only **three distinct values**: comparison sorting's O(n log n) limit does not apply, because you can count or partition.",
      "“In place, one pass” points to partitioning with pointers that mark finished regions.",
    ],
    approaches: [
      {
        name: "Use the library sort",
        idea: "Say it first to agree on the expected output, then improve: it ignores that there are only three values.",
        code: `def sort_colors(nums):
    nums.sort()
    return nums`,
        time: "O(n log n)",
        space: "O(n) in the worst case",
      },
      {
        name: "Count, then overwrite",
        idea: "Count each value, then write them back. Simple and linear, but it reads the list more than once and cannot move records that carry other data.",
        code: `def sort_colors(nums):
    i = 0
    for value, count in enumerate([nums.count(0), nums.count(1), nums.count(2)]):
        for _ in range(count):
            nums[i] = value
            i += 1
    return nums`,
        time: "O(n)",
        space: "O(1)",
      },
      {
        name: "Dutch national flag",
        idea: "Keep 0s before `low`, 1s from `low` to `mid`, and 2s after `high`. Look at `nums[mid]` and swap it where it belongs. After swapping with `high`, do not advance: the value that arrived is unexamined.",
        code: `def sort_colors(nums):
    low, mid, high = 0, 0, len(nums) - 1
    while mid <= high:
        if nums[mid] == 0:
            nums[low], nums[mid] = nums[mid], nums[low]
            low += 1
            mid += 1
        elif nums[mid] == 2:
            nums[mid], nums[high] = nums[high], nums[mid]
            high -= 1
        else:
            mid += 1
    return nums`,
        time: "O(n), one pass",
        space: "O(1)",
      },
    ],
    edgeCases: [
      "Already sorted, or all one value.",
      "The loop runs while `mid <= high`: the element at `high` still has to be looked at.",
    ],
    followUps: [
      {
        q: "Why is it safe to advance `mid` after swapping with `low`?",
        a: "Everything between `low` and `mid` is already a 1, so the value coming back is a 1 (or `low == mid` and it is the same element).",
      },
      {
        q: "Where is this used beyond this puzzle?",
        a: "Three-way partitioning in quicksort, which handles many equal keys without degrading.",
      },
    ],
  },
  {
    chapter: 6,
    slug: "longest-substring-without-repeating-characters",
    prompt:
      "Return the length of the longest **contiguous** piece of a string with no character twice.",
    constraints: ["0 ≤ length ≤ 100 000", "Letters, digits, symbols and spaces."],
    call: "longest",
    params: ["s"],
    cases: [
      { args: ["abcbde"], want: 4, note: "`cbde`" },
      { args: ["zzzz"], want: 1 },
      { args: [""], want: 0 },
    ],
    spot: [
      "“Longest **substring** such that…” is the classic **sliding window**: grow on the right, shrink on the left when the rule breaks.",
      "The rule (no repeats) stays true for any part of a valid window, which is why the left edge never needs to move back.",
    ],
    approaches: [
      {
        name: "Check every start",
        idea: "From each start, extend until a character repeats.",
        code: `def longest(s):
    best = 0
    for i in range(len(s)):
        seen = set()
        for j in range(i, len(s)):
            if s[j] in seen:
                break
            seen.add(s[j])
        best = max(best, len(seen))
    return best`,
        time: "O(n · min(n, alphabet))",
        space: "O(min(n, alphabet))",
      },
      {
        name: "Sliding window with a set",
        idea: "The set holds the window. Before adding a character that is already in it, drop characters from the left until it is gone. Each character is added once and removed at most once.",
        code: `def longest(s):
    window = set()
    left = best = 0
    for right, ch in enumerate(s):
        while ch in window:
            window.remove(s[left])
            left += 1
        window.add(ch)
        best = max(best, right - left + 1)
    return best`,
        time: "O(n)",
        space: "O(min(n, alphabet))",
      },
      {
        name: "Jump with last positions",
        idea: "Remember where each character was last seen and move the left edge straight past it. The `max` stops the edge moving backwards for a repeat that is already outside the window.",
        code: `def longest(s):
    last = {}
    left = best = 0
    for right, ch in enumerate(s):
        if ch in last:
            left = max(left, last[ch] + 1)
        last[ch] = right
        best = max(best, right - left + 1)
    return best`,
        time: "O(n), one step per character",
        space: "O(min(n, alphabet))",
      },
    ],
    edgeCases: [
      "The empty string gives 0.",
      "`abba`: without the `max`, the left edge would jump back and count a repeat.",
      "A space is a character like any other.",
    ],
    followUps: [
      {
        q: "At most `k` distinct characters instead?",
        a: "Keep counts in a dictionary and shrink while it has more than `k` keys, deleting a key when its count reaches zero.",
      },
      {
        q: "Return the substring, not its length.",
        a: "Record the left edge whenever `best` improves, and slice once at the end.",
      },
    ],
  },
  {
    chapter: 6,
    slug: "minimum-window-substring",
    prompt:
      "Return the **shortest** piece of `s` that contains every character of `t`, counting repeats. If none does, return an empty string. When several are equally short, take the leftmost.",
    constraints: ["1 ≤ length of s, t ≤ 100 000", "Upper and lower case English letters."],
    call: "min_window",
    params: ["s", "t"],
    cases: [
      { args: ["xayybzab", "ab"], want: "ab" },
      { args: ["aab", "aab"], want: "aab" },
      { args: ["a", "aa"], want: "", note: "`s` has only one `a`." },
    ],
    spot: [
      "“Shortest substring containing…” is a sliding window that **grows until valid, then shrinks while still valid**.",
      "Validity must be cheap to update: track how many required characters are still missing instead of comparing counts each step.",
    ],
    approaches: [
      {
        name: "Try windows from shortest to longest",
        idea: "The first window that covers `t` is the answer. Each check counts the window from scratch.",
        code: `from collections import Counter

def min_window(s, t):
    need = Counter(t)
    for size in range(len(t), len(s) + 1):
        for i in range(len(s) - size + 1):
            if not need - Counter(s[i : i + size]):
                return s[i : i + size]
    return ""`,
        time: "O(n³) in the worst case",
        space: "O(n) for each window copied",
      },
      {
        name: "Sliding window with a missing count",
        idea: "`need[c]` is how many more `c` the window wants; negative means spare. `missing` counts all characters still wanted. When it hits zero, drop spare characters from the left, record the window, then give up one required character and carry on.",
        code: `from collections import Counter

def min_window(s, t):
    need = Counter(t)
    missing = len(t)
    left = 0
    start, size = 0, len(s) + 1
    for right, ch in enumerate(s):
        if need[ch] > 0:
            missing -= 1
        need[ch] -= 1
        if missing:
            continue
        while need[s[left]] < 0:
            need[s[left]] += 1
            left += 1
        if right - left + 1 < size:
            start, size = left, right - left + 1
        need[s[left]] += 1
        missing += 1
        left += 1
    return s[start : start + size] if size <= len(s) else ""`,
        time: "O(n + m)",
        space: "O(alphabet)",
      },
    ],
    edgeCases: [
      "`t` longer than `s` has no answer.",
      "Repeated characters in `t` must all be present.",
      "Upper and lower case are different characters.",
    ],
    followUps: [
      {
        q: "Why is this linear although there is a loop inside a loop?",
        a: "`left` only moves forward, so across the whole run the inner loop takes at most `n` steps in total.",
      },
      {
        q: "What if `s` is huge and `t` has very few characters?",
        a: "First filter `s` to the positions holding characters of `t`, and slide over that shorter list.",
      },
    ],
  },
];
