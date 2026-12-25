import { randInt } from "../helpers";
import { defineAlgorithm, type ArrayState, type Frame, type Scalar } from "../types";

interface Input {
  values: number[];
  target: number;
}

const source = `def pair_sum(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        s = nums[lo] + nums[hi]
        if s == target:
            return [lo, hi]
        if s < target:
            lo += 1
        else:
            hi -= 1
    return None`;

export const pairSum = defineAlgorithm<Input>({
  id: "pair-sum",
  title: "Pair sum (two pointers)",
  blurb: "Find two entries of a sorted array that add up to a target by closing in from both ends.",
  complexity: { time: "O(n)", space: "O(1)" },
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
    const values = Array.from({ length: randInt(6, 11) }, () => randInt(0, 39)).sort(
      (a, b) => a - b,
    );
    return {
      values,
      target: values[randInt(0, values.length - 1)] + values[randInt(0, values.length - 1)],
    };
  },
  defaultInput: { values: [1, 3, 4, 6, 8, 11, 14, 17], target: 19 },
  source,
  leetcode: "two-sum-ii-input-array-is-sorted",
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

    snap(1, { target }, `Look for two values in a sorted array that sum to ${target}.`);
    let lo = 0;
    let hi = nums.length - 1;
    snap(2, { target, lo, hi }, `Start lo at the first index and hi at the last (${hi}).`, {
      pointers: { lo, hi },
    });

    for (;;) {
      const p = { pointers: { lo, hi }, dim: outside(lo, hi) };
      if (!(lo < hi)) {
        snap(
          3,
          { target, lo, hi },
          "The pointers have met, so every candidate pair has been ruled out.",
          p,
        );
        break;
      }
      snap(3, { target, lo, hi }, `lo (${lo}) is still left of hi (${hi}); keep going.`, p);
      const s = nums[lo] + nums[hi];
      const vars = { target, lo, hi, s };
      snap(4, vars, `${nums[lo]} + ${nums[hi]} = ${s}`, { ...p, active: [lo, hi] });
      if (s === target) {
        snap(5, vars, `${s} equals the target.`, { ...p, active: [lo, hi] });
        snap(6, vars, `Done: indices ${lo} and ${hi}.`, { ...p, found: [lo, hi] });
        return frames;
      }
      snap(5, vars, `${s} is not ${target}.`, { ...p, active: [lo, hi] });
      if (s < target) {
        snap(7, vars, "Too small. Only a larger left value can raise the sum.", {
          ...p,
          active: [lo, hi],
        });
        lo += 1;
        snap(8, { ...vars, lo }, `Advance lo to ${lo}.`, {
          pointers: { lo, hi },
          dim: outside(lo, hi),
        });
      } else {
        snap(7, vars, "Too large. Only a smaller right value can lower the sum.", {
          ...p,
          active: [lo, hi],
        });
        snap(9, vars, "Take the else branch.", { ...p, active: [lo, hi] });
        hi -= 1;
        snap(10, { ...vars, hi }, `Pull hi back to ${hi}.`, {
          pointers: { lo, hi },
          dim: outside(lo, hi),
        });
      }
    }
    snap(11, { target, lo, hi }, "No pair exists; return None.", { dim: nums.map((_, i) => i) });
    return frames;
  },
});
