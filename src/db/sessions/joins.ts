import type { Cell } from "../../engine/types";
import { compare, sqlSession, table, view } from "./sql";

const CUSTOMERS = table(
  "customers",
  ["id", "name"],
  [
    [1, "asha"],
    [2, "bilal"],
    [3, "chen"],
    [4, "dev"],
  ],
);

type Input = { owners: (number | null)[]; amounts: number[] };

const fields = [
  {
    key: "owners",
    label: "Customer id of each order",
    kind: "numbers" as const,
    gaps: true,
    maxLen: 6,
    min: 1,
    max: 5,
  },
  { key: "amounts", label: "Order amounts", kind: "numbers" as const, maxLen: 6, min: 1, max: 500 },
];

const tables = ({ owners, amounts }: Input) => [
  CUSTOMERS,
  table(
    "orders",
    ["id", "customer_id", "amount"],
    owners.map((owner, i) => [101 + i, owner, amounts[i] ?? 10]),
  ),
];

export const innerJoin = sqlSession<Input>({
  id: "db-inner-join",
  title: "Inner join",
  blurb: "A join pairs rows from two tables and keeps the pairs that satisfy ON.",
  source: `SELECT c.name, o.id AS order_id, o.amount
FROM customers AS c
JOIN orders AS o
  ON o.customer_id = c.id
ORDER BY c.name, o.id;`,
  fields,
  defaultInput: { owners: [1, 3, 1, null, 5], amounts: [250, 40, 90, 15, 70] },
  tables,
  run([customers, orders], step) {
    const rows: Cell[][] = [];
    const show = (c: number[], o: number[]) => [
      view(customers, { active: c }),
      view(orders, { active: o }),
      view(table("Result", ["name", "order_id", "amount"], rows)),
    ];
    step("FROM customers", "Take the customers one at a time.", show([], []));
    step("JOIN orders", "Each is compared with the orders.", show([], []));
    customers.rows.forEach(([id, name], i) => {
      orders.rows.forEach(([order, owner, amount], j) => {
        const match = owner === id;
        if (match) rows.push([name, order, amount]);
        step(
          "ON o.customer_id",
          owner === null
            ? `Order ${order} has no customer_id. NULL matches nothing, not even another NULL.`
            : `${name} and order ${order}: ${owner} ${match ? "=" : "≠"} ${id}${match ? ", so the pair is kept." : "."}`,
          show([i], [j]),
        );
      });
    });
    rows.sort((a, b) => compare(a[0], b[0]) || compare(a[1], b[1]));
    step(
      "ORDER BY",
      "Customers without orders, and orders without a matching customer, are both gone.",
      show([], []),
    );
  },
});

export const antiJoin = sqlSession<Input>({
  id: "db-anti-join",
  title: "Left join: who has no orders?",
  blurb: "A left join keeps every row on the left, padding with NULL where nothing matches.",
  source: `SELECT c.name
FROM customers AS c
LEFT JOIN orders AS o
  ON o.customer_id = c.id
WHERE o.id IS NULL
ORDER BY c.name;`,
  fields,
  defaultInput: { owners: [1, 3, 1], amounts: [250, 40, 90] },
  tables,
  run([customers, orders], step) {
    const joined = table("customers LEFT JOIN orders", ["name", "o.id", "o.amount"], []);
    const base = (active: number[]) => [view(customers, { active }), view(orders)];
    step("FROM customers", "Start from every customer.", base([]));
    step("LEFT JOIN", "No customer will be lost in this join.", [...base([]), view(joined)]);
    customers.rows.forEach(([id, name], i) => {
      const own = orders.rows.filter((o) => o[1] === id);
      for (const o of own) joined.rows.push([name, o[0], o[2]]);
      if (!own.length) joined.rows.push([name, null, null]);
      step(
        "ON o.customer_id",
        own.length
          ? `${name} matches ${own.length} order${own.length > 1 ? "s" : ""}.`
          : `${name} matches none, so one row is added with NULL for the order columns.`,
        [...base([i]), view(joined, { active: [joined.rows.length - 1] })],
      );
    });
    const dim: number[] = [];
    const found: number[] = [];
    joined.rows.forEach(([name, order], i) => {
      (order === null ? found : dim).push(i);
      step(
        "WHERE o.id IS NULL",
        order === null
          ? `${name}: no order id, keep.`
          : `${name}: has order ${order}, drop. This is the "anti-join".`,
        [view(joined, { active: [i], dim, found })],
      );
    });
    const rows = found.map((i) => [joined.rows[i][0]]);
    const all = () => [view(joined, { dim, found }), view(table("Result", ["name"], rows))];
    step("SELECT", "Only the names are needed.", all());
    rows.sort((a, b) => compare(a[0], b[0]));
    step("ORDER BY", "These customers have never ordered.", all());
  },
});
