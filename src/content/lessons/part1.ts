import { MIT_6006, PY_COMPLEXITY, WIKI, type Lesson } from "../lessonTypes";

export const part1: Lesson[] = [
  {
    n: 1,
    intro:
      "Before comparing two solutions you need a way to measure them that does not depend on the laptop you ran them on. Asymptotic analysis counts **how the work grows** as the input grows.",
    sections: [
      {
        heading: "Count steps, not seconds",
        body: [
          "Pick a basic operation, such as a comparison, an addition or an array read, and count how many times it runs as a function of the input size `n`. Constant factors and small terms fade as `n` grows, so we keep only the dominant term.",
          "A loop over `n` items is linear. A loop inside a loop over the same items is quadratic. Halving the problem each step gives a logarithm.",
        ],
      },
      {
        heading: "The three bounds",
        body: ["Each notation describes a different kind of guarantee:"],
        bullets: [
          "**O(f)** is an upper bound: the cost grows no faster than `f`, up to a constant.",
          "**Ω(f)** is a lower bound: it grows at least as fast as `f`.",
          "**Θ(f)** is a tight bound: both at once.",
          "Best, average and worst case are separate questions. Binary search is Θ(1) in the best case and Θ(log n) in the worst.",
        ],
      },
      {
        heading: "Common growth rates",
        body: [
          "From cheapest to most expensive: `1`, `log n`, `n`, `n log n`, `n²`, `2ⁿ`, `n!`. At a million items, an n² algorithm needs about 10¹² steps, while an n log n one needs about 2×10⁷.",
        ],
      },
      {
        heading: "Space counts too",
        body: [
          "Extra memory is analysed the same way. Recursion uses stack space proportional to its depth, so a recursive function that looks O(1) may actually use O(n) memory.",
        ],
      },
    ],
    costs: [
      { op: "Single loop over n items", cost: "O(n)" },
      { op: "Loop nested in a loop", cost: "O(n²)", note: "n(n−1)/2 pairs" },
      { op: "Halve the range each step", cost: "O(log n)" },
      { op: "Sort, then scan", cost: "O(n log n)" },
    ],
    pitfalls: [
      "Hidden loops: `x in list`, `list.index`, slicing and string concatenation in a loop each cost O(n).",
      'Big-O hides constants. For tiny inputs a "slower" algorithm can win.',
      "Amortized O(1), like appending to a dynamic array, is not the same as worst-case O(1).",
    ],
    tryIt:
      "Change the length of the input and watch the predicted and actual step counts. Every pair is compared exactly once, so the counter lands on n(n−1)/2.",
    sources: [WIKI("Big_O_notation"), MIT_6006, PY_COMPLEXITY],
  },
  {
    n: 2,
    intro:
      "An array stores items side by side in one block of memory. That layout makes **indexing O(1)**, and it is also why inserting in the middle is slow.",
    sections: [
      {
        heading: "Contiguous memory",
        body: [
          "The address of item `i` is `base + i × size`, so reaching any index costs the same. Scanning in order is also very cache-friendly, which makes arrays fast in practice, not just on paper.",
        ],
      },
      {
        heading: "Dynamic arrays",
        body: [
          "Python's `list` is a dynamic array. It reserves spare capacity, and when that runs out it allocates a bigger block (a constant factor larger) and copies everything over.",
          "Because the capacity grows geometrically, the total copying work over n appends is O(n). That makes each append **amortized O(1)**.",
        ],
      },
      {
        heading: "Two-pointer technique",
        body: [
          "On a sorted array, two indices that move towards each other can rule out a whole row of candidate pairs with one comparison. That turns an O(n²) pair search into O(n).",
        ],
      },
    ],
    costs: [
      { op: "Read or write a[i]", cost: "O(1)" },
      { op: "Append at the end", cost: "O(1) amortized" },
      { op: "Insert or delete at position i", cost: "O(n − i)", note: "later items shift" },
      { op: "Search an unsorted array", cost: "O(n)" },
    ],
    pitfalls: [
      "`list.insert(0, x)` and `list.pop(0)` are O(n). Use `collections.deque` for queues.",
      "Off-by-one errors at the boundaries: `len(a) - 1` is the last valid index.",
      "Two pointers only work when the order tells you which pointer to move. Sort first, or use a hash set.",
    ],
    tryIt:
      "Watch how each comparison tells you which pointer to move. The greyed cells are pairs that have been ruled out without ever being checked.",
    sources: [
      WIKI("Dynamic_array"),
      WIKI("Array_(data_structure)", "Array (data structure)"),
      PY_COMPLEXITY,
    ],
  },
  {
    n: 3,
    intro:
      "A hash table maps keys to values in **expected O(1)** time. It turns each key into an array index, then has to cope when two keys want the same slot.",
    sections: [
      {
        heading: "Hash, then compress",
        body: [
          "A hash function turns a key into a large integer, and a compression step (often `% size`) maps that integer onto a slot. A good hash spreads similar keys far apart.",
        ],
      },
      {
        heading: "Collisions",
        body: ["Two common ways to handle a slot that is already taken:"],
        bullets: [
          "**Separate chaining**: each slot holds a small list of entries.",
          "**Open addressing**: probe other slots in a fixed order. Linear probing tries `slot + 1`, `slot + 2`, and so on.",
          "Linear probing is cache-friendly but forms **clusters**: runs of full slots that keep growing and make every probe that lands in them longer.",
        ],
      },
      {
        heading: "Load factor and resizing",
        body: [
          "The load factor is entries ÷ slots. As it approaches 1, probes get long. Tables grow (and rehash every key) once it crosses a threshold, which keeps operations O(1) on average.",
        ],
      },
    ],
    costs: [
      { op: "Insert, lookup, delete", cost: "O(1) average", note: "O(n) if everything collides" },
      { op: "Resize and rehash", cost: "O(n)", note: "rare; amortized away" },
      { op: "Iterate all entries", cost: "O(n + capacity)" },
    ],
    pitfalls: [
      "Mutable objects such as lists can't be dict keys; their hash would change when they did.",
      "Deleting from an open-addressing table needs a tombstone marker, or later lookups stop too early.",
      "Hash tables are unordered. Python dicts keep insertion order, but that says nothing about key order.",
    ],
    tryIt:
      "Insert keys that share a remainder, such as 22, 33 and 44 with size 11, and watch a cluster form. Then try a prime table size and compare.",
    sources: [WIKI("Hash_table"), WIKI("Linear_probing"), PY_COMPLEXITY],
  },
  {
    n: 4,
    intro:
      "Searching is the most common thing programs do. With no structure you have to look at everything. **Sorted data lets you throw away half the candidates per comparison.**",
    sections: [
      {
        heading: "Linear search",
        body: [
          "Check each item in turn. It's O(n), needs no preparation, and is the right choice for small or unsorted data that you only search once.",
        ],
      },
      {
        heading: "Binary search",
        body: [
          "Keep a window `[lo, hi]` that must contain the target if it exists. Compare against the middle and discard the half that can't hold it. After k steps the window has shrunk to n/2ᵏ, so the search takes ⌊log₂ n⌋ + 1 comparisons at most.",
          "The real skill is the **invariant**: decide exactly what `lo` and `hi` mean and make every update preserve it.",
        ],
      },
      {
        heading: "Searching for a boundary",
        body: [
          "Binary search also finds the first index where a condition becomes true, such as the first value ≥ x. Python's `bisect` module implements exactly this.",
        ],
      },
    ],
    costs: [
      { op: "Linear search", cost: "O(n)" },
      { op: "Binary search (sorted array)", cost: "O(log n)" },
      { op: "Sort first, then k searches", cost: "O(n log n + k log n)" },
    ],
    pitfalls: [
      "`while lo < hi` and `while lo <= hi` pair with different update rules. Mixing them causes infinite loops or skipped elements.",
      "In fixed-width languages `(lo + hi) / 2` can overflow. Use `lo + (hi - lo) / 2`.",
      "Binary search on unsorted data quietly returns wrong answers.",
    ],
    tryIt:
      "Search for a value that isn't present and watch the window collapse until `lo` passes `hi`.",
    sources: [
      WIKI("Binary_search"),
      WIKI("Linear_search"),
      { title: "Python docs: bisect", url: "https://docs.python.org/3/library/bisect.html" },
    ],
  },
  {
    n: 5,
    intro:
      "Sorting is the preprocessing step behind countless algorithms. The simple sorts are **O(n²)**, while comparison sorts can't beat **O(n log n)**.",
    sections: [
      {
        heading: "Insertion sort",
        body: [
          "Keep a sorted prefix. Take the next element and shift larger prefix elements right until its slot opens up. It's O(n²) in the worst case, but O(n) on data that is already nearly sorted, which is why real sorts use it for small runs.",
        ],
      },
      {
        heading: "Divide and conquer",
        body: ["The two classic divide-and-conquer sorts split the work differently:"],
        bullets: [
          "**Merge sort** splits the array in half, sorts each half, then merges them. It's always O(n log n), stable, and needs O(n) extra space.",
          "**Quicksort** partitions around a pivot, then recurses on each side. It's O(n log n) on average and in place, but O(n²) with consistently bad pivots.",
          "**Heapsort** builds a heap and repeatedly removes the max. It's O(n log n) in place but not stable.",
        ],
      },
      {
        heading: "Stability",
        body: [
          "A stable sort keeps equal keys in their original order. That matters when you sort by one field and then another. Python's built-in `sorted` (Timsort) is stable.",
        ],
      },
    ],
    costs: [
      { op: "Insertion sort", cost: "O(n²)", note: "O(n) if nearly sorted" },
      { op: "Merge sort", cost: "O(n log n)", note: "stable, O(n) space" },
      { op: "Quicksort", cost: "O(n log n) avg", note: "O(n²) worst" },
      { op: "Counting sort (small integer keys)", cost: "O(n + k)" },
    ],
    pitfalls: [
      "Comparing with `>=` instead of `>` in insertion sort breaks stability.",
      "Quicksort that always picks the first element degrades on already-sorted input.",
      "Sort with a `key=` function rather than writing comparison logic yourself.",
    ],
    tryIt:
      "Enter an already-sorted list and then a reversed one, and compare the step counts. That gap is the best case versus the worst case.",
    sources: [WIKI("Insertion_sort"), WIKI("Sorting_algorithm"), WIKI("Timsort")],
  },
  {
    n: 6,
    intro:
      "Strings are arrays of characters with their own patterns: windows, counts and matching. Many string problems come down to **not re-scanning work you've already done**.",
    sections: [
      {
        heading: "Immutability",
        body: [
          "Python strings can't be changed in place. Building one with `+=` in a loop can cost O(n²), so collect the pieces in a list and `''.join` them once at the end.",
        ],
      },
      {
        heading: "Sliding windows",
        body: [
          "Keep a window `[lo, hi]` and a summary of what's inside it, such as a set or counts. Extend `hi` each step, and shrink `lo` only when the window breaks a rule. Each index enters and leaves at most once, so the whole pass is O(n).",
        ],
      },
      {
        heading: "Pattern matching",
        body: [
          "Naive matching compares the pattern at every position, which is O(n·m). KMP and Z-algorithm reuse earlier matches to reach O(n + m), while Rabin–Karp compares rolling hashes.",
        ],
      },
    ],
    costs: [
      { op: "Index or length", cost: "O(1)" },
      { op: "Slice s[i:j]", cost: "O(j − i)", note: "it copies" },
      { op: "Substring search (naive)", cost: "O(n · m)" },
      { op: "KMP / Z-algorithm", cost: "O(n + m)" },
    ],
    pitfalls: [
      "Slicing inside a loop quietly copies every time.",
      "Unicode: one visible character can be several code points.",
      "A sliding window has to update its summary on both edges, not just the right one.",
    ],
    tryIt:
      "Watch `lo` jump forward only when a repeat appears. Count how many times each index enters and leaves the window.",
    sources: [
      WIKI("String-searching_algorithm"),
      WIKI("Knuth–Morris–Pratt_algorithm", "Knuth–Morris–Pratt algorithm"),
      PY_COMPLEXITY,
    ],
  },
];
