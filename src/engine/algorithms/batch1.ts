import { randInt, range } from "../helpers";
import { defineAlgorithm, type ArrayState, type AuxList, type Frame, type Scalar } from "../types";

type Snap = (
  line: number,
  vars: Record<string, Scalar>,
  note: string,
  array?: Partial<ArrayState>,
  aux?: AuxList[],
) => void;

/** Shared frame recorder for array-centred sessions. */
function recorder(values: () => (number | string | null)[]) {
  const frames: Frame[] = [];
  const snap: Snap = (line, vars, note, array = {}, aux) =>
    frames.push({ line, vars, note, array: { values: values(), pointers: {}, ...array }, aux });
  return { frames, snap };
}

// ── Chapter 1 · Contains Duplicate (hash set) ──────────────────────────────────────────

export const containsDuplicate = defineAlgorithm<{ values: number[] }>({
  id: "contains-duplicate",
  title: "Duplicates with a hash set",
  blurb:
    "One pass, one set. Each membership test is O(1) on average, so the whole check is O(n) instead of O(n²).",
  complexity: { time: "O(n)", space: "O(n)" },
  leetcode: "contains-duplicate",
  source: `def contains_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False`,
  fields: [{ key: "values", label: "Values", kind: "numbers", maxLen: 14, min: -99, max: 99 }],
  defaultInput: { values: [7, 3, 9, 1, 4, 8, 2, 9, 5] },
  randomize: () => ({ values: Array.from({ length: randInt(6, 12) }, () => randInt(1, 15)) }),
  trace({ values }) {
    const seen: number[] = [];
    let steps = 0;
    const { frames, snap } = recorder(() => [...values]);
    const aux = () => [
      { label: "seen", items: seen.map(String) },
      {
        label: "steps vs. all pairs",
        items: [`${steps} vs ${(values.length * (values.length - 1)) / 2}`],
      },
    ];
    snap(1, {}, `Is any value repeated in these ${values.length} numbers?`, {}, aux());
    snap(2, {}, "An empty set remembers what we've passed.", {}, aux());
    for (let i = 0; i < values.length; i++) {
      const x = values[i];
      const done = range(i);
      snap(3, { x }, `Read ${x}.`, { pointers: { x: i }, active: [i], settled: done }, aux());
      steps += 1;
      const j = values.indexOf(x);
      if (j < i) {
        snap(
          4,
          { x },
          `${x} is already in the set (first seen at index ${j}).`,
          { pointers: { x: i }, found: [j, i], settled: done },
          aux(),
        );
        snap(
          5,
          { x },
          `Duplicate found after ${steps} step${steps > 1 ? "s" : ""}. Return True.`,
          { found: [j, i], settled: done },
          aux(),
        );
        return frames;
      }
      snap(4, { x }, `${x} is new.`, { pointers: { x: i }, active: [i], settled: done }, aux());
      seen.push(x);
      snap(6, { x }, `Add ${x} to the set.`, { pointers: { x: i }, settled: range(i + 1) }, aux());
    }
    snap(
      7,
      {},
      `All ${values.length} values are distinct. Return False after only ${steps} steps.`,
      { settled: range(values.length) },
      aux(),
    );
    return frames;
  },
});

// ── Chapter 2 · Kadane's maximum subarray ───────────────────────────────────────────

export const kadane = defineAlgorithm<{ values: number[] }>({
  id: "kadane",
  title: "Maximum subarray (Kadane)",
  blurb:
    "At each index decide: extend the running subarray, or start fresh here? Keep the best sum seen.",
  complexity: { time: "O(n)", space: "O(1)" },
  leetcode: "maximum-subarray",
  source: `def max_subarray(nums):
    best = cur = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)
        best = max(best, cur)
    return best`,
  fields: [{ key: "values", label: "Values", kind: "numbers", maxLen: 14, min: -99, max: 99 }],
  defaultInput: { values: [-2, 1, -3, 4, -1, 2, 1, -5, 4] },
  randomize: () => ({ values: Array.from({ length: randInt(6, 12) }, () => randInt(-9, 9)) }),
  trace({ values }) {
    const { frames, snap } = recorder(() => [...values]);
    if (!values.length) {
      snap(1, {}, "The problem needs at least one number.");
      return frames;
    }
    let cur = values[0];
    let best = cur;
    let start = 0;
    let bestRange: [number, number] = [0, 0];
    const span = (a: number, b: number) => range(b - a + 1).map((k) => a + k);
    snap(1, {}, "Find the contiguous run with the largest sum.");
    snap(2, { best, cur }, `Start with the first element: ${cur}.`, {
      pointers: { x: 0 },
      settled: [0],
    });
    for (let i = 1; i < values.length; i++) {
      const x = values[i];
      snap(3, { x, cur, best }, `Next value ${x}.`, {
        pointers: { x: i },
        active: [i],
        settled: span(start, i - 1),
      });
      if (x > cur + x) {
        cur = x;
        start = i;
        snap(
          4,
          { x, cur, best },
          `Starting fresh at ${x} beats extending (the running sum was negative).`,
          { pointers: { x: i }, settled: [i] },
        );
      } else {
        cur = cur + x;
        snap(4, { x, cur, best }, `Extend the run: sum is now ${cur}.`, {
          pointers: { x: i },
          settled: span(start, i),
        });
      }
      if (cur > best) bestRange = [start, i];
      best = Math.max(best, cur);
      snap(5, { x, cur, best }, `Best so far: ${best}.`, {
        pointers: { x: i },
        settled: span(start, i),
      });
    }
    snap(6, { cur, best }, `Maximum subarray sum is ${best} (green).`, {
      found: span(...bestRange),
    });
    return frames;
  },
});

// ── Chapter 3 · Two Sum with a dictionary ───────────────────────────────────────────

export const twoSumHash = defineAlgorithm<{ values: number[]; target: number }>({
  id: "two-sum-hash",
  title: "Two Sum with a dictionary",
  blurb:
    "For each number, ask the dictionary whether its complement has appeared. One pass, no sorting.",
  complexity: { time: "O(n)", space: "O(n)" },
  leetcode: "two-sum",
  source: `def two_sum(nums, target):
    index = {}
    for i, x in enumerate(nums):
        need = target - x
        if need in index:
            return [index[need], i]
        index[x] = i
    return None`,
  fields: [
    { key: "values", label: "Values", kind: "numbers", maxLen: 14, min: -99, max: 99 },
    { key: "target", label: "Target", kind: "number", min: -999, max: 999 },
  ],
  defaultInput: { values: [11, 7, 2, 15, 4, 9, 3], target: 13 },
  randomize: () => {
    const values = Array.from({ length: randInt(6, 10) }, () => randInt(1, 30));
    return {
      values,
      target: values[randInt(0, values.length - 1)] + values[randInt(0, values.length - 1)],
    };
  },
  trace({ values, target }) {
    const index = new Map<number, number>();
    const { frames, snap } = recorder(() => [...values]);
    const aux = () => [
      { label: "index (value → position)", items: [...index].map(([v, i]) => `${v}→${i}`) },
    ];
    snap(1, { target }, `Find two positions whose values add up to ${target}.`, {}, aux());
    snap(2, { target }, "The dictionary starts empty.", {}, aux());
    for (let i = 0; i < values.length; i++) {
      const x = values[i];
      snap(
        3,
        { target, i, x },
        `Look at index ${i} (${x}).`,
        { pointers: { i }, active: [i] },
        aux(),
      );
      const need = target - x;
      snap(
        4,
        { target, i, x, need },
        `It needs a partner worth ${target} − ${x} = ${need}.`,
        { pointers: { i }, active: [i] },
        aux(),
      );
      if (index.has(need)) {
        const j = index.get(need)!;
        snap(
          5,
          { target, i, x, need },
          `${need} was seen at index ${j}.`,
          { pointers: { i }, found: [j, i] },
          aux(),
        );
        snap(6, { target, i, x, need }, `Return [${j}, ${i}].`, { found: [j, i] }, aux());
        return frames;
      }
      snap(
        5,
        { target, i, x, need },
        `${need} hasn't appeared yet.`,
        { pointers: { i }, active: [i] },
        aux(),
      );
      if (!index.has(x)) index.set(x, i);
      snap(
        7,
        { target, i, x, need },
        `Remember ${x} at index ${i}.`,
        { pointers: { i }, settled: range(i + 1) },
        aux(),
      );
    }
    snap(
      8,
      { target },
      "No pair adds up to the target. Return None.",
      { dim: range(values.length) },
      aux(),
    );
    return frames;
  },
});

// ── Chapter 4 · Binary search on the answer (Koko) ──────────────────────────────────

export const koko = defineAlgorithm<{ piles: number[]; h: number }>({
  id: "koko",
  title: "Binary search on the answer",
  blurb:
    "We don't search an array, we search the range of possible speeds. Faster always means fewer hours, so the range is sorted by feasibility.",
  complexity: { time: "O(n log max)", space: "O(1)" },
  leetcode: "koko-eating-bananas",
  source: `def min_speed(piles, h):
    lo, hi = 1, max(piles)
    while lo < hi:
        k = (lo + hi) // 2
        hours = sum(ceil(p / k) for p in piles)
        if hours <= h:
            hi = k
        else:
            lo = k + 1
    return lo`,
  fields: [
    { key: "piles", label: "Piles", kind: "numbers", maxLen: 8, min: 1, max: 99 },
    { key: "h", label: "Hours h", kind: "number", min: 1, max: 99 },
  ],
  defaultInput: { piles: [30, 11, 23, 4, 20], h: 6 },
  randomize: () => {
    const piles = Array.from({ length: randInt(3, 6) }, () => randInt(3, 40));
    return { piles, h: piles.length + randInt(0, 6) };
  },
  trace({ piles, h: rawH }) {
    const h = Math.max(rawH, piles.length);
    const { frames, snap } = recorder(() => [...piles]);
    const perPile = (k: number) => piles.map((p) => Math.ceil(p / k));
    if (!piles.length) {
      snap(1, { h }, "There are no piles to eat.");
      return frames;
    }
    snap(
      1,
      { h },
      rawH < piles.length
        ? `h was raised to ${h}: each pile needs at least an hour.`
        : `Eat every pile within ${h} hours, as slowly as possible.`,
    );
    let lo = 1;
    let hi = Math.max(...piles);
    snap(2, { h, lo, hi }, `Any speed from 1 to ${hi} (the biggest pile) might be the answer.`);
    for (;;) {
      if (!(lo < hi)) {
        snap(3, { h, lo, hi }, `lo meets hi at ${lo}: the range has one speed left.`);
        break;
      }
      snap(3, { h, lo, hi }, `${hi - lo + 1} candidate speeds remain.`);
      const k = Math.floor((lo + hi) / 2);
      snap(4, { h, lo, hi, k }, `Try the middle speed k = ${k}.`);
      const each = perPile(k);
      const hours = each.reduce((a, b) => a + b, 0);
      snap(
        5,
        { h, lo, hi, k, hours },
        `At ${k} per hour the piles take ${each.join(" + ")} = ${hours} hours.`,
        { active: range(piles.length) },
        [{ label: `hours per pile at k = ${k}`, items: each.map(String) }],
      );
      if (hours <= h) {
        snap(6, { h, lo, hi, k, hours }, `${hours} ≤ ${h}: fast enough. Maybe slower still works.`);
        hi = k;
        snap(7, { h, lo, hi, k, hours }, `hi = ${k}.`);
      } else {
        snap(6, { h, lo, hi, k, hours }, `${hours} > ${h}: too slow.`);
        snap(8, { h, lo, hi, k, hours }, "Take the else branch.");
        lo = k + 1;
        snap(9, { h, lo, hi, k, hours }, `lo = ${lo}.`);
      }
    }
    snap(10, { h, lo, hi }, `Minimum speed is ${lo} per hour.`, { found: range(piles.length) }, [
      { label: `hours per pile at k = ${lo}`, items: perPile(lo).map(String) },
    ]);
    return frames;
  },
});

// ── Chapter 5 · Quicksort (Lomuto partition) ────────────────────────────────────────

export const quicksort = defineAlgorithm<{ values: number[] }>({
  id: "quicksort",
  title: "Quicksort",
  blurb:
    "Partition around the last element so smaller values land left of it, then sort each side recursively.",
  complexity: { time: "O(n log n) average", space: "O(log n) stack" },
  leetcode: "sort-an-array",
  source: `def quicksort(a, lo, hi):
    if lo >= hi:
        return
    pivot = a[hi]
    i = lo
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]
    quicksort(a, lo, i - 1)
    quicksort(a, i + 1, hi)`,
  fields: [{ key: "values", label: "Values", kind: "numbers", maxLen: 12, min: -99, max: 99 }],
  defaultInput: { values: [6, 3, 9, 1, 7, 2, 8, 5] },
  randomize: () => ({ values: Array.from({ length: randInt(6, 10) }, () => randInt(1, 40)) }),
  trace({ values }) {
    const a = [...values];
    const placed: number[] = [];
    const calls: string[] = [];
    const { frames, snap } = recorder(() => [...a]);
    const outside = (lo: number, hi: number) => range(a.length).filter((k) => k < lo || k > hi);
    const view = (lo: number, hi: number, extra: Partial<ArrayState>) => ({
      dim: outside(lo, hi),
      settled: [...placed],
      ...extra,
    });
    const aux = () => [
      { label: "call stack (newest last)", items: [...calls], front: "end" as const },
    ];

    const sort = (lo: number, hi: number) => {
      calls.push(`qs(${lo}, ${hi})`);
      snap(1, { lo, hi }, `Sort the slice [${lo}..${hi}].`, view(lo, hi, {}), aux());
      if (lo >= hi) {
        if (lo === hi) placed.push(lo);
        snap(
          2,
          { lo, hi },
          lo === hi ? "One element is already sorted." : "Empty slice.",
          view(lo, hi, {}),
          aux(),
        );
        snap(3, { lo, hi }, "Return.", view(lo, hi, {}), aux());
        calls.pop();
        return;
      }
      snap(2, { lo, hi }, `${hi - lo + 1} elements: partition them.`, view(lo, hi, {}), aux());
      const pivot = a[hi];
      snap(
        4,
        { lo, hi, pivot },
        `Pivot is the last element, ${pivot}.`,
        view(lo, hi, { pointers: { hi }, active: [hi] }),
        aux(),
      );
      let i = lo;
      snap(
        5,
        { lo, hi, pivot, i },
        "i marks where the next smaller value goes.",
        view(lo, hi, { pointers: { i, hi } }),
        aux(),
      );
      for (let j = lo; j < hi; j++) {
        snap(
          6,
          { lo, hi, pivot, i, j },
          `Compare a[${j}] = ${a[j]} with the pivot.`,
          view(lo, hi, { pointers: { i, j, hi }, active: [j] }),
          aux(),
        );
        if (a[j] < pivot) {
          snap(
            7,
            { lo, hi, pivot, i, j },
            `${a[j]} < ${pivot}: it belongs on the left.`,
            view(lo, hi, { pointers: { i, j, hi }, active: [j] }),
            aux(),
          );
          [a[i], a[j]] = [a[j], a[i]];
          snap(
            8,
            { lo, hi, pivot, i, j },
            i === j ? "Already in place." : `Swap positions ${i} and ${j}.`,
            view(lo, hi, { pointers: { i, j, hi }, found: [i, j] }),
            aux(),
          );
          i += 1;
          snap(
            9,
            { lo, hi, pivot, i, j },
            `i = ${i}.`,
            view(lo, hi, { pointers: { i, j, hi } }),
            aux(),
          );
        } else
          snap(
            7,
            { lo, hi, pivot, i, j },
            `${a[j]} ≥ ${pivot}: leave it on the right.`,
            view(lo, hi, { pointers: { i, j, hi } }),
            aux(),
          );
      }
      [a[i], a[hi]] = [a[hi], a[i]];
      placed.push(i);
      snap(
        10,
        { lo, hi, pivot, i },
        `Drop the pivot into position ${i}. It is now final.`,
        view(lo, hi, { pointers: { i }, found: [i] }),
        aux(),
      );
      snap(
        11,
        { lo, hi, pivot, i },
        `Sort the left part [${lo}..${i - 1}].`,
        view(lo, hi, { pointers: { i } }),
        aux(),
      );
      sort(lo, i - 1);
      snap(
        12,
        { lo, hi, pivot, i },
        `Back in qs(${lo}, ${hi}). Sort the right part [${i + 1}..${hi}].`,
        view(lo, hi, { pointers: { i } }),
        aux(),
      );
      sort(i + 1, hi);
      calls.pop();
    };
    sort(0, a.length - 1);
    frames.push({
      ...frames[frames.length - 1],
      note: `Sorted: ${a.join(", ")}.`,
      array: { values: [...a], pointers: {}, settled: range(a.length) },
    });
    return frames;
  },
});

// ── Chapter 6 · Valid Palindrome ────────────────────────────────────────────────────

const alnum = (ch: string) => /[a-z0-9]/i.test(ch);

export const validPalindrome = defineAlgorithm<{ s: string }>({
  id: "valid-palindrome",
  title: "Valid palindrome",
  blurb:
    "Two pointers walk inward, skipping anything that isn't a letter or digit, and compare case-insensitively.",
  complexity: { time: "O(n)", space: "O(1)" },
  leetcode: "valid-palindrome",
  source: `def is_palindrome(s):
    lo, hi = 0, len(s) - 1
    while lo < hi:
        if not s[lo].isalnum():
            lo += 1
        elif not s[hi].isalnum():
            hi -= 1
        elif s[lo].lower() != s[hi].lower():
            return False
        else:
            lo, hi = lo + 1, hi - 1
    return True`,
  fields: [
    {
      key: "s",
      label: "Text",
      kind: "text",
      maxLen: 18,
      allowed: /^[A-Za-z0-9 ,.:;!?'-]*$/,
      hint: "letters, digits, spaces and punctuation",
    },
  ],
  defaultInput: { s: "Step on no pets!" },
  trace({ s }) {
    const chars = [...s].map((c) => (c === " " ? "␣" : c));
    const { frames, snap } = recorder(() => chars);
    const dim = (lo: number, hi: number) => range(chars.length).filter((k) => k < lo || k > hi);
    snap(1, {}, `Does "${s}" read the same both ways, ignoring case and punctuation?`);
    let lo = 0;
    let hi = s.length - 1;
    snap(2, { lo, hi }, "Pointers start at both ends.", { pointers: { lo, hi } });
    for (;;) {
      if (!(lo < hi)) {
        snap(3, { lo, hi }, "The pointers met without a mismatch.", { dim: dim(lo, hi) });
        break;
      }
      snap(3, { lo, hi }, `Compare inward from ${lo} and ${hi}.`, {
        pointers: { lo, hi },
        dim: dim(lo, hi),
      });
      if (!alnum(s[lo])) {
        snap(4, { lo, hi }, `'${chars[lo]}' isn't alphanumeric.`, {
          pointers: { lo, hi },
          active: [lo],
          dim: dim(lo, hi),
        });
        lo += 1;
        snap(5, { lo, hi }, "Skip it.", { pointers: { lo, hi }, dim: dim(lo, hi) });
        continue;
      }
      snap(4, { lo, hi }, `'${s[lo]}' is a letter or digit.`, {
        pointers: { lo, hi },
        dim: dim(lo, hi),
      });
      if (!alnum(s[hi])) {
        snap(6, { lo, hi }, `'${chars[hi]}' isn't alphanumeric.`, {
          pointers: { lo, hi },
          active: [hi],
          dim: dim(lo, hi),
        });
        hi -= 1;
        snap(7, { lo, hi }, "Skip it.", { pointers: { lo, hi }, dim: dim(lo, hi) });
        continue;
      }
      snap(6, { lo, hi }, `'${s[hi]}' is a letter or digit too.`, {
        pointers: { lo, hi },
        dim: dim(lo, hi),
      });
      if (s[lo].toLowerCase() !== s[hi].toLowerCase()) {
        snap(8, { lo, hi }, `'${s[lo]}' ≠ '${s[hi]}'.`, {
          pointers: { lo, hi },
          active: [lo, hi],
          dim: dim(lo, hi),
        });
        snap(9, { lo, hi }, "Not a palindrome. Return False.", {
          pointers: { lo, hi },
          active: [lo, hi],
        });
        return frames;
      }
      snap(8, { lo, hi }, `'${s[lo]}' matches '${s[hi]}'.`, {
        pointers: { lo, hi },
        found: [lo, hi],
        dim: dim(lo, hi),
      });
      snap(10, { lo, hi }, "Matched, so take the else branch.", {
        pointers: { lo, hi },
        found: [lo, hi],
        dim: dim(lo, hi),
      });
      lo += 1;
      hi -= 1;
      snap(11, { lo, hi }, "Move both pointers inward.", {
        pointers: { lo, hi },
        dim: dim(lo, hi),
      });
    }
    snap(12, { lo, hi }, "It's a palindrome. Return True.", {
      found: range(chars.length).filter((k) => alnum(s[k])),
    });
    return frames;
  },
});
