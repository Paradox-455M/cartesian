import { randInt, range } from "../helpers";
import { defineAlgorithm, type ArrayState, type Frame, type Scalar } from "../types";

interface Input {
  values: number[];
  target: number;
}

const source = `def insertion_sort(nums):
    for i in range(1, len(nums)):
        key = nums[i]
        j = i - 1
        while j >= 0 and nums[j] > key:
            nums[j + 1] = nums[j]
            j -= 1
        nums[j + 1] = key
    return nums`;

export const insertionSort = defineAlgorithm<Input>({
  id: "insertion-sort",
  title: "Insertion sort",
  blurb: "Grow a sorted prefix one element at a time, shifting larger values right to open a slot.",
  complexity: { time: "O(n²)", space: "O(1)" },
  fields: [{ key: "values", label: "Values", kind: "numbers", maxLen: 14, min: -99, max: 99 }],
  randomize() {
    return { values: Array.from({ length: randInt(6, 10) }, () => randInt(0, 30)), target: 0 };
  },
  defaultInput: { values: [9, 4, 7, 1, 8, 2, 6, 3], target: 0 },
  source,
  trace({ values }) {
    const nums = [...values];
    const frames: Frame[] = [];
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      extra: Partial<ArrayState> = {},
    ) => frames.push({ line, vars, note, array: { values: [...nums], pointers: {}, ...extra } });

    snap(1, {}, "A prefix of length 1 is already sorted.", { settled: nums.length ? [0] : [] });
    for (let i = 1; i < nums.length; i++) {
      snap(2, { i }, `Insert element ${i} into the sorted prefix [0..${i - 1}].`, {
        pointers: { i },
        settled: range(i),
      });
      const key = nums[i];
      snap(3, { i, key }, `Hold ${key} aside.`, {
        pointers: { i },
        settled: range(i),
        active: [i],
      });
      let j = i - 1;
      snap(4, { i, key, j }, `Compare against the prefix from the right, starting at ${j}.`, {
        pointers: { i, j },
        settled: range(i),
      });
      for (;;) {
        const cont = j >= 0 && nums[j] > key;
        const ptr: Record<string, number> = j >= 0 ? { i, j } : { i };
        snap(
          5,
          { i, key, j },
          cont
            ? `${nums[j]} > ${key}, so it must move right.`
            : j < 0
              ? "Reached the front of the array."
              : `${nums[j]} ≤ ${key}; the slot is found.`,
          { pointers: ptr, settled: range(i), active: j >= 0 ? [j] : [] },
        );
        if (!cont) break;
        nums[j + 1] = nums[j];
        snap(6, { i, key, j }, `Shift ${nums[j]} into index ${j + 1}.`, {
          pointers: { i, j },
          settled: range(i + 1),
          active: [j + 1],
        });
        j -= 1;
        snap(7, { i, key, j }, `Step j left to ${j}.`, {
          pointers: (j >= 0 ? { i, j } : { i }) as Record<string, number>,
          settled: range(i + 1),
        });
      }
      nums[j + 1] = key;
      snap(8, { i, key, j }, `Drop ${key} into index ${j + 1}.`, {
        pointers: { i },
        settled: range(i + 1),
        found: [j + 1],
      });
    }
    snap(9, {}, "Every element is in place.", { settled: range(nums.length) });
    return frames;
  },
});
