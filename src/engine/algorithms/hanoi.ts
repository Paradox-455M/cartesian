import { range } from "../helpers";
import { defineAlgorithm, type Frame, type Scalar } from "../types";

const source = `def hanoi(n, src, dst, via):
    if n == 0:
        return
    hanoi(n - 1, src, via, dst)
    move(src, dst)
    hanoi(n - 1, via, dst, src)`;

type Peg = "A" | "B" | "C";

export const hanoi = defineAlgorithm<{ disks: number }>({
  id: "hanoi",
  title: "Tower of Hanoi",
  blurb:
    "To move n disks, move n−1 out of the way, move the biggest, then move the n−1 back on top.",
  complexity: { time: "O(2ⁿ) moves", space: "O(n) call depth" },
  source,
  fields: [{ key: "disks", label: "Disks", kind: "number", min: 1, max: 5 }],
  defaultInput: { disks: 3 },
  trace({ disks }) {
    const pegs: Record<Peg, number[]> = { A: range(disks).map((i) => disks - i), B: [], C: [] };
    const calls: string[] = [];
    const frames: Frame[] = [];
    let moves = 0;
    const snap = (line: number, vars: Record<string, Scalar>, note: string, active?: Peg) =>
      frames.push({
        line,
        vars,
        note,
        stacks: {
          discs: true,
          active,
          stacks: (["A", "B", "C"] as Peg[]).map((p) => ({ label: p, items: [...pegs[p]] })),
        },
        aux: [
          { label: "call stack (newest last)", items: [...calls], front: "end" },
          { label: "moves", items: [String(moves)] },
        ],
      });

    const solve = (n: number, src: Peg, dst: Peg, via: Peg) => {
      const vars = { n, src, dst, via };
      calls.push(`hanoi(${n}, ${src}→${dst})`);
      snap(
        1,
        vars,
        `Call: move ${n} disk${n === 1 ? "" : "s"} from ${src} to ${dst} using ${via}.`,
      );
      if (n === 0) {
        snap(2, vars, "n is 0: the base case.");
        snap(3, vars, "Nothing to move; return to the caller.");
        calls.pop();
        return;
      }
      snap(2, vars, `n is ${n}, so recurse.`);
      snap(
        4,
        vars,
        n > 1
          ? `First park the top ${n - 1} on ${via}.`
          : "Nothing sits above this disk, so the first call returns at once.",
      );
      solve(n - 1, src, via, dst);
      const disk = pegs[src].pop()!;
      pegs[dst].push(disk);
      moves += 1;
      snap(5, vars, `Back in hanoi(${n}). Move disk ${disk} from ${src} to ${dst}.`, dst);
      snap(
        6,
        vars,
        n > 1
          ? `Now bring the ${n - 1} parked disk${n > 2 ? "s" : ""} from ${via} onto ${dst}.`
          : "Nothing was parked, so this call returns at once too.",
      );
      solve(n - 1, via, dst, src);
      calls.pop();
    };
    solve(disks, "A", "C", "B");
    frames.push({
      ...frames[frames.length - 1],
      line: 6,
      note: `Done in ${moves} moves, which is 2^${disks} − 1.`,
    });
    return frames;
  },
});
