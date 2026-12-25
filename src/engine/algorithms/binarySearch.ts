import { randInt } from "../helpers";
import { defineAlgorithm, type ArrayState, type Frame, type Scalar } from "../types";

interface Input {
  values: number[];
  target: number;
}

const source = `def binary_search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`;

export const binarySearch = defineAlgorithm<Input>({
  id: "binary-search",
  title: "Binary search",
  blurb:
    "Halve the search window on every comparison until the target is found or the window is empty.",
  complexity: { time: "O(log n)", space: "O(1)" },
  fields: [
    {
      key: "values",
      label: "Values",
      kind: "numbers",
      sorted: true,
      maxLen: 14,
      min: -99,
      max: 99,
    },
    { key: "target", label: "Target", kind: "number", min: -999, max: 999 },
  ],
  randomize() {
    const values = Array.from({ length: randInt(7, 13) }, () => randInt(0, 59)).sort(
      (a, b) => a - b,
    );
    return { values, target: values[randInt(0, values.length - 1)] };
  },
  defaultInput: { values: [2, 5, 7, 12, 15, 21, 26, 30, 34, 41, 47], target: 30 },
  source,
  leetcode: "binary-search",
  trace({ values, target }) {
    const nums = [...values];
    const frames: Frame[] = [];
    const outside = (lo: number, hi: number) =>
      nums.map((_, i) => i).filter((i) => i < lo || i > hi);
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      extra: Partial<ArrayState> = {},
    ) => frames.push({ line, vars, note, array: { values: [...nums], pointers: {}, ...extra } });

    snap(1, { target }, `Search a sorted array for ${target}.`);
    let lo = 0;
    let hi = nums.length - 1;
    snap(2, { target, lo, hi }, "The window starts as the whole array.", { pointers: { lo, hi } });

    for (;;) {
      const win = { pointers: { lo, hi }, dim: outside(lo, hi) };
      if (!(lo <= hi)) {
        snap(3, { target, lo, hi }, "The window is empty.", { dim: nums.map((_, i) => i) });
        break;
      }
      snap(3, { target, lo, hi }, `${hi - lo + 1} candidate(s) left in the window.`, win);
      const mid = Math.floor((lo + hi) / 2);
      const vars = { target, lo, hi, mid };
      const withMid = { pointers: { lo, mid, hi }, dim: outside(lo, hi), active: [mid] };
      snap(4, vars, `Probe the middle: index ${mid} holds ${nums[mid]}.`, withMid);
      if (nums[mid] === target) {
        snap(5, vars, `${nums[mid]} is the target.`, withMid);
        snap(6, vars, `Found at index ${mid}.`, { pointers: { mid }, found: [mid] });
        return frames;
      }
      snap(5, vars, `${nums[mid]} is not ${target}.`, withMid);
      if (nums[mid] < target) {
        snap(7, vars, `${nums[mid]} < ${target}, so the target can only be to the right.`, withMid);
        lo = mid + 1;
        snap(8, { ...vars, lo }, `Discard the left half; lo = ${lo}.`, {
          pointers: { lo, hi },
          dim: outside(lo, hi),
        });
      } else {
        snap(7, vars, `${nums[mid]} > ${target}, so the target can only be to the left.`, withMid);
        snap(9, vars, "Take the else branch.", withMid);
        hi = mid - 1;
        snap(10, { ...vars, hi }, `Discard the right half; hi = ${hi}.`, {
          pointers: { lo, hi },
          dim: outside(lo, hi),
        });
      }
    }
    snap(11, { target, lo, hi }, `${target} is not in the array; return -1.`, {
      dim: nums.map((_, i) => i),
    });
    return frames;
  },
});
