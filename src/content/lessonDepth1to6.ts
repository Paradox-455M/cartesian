import type { LessonDepth } from "./lessonTypes";

export const depth1to6: Record<number, LessonDepth> = {
  1: {
    how: [
      "**Read the constraints first.** A rough rule: about 10⁸ simple operations per second in a compiled language, and often tens of times fewer in Python. So `n = 100 000` rules out O(n²), and `n ≤ 20` invites trying every subset.",
      "**Count the loop that runs most.** Find the innermost operation and ask how often it runs in total, not per iteration of the outer loop. A `while` inside a `for` can still be O(n) if its pointer only moves forward.",
      "**Price the hidden work.** `x in list`, `list.insert(0, x)`, `list.pop(0)`, slicing and `+` on strings each cost O(length).",
      "**For recursion, write the recurrence.** `T(n) = a·T(n/b) + work`. Two halves plus linear work gives O(n log n); two calls of size `n-1` gives O(2ⁿ).",
      "**Count space the same way**, including the call stack, and say whether the answer itself is counted.",
    ],
    example: {
      title: "why a doubling array appends in amortized O(1)",
      steps: [
        "Start with capacity 1. When the array is full, copy it into one twice as large.",
        "Appending 16 items copies at sizes 1, 2, 4 and 8: 15 copies in total.",
        "In general the copies form `1 + 2 + 4 + … < 2n`, so `n` appends cost under `3n` basic writes.",
        "Per append that is a constant on average, although one unlucky append costs O(n).",
        "Growing by a fixed 10 slots instead would copy about `n²/20` items: the factor, not a fixed step, is what matters.",
      ],
    },
    compare: {
      columns: ["Input size", "Time that usually fits", "Typical technique"],
      rows: [
        ["n ≤ 10", "O(n!)", "try every ordering"],
        ["n ≤ 20", "O(2ⁿ)", "subsets, backtracking, bitmask DP"],
        ["n ≤ 500", "O(n³)", "DP over pairs with a split point"],
        ["n ≤ 5 000", "O(n²)", "nested loops, 2D DP"],
        ["n ≤ 10⁶", "O(n) or O(n log n)", "hashing, sorting, two pointers, heaps"],
        ["n ≥ 10⁹", "O(log n) or O(1)", "binary search on the answer, arithmetic"],
      ],
    },
    interview: [
      {
        q: "Is `O(2n + 5)` different from `O(n)`?",
        a: "No. Constant factors and lower terms are dropped. They still matter when comparing two programs of the same order.",
      },
      {
        q: "What is the difference between worst case, average and amortized?",
        a: "Worst case is the most expensive input. Average is taken over a stated distribution of inputs (or of random choices). Amortized is the guaranteed cost per operation over any sequence, with no probability involved.",
      },
      {
        q: "Hash table lookup is O(1). Always?",
        a: "On average, with a good hash and a bounded load factor. If many keys collide it degrades towards O(n).",
      },
      {
        q: "A loop runs `i = 1, 2, 4, 8, …` up to `n`, doing `i` work each time. Total?",
        a: "`1 + 2 + 4 + … + n < 2n`, so O(n), not O(n log n).",
      },
    ],
  },
  2: {
    how: [
      "**Spot it:** the data is a sequence and the question is about pairs, ranges or running totals. Before reaching for extra structures, ask what a single pass can carry along.",
      "**Two pointers from both ends** fit sorted data (or a shape like a container) where moving one end can only make the quantity bigger or smaller, so one end can be discarded for good.",
      "**Read and write pointers** rearrange in place: everything before `write` is finished output; `read` scans ahead.",
      "**Prefix sums** answer range totals: `prefix[r] - prefix[l]` in O(1) after O(n) preparation. With a dictionary of earlier prefixes you can count ranges with a given sum, even with negative numbers.",
      "**Kadane's rule** for best subarray: the best range ending here is either this element alone or this element added to the best range ending just before.",
    ],
    example: {
      title: "removing zeros in place",
      steps: [
        "`nums = [0, 4, 0, 7, 2]`, `write = 0`. Move every non-zero forward, keeping order.",
        "`read = 0` sees 0: skip. `read = 1` sees 4: swap into position 0, `write = 1` → `[4, 0, 0, 7, 2]`.",
        "`read = 3` sees 7: swap into position 1, `write = 2` → `[4, 7, 0, 0, 2]`.",
        "`read = 4` sees 2: swap into position 2 → `[4, 7, 2, 0, 0]`.",
        "One pass, no second array, and the order of the kept values is unchanged.",
      ],
    },
    compare: {
      columns: ["Technique", "Use when", "Watch out for"],
      rows: [
        [
          "Two pointers, opposite ends",
          "sorted input, pair sums, palindromes",
          "unsorted input makes moves unsafe",
        ],
        ["Read/write pointers", "filter or compact in place", "overwriting values not yet read"],
        [
          "Sliding window",
          "contiguous range with a rule",
          "negative numbers break sum-based windows",
        ],
        [
          "Prefix sums",
          "many range queries, subarray sum equals k",
          "start with an empty prefix of 0",
        ],
        [
          "Running best (Kadane)",
          "best contiguous total",
          "all-negative input: do not start from 0",
        ],
      ],
    },
    interview: [
      {
        q: "Why can a window not be used for “subarray sums to k” with negative numbers?",
        a: "Growing the window no longer only increases the sum, so you cannot tell which edge to move. Use prefix sums with a dictionary.",
      },
      {
        q: "Array or linked list for a sequence you mostly read?",
        a: "An array: indexing is O(1) and neighbouring memory is cache friendly. A linked list wins only when you already hold the node where you insert or delete.",
      },
      {
        q: "What does `nums[::-1]` cost, and `nums.reverse()`?",
        a: "Both are O(n) time. The slice makes a new list, O(n) space; `reverse()` works in place.",
      },
      {
        q: "How do you rotate an array right by `k` in place?",
        a: "Take `k %= n`, reverse the whole array, then reverse the first `k` and the rest. O(n) time, O(1) space.",
      },
    ],
  },
  3: {
    how: [
      "**Spot it:** “have I seen…”, “how many of each…”, “group the ones that…”, or a pair where one half determines the other.",
      "**Choose the key.** It must be equal exactly for the things you want to treat as the same: the value, sorted letters, letter counts, a `(row, column)` pair, a remainder.",
      "**Choose the value.** A set for yes/no, a count for frequencies, an index for positions, a list for groups.",
      "**Check before you insert** when an item must not match itself.",
      "**Inside:** the key is hashed to a slot; collisions share or probe; when the table gets too full it is resized and everything is placed again, which is why inserts are amortized O(1).",
    ],
    example: {
      title: "counting subarrays that sum to 5",
      steps: [
        "`nums = [2, 3, -1, 1, 5]`. Keep the running total and how often each total has occurred, starting with `{0: 1}`.",
        "A subarray ending here sums to 5 exactly when an earlier total equals `total - 5`.",
        "Totals are 2, 5, 4, 5, 10.",
        "At the first 5, total 0 was seen once: 1 subarray (`[2, 3]`). At the second 5, again 1 (`[2, 3, -1, 1]`).",
        "At 10, total 5 was seen twice: `[-1, 1, 5]` and `[5]`. In all, 4 subarrays in one pass.",
      ],
    },
    compare: {
      columns: ["Structure", "Gives you", "Costs"],
      rows: [
        ["`set`", "membership, removing repeats", "no order, O(n) memory"],
        ["`dict`", "key to value, insertion order kept", "more memory per entry than a list"],
        ["`Counter`", "frequencies, most common", "missing keys read as 0"],
        ["list of size k", "counts for a small fixed alphabet", "only for dense integer keys"],
        ["sorted list", "range queries, nearest value", "O(log n) search, O(n) insert"],
      ],
    },
    interview: [
      {
        q: "Why can a list not be a dictionary key?",
        a: "A key's hash must not change while it is stored. Lists can be modified, so Python does not hash them; use a tuple.",
      },
      {
        q: "How would you design a hash map yourself?",
        a: "An array of buckets, `hash(key) % size` to choose one, a small list per bucket, and doubling the array when items divided by buckets passes a limit such as 0.75.",
      },
      {
        q: "When is sorting better than hashing?",
        a: "When you need order or nearest neighbours, when memory is tight and sorting in place is allowed, or when worst-case guarantees matter.",
      },
      {
        q: "What is a hash collision attack?",
        a: "Input chosen so that many keys land together, turning O(1) operations into O(n). Randomised hashing, which Python uses for strings by default, makes such keys hard to predict.",
      },
    ],
  },
  4: {
    how: [
      "**Spot it:** sorted data, or a question of the form “smallest x such that…” where once x works, every larger x works.",
      "**Define the yes/no test** and check that it is monotonic: all no, then all yes. Binary search finds the boundary.",
      "**Pick one template and keep it.** `lo < hi` with `hi = mid` or `lo = mid + 1` finds the first yes and ends with `lo` on it.",
      "**Set the range to certainly contain the answer**, for example 1 to the largest pile, or largest item to total weight.",
      "**Check the shrinking.** If you write `lo = mid`, round `mid` up, or two elements will loop for ever.",
    ],
    example: {
      title: "first position of 7",
      steps: [
        "`nums = [2, 4, 7, 7, 7, 9]`, test: `nums[i] >= 7`. Search `lo = 0`, `hi = 6` (6 means “not found”).",
        "`mid = 3`: 7 ≥ 7, so the first yes is at 3 or before: `hi = 3`.",
        "`mid = 1`: 4 < 7, so it is after: `lo = 2`.",
        "`mid = 2`: 7 ≥ 7: `hi = 2`. Now `lo == hi == 2`, the first 7.",
        "The same loop with `> 7` returns 5, one past the last 7, so there are `5 - 2 = 3` of them.",
      ],
    },
    compare: {
      columns: ["Goal", "Test", "Python"],
      rows: [
        ["first element ≥ x", "`nums[mid] >= x`", "`bisect_left(nums, x)`"],
        ["first element > x", "`nums[mid] > x`", "`bisect_right(nums, x)`"],
        ["smallest feasible answer", "`can_do(mid)`", "write the loop over the answer range"],
        [
          "largest feasible answer",
          "first infeasible, minus one",
          "same loop with the test inverted",
        ],
      ],
    },
    interview: [
      {
        q: "Why write `lo + (hi - lo) // 2` in some languages?",
        a: "With fixed-width integers `lo + hi` can overflow. Python integers do not overflow, so `(lo + hi) // 2` is safe there.",
      },
      {
        q: "Can binary search work on unsorted data?",
        a: "Yes, if some rule says which side holds an answer. Finding a peak works because moving towards the higher neighbour must reach one.",
      },
      {
        q: "How many steps for a billion items?",
        a: "About 30, since 2³⁰ is just over a billion.",
      },
      {
        q: "Binary search on a linked list?",
        a: "Comparisons stay O(log n), but walking to each middle makes the whole search O(n).",
      },
    ],
  },
  5: {
    how: [
      "**Spot it:** the problem gets easy “if only it were in order”: intervals, closest pairs, grouping equal items, scheduling.",
      "**Merge sort** splits in half, sorts both and merges. O(n log n) always, stable, needs O(n) extra space for arrays.",
      "**Quicksort** partitions around a pivot and recurses. O(n log n) expected with a random pivot, O(n²) worst case, sorts in place.",
      "**Partitioning alone** (quickselect) finds the k-th item in expected O(n), because only one side is followed.",
      "**Custom order:** give a key that returns a tuple, such as `(-score, name)`. A stable sort lets you sort by the minor key first and then the major one.",
      "**Known small range of values:** counting or bucket sort runs in O(n + range), below the comparison limit of n log n.",
    ],
    example: {
      title: "quickselect for the 2nd largest",
      steps: [
        "`nums = [3, 9, 1, 7, 5]`. The 2nd largest is at position 3 in sorted order.",
        "Pivot 5: smaller `[3, 1]`, equal `[5]`, larger `[9, 7]`. The pivot sits at position 2.",
        "Position 3 is to the right, so only `[9, 7]` is kept, looking for its item 0.",
        "Pivot 7: nothing smaller, 7 is at position 0 of this part. The answer is 7.",
        "The other side was never sorted, which is where the saving comes from.",
      ],
    },
    compare: {
      columns: ["Algorithm", "Time", "Notes"],
      rows: [
        ["Merge sort", "O(n log n) worst case", "stable; good for linked lists and files"],
        ["Quicksort", "O(n log n) expected, O(n²) worst", "in place, fast in practice, not stable"],
        ["Heap sort", "O(n log n) worst case", "in place, not stable"],
        ["Insertion sort", "O(n²), O(n) if nearly sorted", "best for tiny or almost sorted input"],
        ["Counting sort", "O(n + range)", "integers in a small range"],
        [
          "Python `sorted`",
          "O(n log n), O(n) on sorted runs",
          "stable; Timsort and its Powersort variant",
        ],
      ],
    },
    interview: [
      {
        q: "What does stable mean, and when does it matter?",
        a: "Equal keys keep their original order. It matters when sorting by several keys one after another, or when the previous order means something.",
      },
      {
        q: "Why can comparison sorting not beat O(n log n)?",
        a: "There are n! possible orders and each comparison has two outcomes, so at least log₂(n!) ≈ n log₂ n comparisons are needed in the worst case.",
      },
      {
        q: "Top 10 of a billion numbers?",
        a: "Keep a min-heap of 10: O(n log 10) time and constant memory, reading the data once.",
      },
      {
        q: "How do you sort more data than fits in memory?",
        a: "Sort chunks that fit, write them out, then merge the sorted files with a heap holding one item from each.",
      },
    ],
  },
  6: {
    how: [
      "**Spot it:** substrings, anagrams, palindromes, prefixes. First ask whether it must be **contiguous** (substring) or may skip (subsequence, usually dynamic programming).",
      "**Counts instead of order:** for anagram and permutation questions compare letter counts.",
      "**Sliding window:** extend right; when the window breaks the rule, or satisfies it and you want it shorter, move left. Keep the window's summary updated rather than rebuilding it.",
      "**Palindromes:** close in from both ends to test one, or grow outwards from every centre to find them.",
      "**Build with a list.** Strings are immutable; collect pieces and `''.join` them once.",
    ],
    example: {
      title: "does `eidbaooo` contain a permutation of `ab`?",
      steps: [
        "A permutation of `ab` has length 2 and one each of `a` and `b`, so slide a window of length 2 and compare counts.",
        "`ei`, `id`, `db`: the counts differ.",
        "`ba`: one `b`, one `a`. Match, so the answer is yes.",
        "Each step adds one character and removes one, so the counts update in O(1).",
        "With a fixed alphabet the whole scan is O(n).",
      ],
    },
    compare: {
      columns: ["Question", "Technique", "Cost"],
      rows: [
        ["Longest or shortest substring with a rule", "sliding window", "O(n)"],
        ["Anagram or permutation inside a string", "fixed window of counts", "O(n)"],
        ["Longest palindromic substring", "expand around each centre", "O(n²)"],
        ["Find a pattern", "KMP or a rolling hash", "O(n + m), hashing on average"],
        ["Many words sharing prefixes", "trie", "O(length) per lookup"],
      ],
    },
    interview: [
      {
        q: "Why is `s += ch` in a loop a problem?",
        a: "Each step may copy the whole string, giving O(n²). CPython often optimises it, but that is not something to rely on.",
      },
      {
        q: "How does a rolling hash work?",
        a: "Treat the window as a number in some base modulo a large prime. Sliding removes the leading digit and adds a new one in O(1). Equal hashes must still be verified, since collisions happen.",
      },
      {
        q: "What makes a sliding window correct here and not elsewhere?",
        a: "Moving the left edge must be irreversible: once a start position cannot improve the answer, it never will. State why before using the technique.",
      },
      {
        q: "Can two strings that both look like `é` be unequal?",
        a: "Yes: one may be the single code point U+00E9 and the other `e` followed by the combining accent U+0301. Normalise text before comparing.",
      },
    ],
  },
};
