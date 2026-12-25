import { randInt, range } from "../helpers";
import { defineAlgorithm, type Frame, type Scalar } from "../types";

const source = `def count_bits(x):
    count = 0
    while x:
        x &= x - 1
        count += 1
    return count`;

const WIDTH = 16;
const bitsOf = (x: number) => range(WIDTH).map((k) => (x >> (WIDTH - 1 - k)) & 1);
const lowestSet = (x: number) => (x === 0 ? -1 : WIDTH - 1 - Math.log2(x & -x));
const bin = (x: number) =>
  x
    .toString(2)
    .padStart(WIDTH, "0")
    .replace(/(.{4})(?!$)/g, "$1 ");

export const countBits = defineAlgorithm<{ x: number }>({
  id: "count-bits",
  title: "Counting set bits",
  blurb:
    "x & (x − 1) erases the lowest 1-bit, so the loop runs once per set bit rather than once per bit.",
  complexity: { time: "O(set bits)", space: "O(1)" },
  source,
  leetcode: "number-of-1-bits",
  fields: [{ key: "x", label: "x (0 – 65535)", kind: "number", min: 0, max: 65535 }],
  defaultInput: { x: 0b1011_0100_0110_1000 },
  randomize: () => ({ x: randInt(1, 65535) }),
  trace({ x: start }) {
    let x = start;
    const cleared: number[] = [];
    const frames: Frame[] = [];
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      active: number[] = [],
    ) =>
      frames.push({
        line,
        vars,
        note,
        array: {
          values: bitsOf(x),
          labels: range(WIDTH).map((k) => String(WIDTH - 1 - k)),
          pointers: {},
          active,
          settled: [...cleared],
          dim: range(WIDTH).filter((k) => !((x >> (WIDTH - 1 - k)) & 1) && !cleared.includes(k)),
        },
        aux: [{ label: "x in binary", items: [bin(x)] }],
      });

    snap(1, { x }, `Count the 1-bits in ${start}.`);
    let count = 0;
    snap(2, { x, count }, "count starts at 0.");
    while (x) {
      const k = lowestSet(x);
      snap(3, { x, count }, `x = ${x} is non-zero; its lowest set bit is bit ${WIDTH - 1 - k}.`, [
        k,
      ]);
      const before = x;
      x &= x - 1;
      cleared.push(k);
      snap(
        4,
        { x, count },
        `${before} & ${before - 1} = ${x}: that bit is gone, every higher bit is untouched.`,
        [k],
      );
      count += 1;
      snap(5, { x, count }, `count = ${count}.`);
    }
    snap(3, { x, count }, "x is 0: no set bits remain.");
    snap(
      6,
      { x, count },
      `${start} has ${count} set bit${count === 1 ? "" : "s"}. The loop ran ${count} times, not ${WIDTH}.`,
    );
    return frames;
  },
});
