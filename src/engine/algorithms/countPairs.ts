import { randInt } from "../helpers";
import { defineAlgorithm, type ArrayState, type Frame, type Scalar } from "../types";

const source = `def count_equal_pairs(nums):
    pairs = 0
    steps = 0
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            steps += 1
            if nums[i] == nums[j]:
                pairs += 1
    return pairs`;

export const countPairs = defineAlgorithm<{ values: number[] }>({
  id: "count-pairs",
  title: "Counting work: all pairs",
  blurb: "A nested loop compares every pair once. Watch the step counter land exactly on n(n−1)/2.",
  complexity: { time: "O(n²)", space: "O(1)" },
  source,
  fields: [{ key: "values", label: "Values", kind: "numbers", maxLen: 12, min: -99, max: 99 }],
  defaultInput: { values: [3, 1, 4, 1, 5, 9, 2, 6, 5, 3] },
  randomize: () => ({ values: Array.from({ length: randInt(5, 10) }, () => randInt(1, 6)) }),
  trace({ values }) {
    const nums = [...values];
    const n = nums.length;
    const budget = (n * (n - 1)) / 2;
    const frames: Frame[] = [];
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      extra: Partial<ArrayState> = {},
    ) =>
      frames.push({
        line,
        vars,
        note,
        array: { values: [...nums], pointers: {}, ...extra },
        aux: [{ label: "Predicted steps n(n−1)/2", items: [`${n}·${n - 1}/2 = ${budget}`] }],
      });

    snap(1, {}, `Count equal pairs among ${n} numbers by checking every pair.`);
    let pairs = 0;
    snap(2, { pairs }, "No pairs found yet.");
    let steps = 0;
    snap(3, { pairs, steps }, "steps counts how many comparisons we make.");
    for (let i = 0; i < n; i++) {
      snap(4, { pairs, steps, i }, `Fix the left element at index ${i}.`, {
        pointers: { i },
        active: [i],
      });
      if (i + 1 >= n) {
        snap(
          5,
          { pairs, steps, i },
          "Nothing to the right of it, so the inner loop runs zero times.",
          { pointers: { i } },
        );
      }
      for (let j = i + 1; j < n; j++) {
        const vars = () => ({ pairs, steps, i, j });
        const at = { pointers: { i, j }, active: [i, j] };
        snap(5, vars(), `Pair it with index ${j}.`, at);
        steps += 1;
        snap(6, vars(), `Step ${steps} of ${budget}.`, at);
        if (nums[i] === nums[j]) {
          snap(7, vars(), `${nums[i]} == ${nums[j]}: a match.`, {
            pointers: { i, j },
            found: [i, j],
          });
          pairs += 1;
          snap(8, vars(), `pairs is now ${pairs}.`, { pointers: { i, j }, found: [i, j] });
        } else {
          snap(7, vars(), `${nums[i]} ≠ ${nums[j]}.`, at);
        }
      }
    }
    snap(
      9,
      { pairs, steps },
      `Done after ${steps} steps, exactly n(n−1)/2 = ${budget}. Doubling n roughly quadruples the work.`,
    );
    return frames;
  },
});
