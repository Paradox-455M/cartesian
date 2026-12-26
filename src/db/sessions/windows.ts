import type { Cell } from "../../engine/types";
import { compare, sqlSession, table, view } from "./sql";

const PEOPLE = ["asha", "bilal", "chen", "dev", "esha", "farid", "gita", "hari"];
const DEPTS: Record<string, string> = { A: "apps", B: "billing", C: "core" };

export const ranking = sqlSession<{ depts: string; salaries: number[] }>({
  id: "db-rank",
  title: "Rank inside each group",
  blurb: "A window function computes across related rows and keeps every one of them.",
  source: `SELECT dept, name, salary,
       RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS rnk,
       DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS dense
FROM employees
ORDER BY dept, salary DESC, name;`,
  fields: [
    {
      key: "depts",
      label: "Department of each person",
      kind: "text",
      maxLen: 8,
      allowed: /^[ABC]*$/,
      hint: "A = apps, B = billing, C = core",
    },
    { key: "salaries", label: "Salaries", kind: "numbers", maxLen: 8, min: 10, max: 300 },
  ],
  defaultInput: { depts: "AAAABBB", salaries: [120, 150, 120, 90, 80, 95, 95] },
  tables: ({ depts, salaries }) => [
    table(
      "employees",
      ["name", "dept", "salary"],
      [...depts].map((d, i) => [PEOPLE[i], DEPTS[d], salaries[i] ?? 100]),
    ),
  ],
  run([employees], step) {
    const result = table("Result", ["dept", "name", "salary", "rnk", "dense"], []);
    const sorted = employees.rows
      .map((r, i) => ({ i, name: r[0], dept: r[1], salary: r[2] as number }))
      .sort((a, b) => compare(a.dept, b.dept) || b.salary - a.salary || compare(a.name, b.name));
    step("FROM employees", "Start with every employee. None of them will be collapsed.", [
      view(employees),
    ]);
    let rank = 0;
    let dense = 0;
    sorted.forEach((row, k) => {
      const previous = sorted[k - 1];
      const fresh = previous?.dept !== row.dept;
      const tied = !fresh && previous.salary === row.salary;
      const before = sorted.slice(0, k).filter((o) => o.dept === row.dept).length;
      if (fresh) dense = 0;
      if (!tied) {
        rank = before + 1;
        dense++;
      }
      result.rows.push([row.dept, row.name, row.salary, rank, dense]);
      const show = () => [
        view(employees, { active: [row.i] }),
        view(result, { active: [result.rows.length - 1] }),
      ];
      step(
        "PARTITION BY dept ORDER BY salary DESC) AS rnk",
        fresh
          ? `${row.dept} starts a new partition, so ${row.name} is ranked 1.`
          : tied
            ? `${row.name} ties with the row above and shares rank ${rank}.`
            : `${row.name} has ${before} above, so RANK is ${rank}.`,
        show(),
      );
      step(
        "AS dense",
        dense === rank
          ? `DENSE_RANK is ${dense} too: no ties higher up.`
          : `DENSE_RANK is ${dense}: unlike RANK, it leaves no gap after a tie.`,
        show(),
      );
    });
    step("ORDER BY dept", "Every employee is still there, each with a position.", [view(result)]);
  },
});

export const running = sqlSession<{ amounts: number[] }>({
  id: "db-running",
  title: "Running total and moving average",
  blurb: "A frame says which neighbouring rows each calculation can see.",
  source: `SELECT day, amount,
       SUM(amount) OVER (ORDER BY day) AS running,
       AVG(amount) OVER (
         ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
       ) AS recent
FROM sales
ORDER BY day;`,
  fields: [{ key: "amounts", label: "Daily sales", kind: "numbers", maxLen: 8, min: 0, max: 200 }],
  defaultInput: { amounts: [10, 40, 25, 0, 60, 35] },
  tables: ({ amounts }) => [
    table(
      "sales",
      ["day", "amount"],
      amounts.map((a, i) => [i + 1, a]),
    ),
  ],
  run([sales], step) {
    const result = table("Result", ["day", "amount", "running", "recent"], []);
    step("FROM sales", "One row per day.", [view(sales)]);
    let total = 0;
    sales.rows.forEach(([day, amount], i) => {
      total += amount as number;
      const frame = sales.rows.slice(Math.max(0, i - 2), i + 1).map((r) => r[1] as number);
      const row: Cell[] = [day, amount, total, null];
      result.rows.push(row);
      const window = frame.map((_, k) => i - frame.length + 1 + k);
      step("AS running", `Everything up to day ${day} adds to ${total}.`, [
        view(sales, { active: sales.rows.slice(0, i + 1).map((_, k) => k) }),
        view(result, { active: [i] }),
      ]);
      row[3] = frame.reduce((a, b) => a + b, 0) / frame.length;
      step(
        "ROWS BETWEEN",
        `The frame holds ${frame.length} row${frame.length > 1 ? "s" : ""}: (${frame.join(" + ")}) / ${frame.length}.`,
        [view(sales, { active: window }), view(result, { active: [i] })],
      );
    });
    step("ORDER BY day;", "As many rows out as in.", [view(result)]);
  },
});
