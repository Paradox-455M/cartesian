import type { Cell } from "../../engine/types";
import { compare, sqlSession, table, view } from "./sql";

const PEOPLE = ["asha", "bilal", "chen", "dev", "esha", "farid", "gita", "hari"];
const BUYERS: Record<string, string> = { A: "asha", B: "bilal", C: "chen", D: "dev" };
const mean = (values: number[]) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;

export const aboveAverage = sqlSession<{ salaries: number[] }>({
  id: "db-subquery",
  title: "A subquery for one value",
  blurb: "The query in brackets runs first and hands a single number to the outer WHERE.",
  source: `SELECT name, salary
FROM employees
WHERE salary > (
  SELECT AVG(salary) FROM employees AS everyone
)
ORDER BY salary DESC, name;`,
  fields: [{ key: "salaries", label: "Salaries", kind: "numbers", maxLen: 8, min: 10, max: 300 }],
  defaultInput: { salaries: [90, 120, 60, 200, 110, 80] },
  tables: ({ salaries }) => [
    table(
      "employees",
      ["name", "salary"],
      salaries.map((s, i) => [PEOPLE[i], s]),
    ),
  ],
  run([employees], step) {
    const average = mean(employees.rows.map((r) => r[1] as number));
    const inner = () => view(table("subquery", ["AVG(salary)"], [[average]]));
    step("FROM employees$", "Start with every employee.", [view(employees)]);
    step(
      "SELECT AVG",
      average === null
        ? "The average of no rows is NULL."
        : `The subquery runs once and gives ${Math.round(average * 100) / 100}.`,
      [view(employees, { active: employees.rows.map((_, i) => i) }), inner()],
    );
    const dim: number[] = [];
    const found: number[] = [];
    employees.rows.forEach(([name, salary], i) => {
      const keep = (salary as number) > average!;
      (keep ? found : dim).push(i);
      step("WHERE salary", `${name}: ${salary} is ${keep ? "above" : "not above"} the average.`, [
        view(employees, { active: [i], dim, found }),
        inner(),
      ]);
    });
    const rows = found.map((i) => [...employees.rows[i]]);
    const all = () => [
      view(employees, { dim, found }),
      view(table("Result", ["name", "salary"], rows)),
    ];
    step("SELECT name", "Keep the rows that passed.", all());
    rows.sort((a, b) => compare(b[1], a[1]) || compare(a[0], b[0]));
    step("ORDER BY", "Highest paid first.", all());
  },
});

export const cte = sqlSession<{ buyers: string; amounts: number[] }>({
  id: "db-cte",
  title: "Name a step with WITH",
  blurb: "A common table expression is a named result that the rest of the query can read twice.",
  source: `WITH totals AS (
  SELECT customer, SUM(amount) AS total
  FROM orders
  GROUP BY customer
)
SELECT customer, total
FROM totals
WHERE total >= (SELECT AVG(total) FROM totals)
ORDER BY total DESC, customer;`,
  fields: [
    {
      key: "buyers",
      label: "Customer of each order",
      kind: "text",
      maxLen: 8,
      allowed: /^[ABCD]*$/,
      hint: "the letters A to D",
    },
    { key: "amounts", label: "Order amounts", kind: "numbers", maxLen: 8, min: 1, max: 500 },
  ],
  defaultInput: { buyers: "ABACBDA", amounts: [50, 200, 40, 30, 60, 90, 70] },
  tables: ({ buyers, amounts }) => [
    table(
      "orders",
      ["customer", "amount"],
      [...buyers].map((b, i) => [BUYERS[b], amounts[i] ?? 10]),
    ),
  ],
  run([orders], step) {
    const totals = table("totals", ["customer", "total"], []);
    step("FROM orders", "The WITH part runs first, over every order.", [view(orders)]);
    orders.rows.forEach(([customer, amount], i) => {
      let g = totals.rows.findIndex((r) => r[0] === customer);
      if (g < 0) g = totals.rows.push([customer, 0]) - 1;
      totals.rows[g][1] = (totals.rows[g][1] as number) + (amount as number);
      step("GROUP BY", `${amount} is added to ${customer}.`, [
        view(orders, { active: [i] }),
        view(totals, { active: [g] }),
      ]);
    });
    const average = mean(totals.rows.map((r) => r[1] as number));
    step(
      "SELECT AVG(total)",
      average === null
        ? "There are no totals, so their average is NULL."
        : `totals is read a second time: the average total is ${Math.round(average * 100) / 100}.`,
      [view(totals)],
    );
    const dim: number[] = [];
    const found: number[] = [];
    totals.rows.forEach(([customer, total], i) => {
      const keep = (total as number) >= average!;
      (keep ? found : dim).push(i);
      step("WHERE total", `${customer}: ${total} ${keep ? "reaches" : "is below"} the average.`, [
        view(totals, { active: [i], dim, found }),
      ]);
    });
    const rows: Cell[][] = found.map((i) => [...totals.rows[i]]);
    rows.sort((a, b) => compare(b[1], a[1]) || compare(a[0], b[0]));
    step("ORDER BY", "Customers at or above the average, largest first.", [
      view(totals, { dim, found }),
      view(table("Result", ["customer", "total"], rows)),
    ]);
  },
});
