import { compare, sqlSession, table, view } from "./sql";

const PRODUCTS = ["pen", "lamp", "desk", "mug", "bag", "chair", "clock", "rug"];
const USERS = ["asha", "bilal", "chen", "dev", "esha", "farid", "gita", "hari"];
const CITIES: Record<string, string> = { P: "Pune", D: "Delhi", M: "Mumbai" };

export const filtering = sqlSession<{ prices: number[]; stock: number[] }>({
  id: "db-filter",
  title: "Filter, sort and limit",
  blurb: "The database reads FROM first and SELECT late. Watch each clause in the order it runs.",
  source: `SELECT name, price
FROM products
WHERE price <= 50
  AND stock > 0
ORDER BY price, name
LIMIT 3;`,
  fields: [
    { key: "prices", label: "Prices", kind: "numbers", maxLen: 8, min: 1, max: 200 },
    { key: "stock", label: "Stock", kind: "numbers", maxLen: 8, min: 0, max: 99 },
  ],
  defaultInput: { prices: [5, 45, 120, 12, 45, 80, 30], stock: [10, 2, 4, 0, 7, 1, 3] },
  tables: ({ prices, stock }) => [
    table(
      "products",
      ["name", "price", "stock"],
      prices.map((p, i) => [PRODUCTS[i], p, stock[i] ?? 0]),
    ),
  ],
  run([products], step) {
    const dim: number[] = [];
    const found: number[] = [];
    const now = (active: number[]) => [view(products, { active, dim, found })];
    step("FROM products", "Start with every row of the table.", now([]));
    products.rows.forEach(([name, price, stock], i) => {
      if ((price as number) > 50) {
        dim.push(i);
        step("WHERE price", `${name}: ${price} is over 50, so the row is dropped.`, now([i]));
        return;
      }
      if ((stock as number) > 0) found.push(i);
      else dim.push(i);
      step(
        "AND stock",
        `${name}: price passes, and stock ${stock} ${(stock as number) > 0 ? "passes too." : "fails."}`,
        now([i]),
      );
    });
    const rows = found.map((i) => products.rows[i].slice(0, 2));
    const result = () => view(table("Result", ["name", "price"], rows));
    step("SELECT", "Keep only the two columns asked for.", [...now([]), result()]);
    rows.sort((a, b) => compare(a[1], b[1]) || compare(a[0], b[0]));
    step("ORDER BY", "Sort by price; equal prices are settled by name.", [...now([]), result()]);
    rows.splice(3);
    step("LIMIT", "Cut to the first three. Without ORDER BY, which three would be luck.", [
      ...now([]),
      result(),
    ]);
  },
});

export const nullLogic = sqlSession<{ cities: string }>({
  id: "db-null",
  title: "NULL is not a value",
  blurb: "A comparison with NULL is neither true nor false, and WHERE keeps only what is true.",
  source: `SELECT name, city
FROM users
WHERE city <> 'Pune'
ORDER BY name;`,
  fields: [
    {
      key: "cities",
      label: "Cities",
      kind: "text",
      maxLen: 8,
      allowed: /^[PDM?]*$/,
      hint: "P = Pune, D = Delhi, M = Mumbai, ? = unknown",
    },
  ],
  defaultInput: { cities: "PD?MP?" },
  tables: ({ cities }) => [
    table(
      "users",
      ["name", "city"],
      [...cities].map((c, i) => [USERS[i], CITIES[c] ?? null]),
    ),
  ],
  run([users], step) {
    const dim: number[] = [];
    const found: number[] = [];
    const now = (active: number[]) => [view(users, { active, dim, found })];
    step("FROM users", "Start with every user. A NULL city means nobody knows it.", now([]));
    users.rows.forEach(([name, city], i) => {
      (city !== null && city !== "Pune" ? found : dim).push(i);
      step(
        "WHERE",
        city === null
          ? `${name}: NULL <> 'Pune' is UNKNOWN, not true, so the row is dropped.`
          : `${name}: '${city}' <> 'Pune' is ${city === "Pune" ? "FALSE" : "TRUE"}.`,
        now([i]),
      );
    });
    const rows = found.map((i) => [...users.rows[i]]);
    const result = () => view(table("Result", ["name", "city"], rows));
    step("SELECT", "Users with an unknown city are missing from the answer.", [
      ...now([]),
      result(),
    ]);
    rows.sort((a, b) => compare(a[0], b[0]));
    step("ORDER BY", "To include them, the filter must say OR city IS NULL.", [
      ...now([]),
      result(),
    ]);
  },
});
