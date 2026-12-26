import type { Cell } from "../../engine/types";
import { compare, sqlSession, table, view } from "./sql";

const BUYERS: Record<string, string> = { A: "asha", B: "bilal", C: "chen", D: "dev" };
const CITIES: Record<string, string> = { P: "Pune", D: "Delhi", M: "Mumbai" };

export const anomaly = sqlSession<{ buyers: string; cities: string }>({
  id: "db-anomaly",
  title: "One fact stored many times",
  blurb: "A customer's city is repeated on every order. See what happens when the copies disagree.",
  source: `SELECT DISTINCT customer, city
FROM orders_flat
ORDER BY customer, city;`,
  fields: [
    {
      key: "buyers",
      label: "Customer of each order",
      kind: "text",
      maxLen: 8,
      allowed: /^[ABCD]*$/,
      hint: "the letters A to D",
    },
    {
      key: "cities",
      label: "City written on each order",
      kind: "text",
      maxLen: 8,
      allowed: /^[PDM]*$/,
      hint: "P = Pune, D = Delhi, M = Mumbai",
    },
  ],
  defaultInput: { buyers: "ABAACB", cities: "PDPMMD" },
  tables: ({ buyers, cities }) => [
    table(
      "orders_flat",
      ["order_id", "customer", "city"],
      [...buyers].map((b, i) => [101 + i, BUYERS[b], CITIES[cities[i] ?? "P"]]),
    ),
  ],
  run([flat], step) {
    const rows: Cell[][] = [];
    const result = () => table("Result", ["customer", "city"], rows);
    step("FROM orders_flat", "Each order repeats who bought and where they live.", [view(flat)]);
    flat.rows.forEach(([order, customer, city], i) => {
      const seen = rows.some((r) => r[0] === customer && r[1] === city);
      const clash = !seen && rows.some((r) => r[0] === customer);
      if (!seen) rows.push([customer, city]);
      step(
        "SELECT DISTINCT",
        seen
          ? `Order ${order} repeats what is already known.`
          : clash
            ? `Order ${order} says ${customer} lives in ${city}, which contradicts an earlier row.`
            : `Order ${order} is the first to mention ${customer}.`,
        [view(flat, { active: [i] }), view(result())],
      );
    });
    rows.sort((a, b) => compare(a[0], b[0]) || compare(a[1], b[1]));
    const twice = rows.filter((r, i) => rows[i - 1]?.[0] === r[0]).map((r) => r[0]);
    step(
      "ORDER BY",
      twice.length
        ? `${[...new Set(twice)].join(", ")} has two cities and nothing says which is true. A customers table allows only one.`
        : "One city each, so these rows could become a customers table keyed by customer.",
      [view(flat), view(result())],
    );
  },
});

export const lossless = sqlSession<{ buyers: string; cities: string }>({
  id: "db-split",
  title: "Split, then join back",
  blurb: "With the city kept once per customer, a join rebuilds the wide table on demand.",
  source: `SELECT o.order_id, c.name, c.city
FROM orders AS o
JOIN customers AS c
  ON c.id = o.customer_id
ORDER BY o.order_id;`,
  fields: [
    {
      key: "buyers",
      label: "Customer of each order",
      kind: "text",
      maxLen: 8,
      allowed: /^[ABCD]*$/,
      hint: "the letters A to D",
    },
    {
      key: "cities",
      label: "City of asha, bilal, chen, dev",
      kind: "text",
      maxLen: 4,
      allowed: /^[PDM]*$/,
      hint: "P = Pune, D = Delhi, M = Mumbai",
    },
  ],
  defaultInput: { buyers: "ABAACB", cities: "PDMP" },
  tables: ({ buyers, cities }) => [
    table(
      "customers",
      ["id", "name", "city"],
      Object.values(BUYERS).map((name, i) => [i + 1, name, CITIES[cities[i] ?? "P"]]),
    ),
    table(
      "orders",
      ["order_id", "customer_id"],
      [...buyers].map((b, i) => [101 + i, "ABCD".indexOf(b) + 1]),
    ),
  ],
  run([customers, orders], step) {
    const rows: Cell[][] = [];
    const result = () => table("Result", ["order_id", "name", "city"], rows);
    step("FROM orders", "An order stores only which customer it was.", [
      view(customers),
      view(orders),
    ]);
    orders.rows.forEach(([order, customer], i) => {
      const c = customers.rows.findIndex((r) => r[0] === customer);
      rows.push([order, customers.rows[c][1], customers.rows[c][2]]);
      step("ON c.id", `Order ${order} looks up customer ${customer}.`, [
        view(customers, { active: [c] }),
        view(orders, { active: [i] }),
        view(result()),
      ]);
    });
    step("ORDER BY", "Change a city in one row and every order shows the new one.", [
      view(customers),
      view(orders),
      view(result()),
    ]);
  },
});
