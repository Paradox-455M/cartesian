import { randInt, range } from "../helpers";
import { defineAlgorithm, type Cell, type Frame, type Scalar } from "../types";

const source = `def insert_all(keys, size):
    table = [None] * size
    for key in keys:
        slot = key % size
        while table[slot] is not None:
            slot = (slot + 1) % size
        table[slot] = key
    return table`;

interface Input {
  keys: number[];
  size: number;
}

const mod = (a: number, m: number) => ((a % m) + m) % m;

export const hashProbing = defineAlgorithm<Input>({
  id: "hash-probing",
  title: "Hash table with linear probing",
  blurb: "Hash each key to a home slot; if it is taken, walk right until a free slot appears.",
  complexity: { time: "O(1) average per insert", space: "O(size)" },
  source,
  leetcode: "design-hashmap",
  fields: [
    { key: "keys", label: "Keys", kind: "numbers", maxLen: 10, min: 0, max: 999 },
    { key: "size", label: "Table size", kind: "number", min: 5, max: 13 },
  ],
  defaultInput: { keys: [22, 41, 15, 33, 8, 66, 19, 52], size: 11 },
  randomize: ({ size }) => ({
    size,
    keys: Array.from({ length: randInt(5, Math.min(9, size)) }, () => randInt(0, 99)),
  }),
  trace({ keys: rawKeys, size }) {
    const keys = rawKeys.slice(0, size);
    const table: Cell[] = Array(size).fill(null);
    const frames: Frame[] = [];
    const labels = range(size).map(String);
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      rest: number[],
      extra: { slot?: number; home?: number; found?: number[] } = {},
    ) =>
      frames.push({
        line,
        vars,
        note,
        array: {
          values: [...table],
          labels,
          pointers: extra.slot !== undefined ? { slot: extra.slot } : {},
          active: extra.slot !== undefined ? [extra.slot] : [],
          settled: extra.home !== undefined && extra.home !== extra.slot ? [extra.home] : [],
          found: extra.found,
        },
        aux: [{ label: "Keys still to insert", items: rest.map(String), front: "start" }],
      });

    snap(
      1,
      { size },
      rawKeys.length > size
        ? `Only ${size} keys fit in ${size} slots, so the extra ${rawKeys.length - size} are left out.`
        : `Insert ${keys.length} keys into a table of ${size} slots.`,
      keys,
    );
    snap(2, { size }, "Every slot starts empty.", keys);
    keys.forEach((key, k) => {
      const rest = keys.slice(k + 1);
      snap(3, { size, key }, `Next key: ${key}.`, rest);
      let slot = mod(key, size);
      const home = slot;
      snap(
        4,
        { size, key, slot },
        `${key} % ${size} = ${slot}, so its home slot is ${slot}.`,
        rest,
        { slot, home },
      );
      let probes = 0;
      for (;;) {
        if (table[slot] === null) {
          snap(5, { size, key, slot }, `Slot ${slot} is free.`, rest, { slot, home });
          break;
        }
        snap(
          5,
          { size, key, slot },
          `Slot ${slot} already holds ${table[slot]}: a collision.`,
          rest,
          { slot, home },
        );
        slot = (slot + 1) % size;
        probes += 1;
        snap(
          6,
          { size, key, slot },
          `Probe the next slot, ${slot}${slot === 0 ? " (wrapping around)" : ""}.`,
          rest,
          { slot, home },
        );
      }
      table[slot] = key;
      snap(
        7,
        { size, key, slot },
        probes
          ? `Store ${key} in slot ${slot}, ${probes} step${probes > 1 ? "s" : ""} from home. Clusters make later probes longer.`
          : `Store ${key} directly in its home slot.`,
        rest,
        { found: [slot] },
      );
    });
    const load = keys.length / size;
    snap(
      8,
      { size },
      `Load factor ${keys.length}/${size} = ${load.toFixed(2)}. Keep it well below 1 to keep probes short.`,
      [],
    );
    return frames;
  },
});
