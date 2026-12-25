import { randInt, range, show } from "../helpers";
import { defineAlgorithm, type Coord, type Frame, type Scalar } from "../types";

// ── Chapter 7 · Rotate Image (transpose, then mirror) ───────────────────────────────

export const rotateImage = defineAlgorithm<{ n: number }>({
  id: "rotate-image",
  title: "Rotate a matrix 90° in place",
  blurb:
    "A clockwise quarter-turn is a transpose (swap across the diagonal) followed by reversing every row.",
  complexity: { time: "O(n²)", space: "O(1)" },
  leetcode: "rotate-image",
  source: `def rotate(m):
    n = len(m)
    for r in range(n):
        for c in range(r + 1, n):
            m[r][c], m[c][r] = m[c][r], m[r][c]
    for row in m:
        row.reverse()
    return m`,
  fields: [{ key: "n", label: "Size n", kind: "number", min: 2, max: 6 }],
  defaultInput: { n: 4 },
  trace({ n }) {
    const m = range(n).map((r) => range(n).map((c) => r * n + c + 1));
    const frames: Frame[] = [];
    const diag: Coord[] = range(n).map((k) => [k, k]);
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      extra: { active?: Coord[]; found?: Coord[]; marked?: Coord[] } = {},
    ) =>
      frames.push({
        line,
        vars,
        note,
        grid: {
          cells: m.map((row) => [...row]),
          rowLabels: range(n).map(String),
          colLabels: range(n).map(String),
          ...extra,
        },
      });

    snap(1, {}, `Rotate a ${n}×${n} matrix clockwise without a second matrix.`);
    snap(2, { n }, "Step 1 is a transpose: mirror every cell across the main diagonal.", {
      marked: diag,
    });
    for (let r = 0; r < n; r++) {
      snap(
        3,
        { n, r },
        `Row ${r}: swap with the column of the same index, right of the diagonal only.`,
        { marked: diag },
      );
      for (let c = r + 1; c < n; c++) {
        snap(4, { n, r, c }, `Pair (${r}, ${c}) with (${c}, ${r}).`, {
          active: [
            [r, c],
            [c, r],
          ],
          marked: diag,
        });
        [m[r][c], m[c][r]] = [m[c][r], m[r][c]];
        snap(5, { n, r, c }, `Swapped ${m[c][r]} and ${m[r][c]}.`, {
          found: [
            [r, c],
            [c, r],
          ],
          marked: diag,
        });
      }
    }
    for (let r = 0; r < n; r++) {
      const row: Coord[] = range(n).map((c) => [r, c]);
      snap(6, { n, r }, `Step 2: reverse row ${r}.`, { active: row });
      m[r].reverse();
      snap(7, { n, r }, `Row ${r} now reads ${m[r].join(", ")}.`, { found: row });
    }
    snap(
      8,
      { n },
      "The first column of the original is now the top row, read bottom-up. That's a 90° clockwise turn.",
    );
    return frames;
  },
});

// ── Chapter 8 · Linked List Cycle (Floyd) ───────────────────────────────────────────

export const floydCycle = defineAlgorithm<{ values: number[]; pos: number }>({
  id: "floyd-cycle",
  title: "Cycle detection (tortoise and hare)",
  blurb:
    "Move one pointer one step and another two. In a cycle the fast one must eventually lap the slow one.",
  complexity: { time: "O(n)", space: "O(1)" },
  leetcode: "linked-list-cycle",
  source: `def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False`,
  fields: [
    { key: "values", label: "Node values", kind: "numbers", maxLen: 8, min: -99, max: 99 },
    { key: "pos", label: "Tail links to index (−1 = none)", kind: "number", min: -1, max: 7 },
  ],
  defaultInput: { values: [3, 8, 1, 6, 4, 9, 2], pos: 2 },
  trace({ values, pos: rawPos }) {
    const n = values.length;
    const pos = rawPos >= 0 && rawPos < n ? rawPos : -1;
    const next: (number | null)[] = values.map((_, i) =>
      i + 1 < n ? i + 1 : pos >= 0 ? pos : null,
    );
    const frames: Frame[] = [];
    const val = (i: number | null) => (i === null ? null : values[i]);
    const snap = (line: number, note: string, slow: number | null, fast: number | null) =>
      frames.push({
        line,
        note,
        vars: { slow: val(slow), fast: val(fast) },
        list: { values: [...values], next: [...next], pointers: { slow, fast } },
      });

    const head = n ? 0 : null;
    snap(
      1,
      pos >= 0
        ? `The tail (${values[n - 1]}) links back to index ${pos}. Can we tell without marking nodes?`
        : "This list ends in None. Can we tell without marking nodes?",
      head,
      head,
    );
    let slow = head;
    let fast = head;
    snap(2, "Both pointers start at the head.", slow, fast);
    let steps = 0;
    for (;;) {
      if (fast === null || next[fast] === null) {
        snap(3, "fast ran off the end of the list.", slow, fast);
        break;
      }
      snap(3, "fast can still take two steps.", slow, fast);
      slow = next[slow!];
      snap(4, `slow moves one step to ${show(val(slow))}.`, slow, fast);
      fast = next[next[fast]!];
      steps += 1;
      snap(5, `fast moves two steps to ${show(val(fast))}.`, slow, fast);
      if (slow === fast) {
        snap(6, `They meet at node ${val(slow)} after ${steps} rounds.`, slow, fast);
        snap(7, "Only a cycle lets the fast pointer catch up. Return True.", slow, fast);
        return frames;
      }
      snap(6, "Not the same node yet.", slow, fast);
    }
    snap(8, "Reaching None proves there's no cycle. Return False.", slow, fast);
    return frames;
  },
});

// ── Chapter 9 · Daily Temperatures (monotonic stack) ────────────────────────────────

export const dailyTemps = defineAlgorithm<{ temps: number[] }>({
  id: "daily-temps",
  title: "Monotonic stack: next warmer day",
  blurb:
    "Keep indices of days still waiting for a warmer one. The stack's temperatures always decrease from bottom to top.",
  complexity: { time: "O(n)", space: "O(n)" },
  leetcode: "daily-temperatures",
  source: `def daily_temperatures(temps):
    answer = [0] * len(temps)
    stack = []
    for i, t in enumerate(temps):
        while stack and temps[stack[-1]] < t:
            j = stack.pop()
            answer[j] = i - j
        stack.append(i)
    return answer`,
  fields: [{ key: "temps", label: "Temperatures", kind: "numbers", maxLen: 12, min: -50, max: 60 }],
  defaultInput: { temps: [73, 74, 75, 71, 69, 72, 76, 73] },
  randomize: () => ({ temps: Array.from({ length: randInt(6, 10) }, () => randInt(60, 80)) }),
  trace({ temps }) {
    const answer = temps.map(() => 0);
    const stack: number[] = [];
    const resolved: number[] = [];
    const frames: Frame[] = [];
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      extra: { active?: number[]; found?: number[] } = {},
    ) =>
      frames.push({
        line,
        vars,
        note,
        array: {
          values: [...temps],
          pointers: typeof vars.i === "number" ? { i: vars.i } : {},
          settled: [...resolved],
          ...extra,
        },
        stacks: {
          stacks: [{ label: "stack (index:temp)", items: stack.map((k) => `${k}:${temps[k]}`) }],
        },
        aux: [{ label: "answer", items: answer.map(String) }],
      });

    snap(1, {}, "For each day, how many days until it gets warmer?");
    snap(2, {}, "Days that never get warmer keep 0.");
    snap(3, {}, "The stack holds days still waiting.");
    temps.forEach((t, i) => {
      snap(4, { i, t }, `Day ${i}: ${t}°.`, { active: [i] });
      while (stack.length && temps[stack[stack.length - 1]] < t) {
        const top = stack[stack.length - 1];
        snap(5, { i, t }, `Day ${top} (${temps[top]}°) is cooler than today.`, {
          active: [i, top],
        });
        const j = stack.pop()!;
        snap(6, { i, t, j }, `Pop day ${j}: today is its answer.`, { active: [i], found: [j] });
        answer[j] = i - j;
        resolved.push(j);
        snap(7, { i, t, j }, `answer[${j}] = ${i} − ${j} = ${i - j}.`, { found: [j] });
      }
      snap(
        5,
        { i, t },
        stack.length
          ? `Day ${stack[stack.length - 1]} is not cooler, so stop popping.`
          : "Nothing left to resolve.",
        { active: [i] },
      );
      stack.push(i);
      snap(8, { i, t }, `Day ${i} now waits on the stack.`);
    });
    snap(
      9,
      {},
      `Every index is pushed and popped at most once: O(n). Answer: [${answer.join(", ")}].`,
    );
    return frames;
  },
});

// ── Chapter 10 · Sliding Window Maximum (monotonic deque) ───────────────────────────

export const slidingMax = defineAlgorithm<{ values: number[]; k: number }>({
  id: "sliding-max",
  title: "Sliding window maximum with a deque",
  blurb:
    "The deque keeps candidate indices with decreasing values. The front is always the current window's maximum.",
  complexity: { time: "O(n)", space: "O(k)" },
  leetcode: "sliding-window-maximum",
  source: `def max_sliding_window(nums, k):
    dq = deque()
    out = []
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out`,
  fields: [
    { key: "values", label: "Values", kind: "numbers", maxLen: 12, min: -99, max: 99 },
    { key: "k", label: "Window k", kind: "number", min: 1, max: 6 },
  ],
  defaultInput: { values: [1, 3, -1, -3, 5, 3, 6, 7, 2], k: 3 },
  randomize: ({ k }) => ({
    k,
    values: Array.from({ length: randInt(7, 11) }, () => randInt(-5, 15)),
  }),
  trace({ values: nums, k }) {
    const dq: number[] = [];
    const out: number[] = [];
    const frames: Frame[] = [];
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      i: number | null,
      extra: { active?: number[]; found?: number[] } = {},
    ) =>
      frames.push({
        line,
        vars,
        note,
        array: {
          values: [...nums],
          pointers: i === null ? {} : { i },
          settled: i === null ? [] : range(nums.length).filter((q) => q > i - k && q <= i),
          ...extra,
        },
        aux: [
          {
            label: "deque (front → back, index:value)",
            items: dq.map((q) => `${q}:${nums[q]}`),
            front: "start",
          },
          { label: "out", items: out.map(String) },
        ],
      });

    snap(1, { k }, `Report the maximum of every window of ${k} consecutive values.`, null);
    snap(2, { k }, "The deque stores indices, not values.", null);
    snap(3, { k }, "out collects one maximum per window.", null);
    nums.forEach((x, i) => {
      snap(4, { k, i, x }, `Slide in index ${i} (${x}).`, i, { active: [i] });
      while (dq.length && nums[dq[dq.length - 1]] <= x) {
        const b = dq[dq.length - 1];
        snap(
          5,
          { k, i, x },
          `${nums[b]} ≤ ${x}: it can never be a maximum again while ${x} is in the window.`,
          i,
          { active: [i, b] },
        );
        dq.pop();
        snap(6, { k, i, x }, `Drop index ${b} from the back.`, i, { active: [i] });
      }
      snap(
        5,
        { k, i, x },
        dq.length
          ? `The back (${nums[dq[dq.length - 1]]}) is bigger than ${x}; keep it.`
          : "The deque is empty.",
        i,
        { active: [i] },
      );
      dq.push(i);
      snap(7, { k, i, x }, `Append index ${i}.`, i);
      if (dq[0] <= i - k) {
        snap(8, { k, i, x }, `Front index ${dq[0]} has slid out of the window.`, i, {
          active: [dq[0]],
        });
        dq.shift();
        snap(9, { k, i, x }, "Pop it from the front.", i);
      } else snap(8, { k, i, x }, `Front index ${dq[0]} is still inside the window.`, i);
      if (i >= k - 1) {
        snap(10, { k, i, x }, "The window is full.", i);
        out.push(nums[dq[0]]);
        snap(11, { k, i, x }, `Its maximum is the front: ${nums[dq[0]]}.`, i, { found: [dq[0]] });
      } else snap(10, { k, i, x }, `Only ${i + 1} of ${k} values so far.`, i);
    });
    snap(12, { k }, `Maxima: [${out.join(", ")}].`, null);
    return frames;
  },
});

// ── Chapter 11 · Pow(x, n) by fast exponentiation ───────────────────────────────────

export const fastPower = defineAlgorithm<{ x: number; n: number }>({
  id: "fast-power",
  title: "Fast power by halving",
  blurb:
    "xⁿ = (x^(n/2))², times one extra x when n is odd. Halving n each call gives O(log n) multiplications.",
  complexity: { time: "O(log n)", space: "O(log n) stack" },
  leetcode: "powx-n",
  source: `def power(x, n):
    if n == 0:
        return 1
    half = power(x, n // 2)
    if n % 2 == 0:
        return half * half
    return half * half * x`,
  fields: [
    { key: "x", label: "x", kind: "number", min: -5, max: 5 },
    { key: "n", label: "n", kind: "number", min: 0, max: 20 },
  ],
  defaultInput: { x: 3, n: 13 },
  trace({ x, n: top }) {
    const calls: string[] = [];
    const frames: Frame[] = [];
    let mults = 0;
    const snap = (line: number, vars: Record<string, Scalar>, note: string) =>
      frames.push({
        line,
        vars,
        note,
        aux: [
          { label: "call stack (newest last)", items: [...calls], front: "end" },
          { label: "multiplications", items: [`${mults} (naive: ${Math.max(0, top - 1)})`] },
          { label: "n in binary", items: [top.toString(2)] },
        ],
      });

    const power = (n: number): number => {
      calls.push(`power(${x}, ${n})`);
      snap(1, { x, n }, `Compute ${x}^${n}.`);
      if (n === 0) {
        snap(2, { x, n }, "n is 0.");
        snap(3, { x, n }, "Anything to the power 0 is 1.");
        calls.pop();
        return 1;
      }
      snap(2, { x, n }, `n is ${n}: halve it.`);
      snap(4, { x, n }, `First get ${x}^${Math.floor(n / 2)}.`);
      const half = power(Math.floor(n / 2));
      snap(4, { x, n, half }, `Back in power(${x}, ${n}) with half = ${half}.`);
      if (n % 2 === 0) {
        snap(5, { x, n, half }, `${n} is even.`);
        mults += 1;
        const r = half * half;
        snap(6, { x, n, half }, `${half} × ${half} = ${r}.`);
        calls.pop();
        return r;
      }
      snap(5, { x, n, half }, `${n} is odd, so one extra factor of ${x}.`);
      mults += 2;
      const r = half * half * x;
      snap(7, { x, n, half }, `${half} × ${half} × ${x} = ${r}.`);
      calls.pop();
      return r;
    };
    const result = power(top);
    frames.push({
      ...frames[frames.length - 1],
      note: `${x}^${top} = ${result}, using ${mults} multiplications instead of ${Math.max(0, top - 1)}.`,
    });
    return frames;
  },
});

// ── Chapter 12 · Coin Change (bottom-up DP) ─────────────────────────────────────────

export const coinChange = defineAlgorithm<{ coins: number[]; amount: number }>({
  id: "coin-change",
  title: "Coin change (fewest coins)",
  blurb:
    "dp[a] is the fewest coins that make amount a. Each entry tries every coin as the last one used.",
  complexity: { time: "O(amount · coins)", space: "O(amount)" },
  leetcode: "coin-change",
  source: `def coin_change(coins, amount):
    dp = [0] + [inf] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] + 1 < dp[a]:
                dp[a] = dp[a - c] + 1
    return dp[amount] if dp[amount] < inf else -1`,
  fields: [
    { key: "coins", label: "Coins", kind: "numbers", maxLen: 5, min: 1, max: 20 },
    { key: "amount", label: "Amount", kind: "number", min: 0, max: 20 },
  ],
  defaultInput: { coins: [1, 4, 5], amount: 12 },
  trace({ coins, amount }) {
    const dp: number[] = [0, ...Array(amount).fill(Infinity)];
    const frames: Frame[] = [];
    const cells = () => dp.map((v) => (Number.isFinite(v) ? v : "∞"));
    const snap = (
      line: number,
      vars: Record<string, Scalar>,
      note: string,
      extra: { active?: number[]; found?: number[]; settled?: number[] } = {},
    ) =>
      frames.push({
        line,
        vars,
        note,
        array: {
          values: cells(),
          labels: range(amount + 1).map((a) => `${a}¢`),
          pointers: typeof vars.a === "number" ? { a: vars.a } : {},
          ...extra,
        },
        aux: [{ label: "coins", items: coins.map(String) }],
      });

    snap(1, { amount }, `Fewest coins from {${coins.join(", ")}} that make ${amount}.`);
    snap(2, { amount }, "0 needs no coins. Everything else starts unreachable (∞).", {
      found: [0],
    });
    for (let a = 1; a <= amount; a++) {
      snap(3, { amount, a }, `Fill dp[${a}].`, { active: [a], settled: range(a) });
      for (const c of coins) {
        snap(4, { amount, a, c }, `Try a ${c} as the last coin.`, {
          active: [a],
          settled: range(a),
        });
        if (c <= a && dp[a - c] + 1 < dp[a]) {
          snap(
            5,
            { amount, a, c },
            `dp[${a - c}] + 1 = ${dp[a - c] + 1} beats ${Number.isFinite(dp[a]) ? dp[a] : "∞"}.`,
            { active: [a, a - c], settled: range(a) },
          );
          dp[a] = dp[a - c] + 1;
          snap(6, { amount, a, c }, `dp[${a}] = ${dp[a]}.`, { found: [a], settled: range(a) });
        } else {
          snap(
            5,
            { amount, a, c },
            c > a
              ? `${c} is bigger than ${a}.`
              : Number.isFinite(dp[a - c])
                ? `dp[${a - c}] + 1 = ${dp[a - c] + 1} is no better.`
                : `${a - c} is unreachable, so this coin doesn't help.`,
            { active: c <= a ? [a, a - c] : [a], settled: range(a) },
          );
        }
      }
    }
    const ans = Number.isFinite(dp[amount]) ? dp[amount] : -1;
    snap(
      7,
      { amount },
      ans >= 0
        ? `${ans} coins make ${amount}.`
        : `${amount} can't be made from these coins. Return -1.`,
      { found: [amount], settled: range(amount + 1) },
    );
    return frames;
  },
});
