import type { DbQuestion } from "./types";
import { table } from "./sessions/sql";

const pg = (page: string, title: string) => ({
  title: `PostgreSQL docs: ${title}`,
  url: `https://www.postgresql.org/docs/current/${page}.html`,
});
const WHERE = pg("queries-table-expressions", "Table expressions");
const AGGREGATES = pg("functions-aggregate", "Aggregate functions");

export const questions: DbQuestion[] = [
  {
    chapter: 1,
    slug: "overdue-invoices",
    title: "Overdue invoices",
    difficulty: "Easy",
    prompt:
      "List the invoices that are **unpaid** and were due before `2026-03-01`, largest amount first. Return the id, customer and amount.",
    tables: [
      table(
        "invoices",
        ["id", "customer", "amount", "due_date", "paid_date"],
        [
          [1, "Acme", 900, "2026-01-15", "2026-01-14"],
          [2, "Bolt", 450, "2026-02-10", null],
          [3, "Acme", 1200, "2026-02-28", null],
          [4, "Core", 300, "2026-03-05", null],
          [5, "Bolt", 450, "2026-01-20", null],
        ],
      ),
    ],
    approach: [
      "Unpaid means `paid_date IS NULL`. `= NULL` would match nothing.",
      "Dates written as `YYYY-MM-DD` compare correctly, both as dates and as text.",
      "Two invoices have the same amount, so add `id` as a second sort column.",
    ],
    solution: `SELECT id, customer, amount
FROM invoices
WHERE paid_date IS NULL
  AND due_date < '2026-03-01'
ORDER BY amount DESC, id;`,
    result: {
      columns: ["id", "customer", "amount"],
      rows: [
        [3, "Acme", 1200],
        [2, "Bolt", 450],
        [5, "Bolt", 450],
      ],
    },
    followUps: [
      {
        q: "Which index would help?",
        a: "In PostgreSQL or SQLite, a partial index on `due_date` `WHERE paid_date IS NULL`: it holds only the unpaid rows, which are the few you search.",
      },
      {
        q: "How would you show days overdue?",
        a: "Subtract the due date from the reporting date. The syntax differs: PostgreSQL subtracts dates directly, SQLite uses `julianday()`, MySQL `DATEDIFF()`.",
      },
    ],
    sources: [WHERE, pg("indexes-partial", "Partial indexes")],
  },
  {
    chapter: 1,
    slug: "not-referred-by",
    title: "Users not referred by Asha",
    difficulty: "Easy",
    prompt:
      "Each user may have been referred by another. List the names of users **not** referred by user 1, including those nobody referred.",
    tables: [
      table(
        "users",
        ["id", "name", "referred_by"],
        [
          [1, "Asha", null],
          [2, "Bilal", 1],
          [3, "Chen", 2],
          [4, "Dev", null],
          [5, "Esha", 1],
          [6, "Farid", 3],
        ],
      ),
    ],
    approach: [
      "`referred_by <> 1` alone loses everyone with no referrer, because NULL <> 1 is UNKNOWN.",
      "Ask for those rows explicitly.",
    ],
    solution: `SELECT name
FROM users
WHERE referred_by <> 1
   OR referred_by IS NULL
ORDER BY name;`,
    result: { columns: ["name"], rows: [["Asha"], ["Chen"], ["Dev"], ["Farid"]] },
    followUps: [
      {
        q: "Write it as one condition.",
        a: "`WHERE COALESCE(referred_by, 0) <> 1`. It is shorter, but wrapping the column in a function usually stops a plain index on it being used.",
      },
      {
        q: "Is there a standard null-safe comparison?",
        a: "`referred_by IS DISTINCT FROM 1` in PostgreSQL (SQLite spells it `IS NOT`, MySQL has `<=>` for null-safe equality).",
      },
    ],
    sources: [pg("functions-comparison", "Comparison functions"), WHERE],
  },
  {
    chapter: 2,
    slug: "no-orders-this-year",
    title: "Customers with no orders this year",
    difficulty: "Medium",
    prompt:
      "Find customers with **no order placed in 2026**, including those who never ordered at all.",
    tables: [
      table(
        "customers",
        ["id", "name"],
        [
          [1, "Asha"],
          [2, "Bilal"],
          [3, "Chen"],
          [4, "Dev"],
        ],
      ),
      table(
        "orders",
        ["id", "customer_id", "placed_on"],
        [
          [101, 1, "2025-11-02"],
          [102, 1, "2026-01-09"],
          [103, 2, "2025-06-30"],
          [104, 4, "2026-02-14"],
        ],
      ),
    ],
    approach: [
      "Left join customers to their **2026** orders only, so the date belongs in `ON`.",
      "Customers left with a NULL order id had none.",
      "Putting the date in `WHERE` would drop the NULL rows, and with them Chen.",
    ],
    solution: `SELECT c.name
FROM customers AS c
LEFT JOIN orders AS o
  ON o.customer_id = c.id
 AND o.placed_on >= '2026-01-01'
 AND o.placed_on < '2027-01-01'
WHERE o.id IS NULL
ORDER BY c.name;`,
    result: { columns: ["name"], rows: [["Bilal"], ["Chen"]] },
    followUps: [
      {
        q: "Write it with `NOT EXISTS`.",
        a: "`SELECT name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.placed_on >= '2026-01-01' AND o.placed_on < '2027-01-01') ORDER BY name;`",
      },
      {
        q: "Why a range rather than `YEAR(placed_on) = 2026`?",
        a: "A range can use an index on `(customer_id, placed_on)`. A function on the column usually cannot, and `YEAR` is not portable.",
      },
    ],
    sources: [pg("tutorial-join", "Joins between tables"), WHERE],
  },
  {
    chapter: 2,
    slug: "earning-more-than-manager",
    title: "Paid more than their manager",
    difficulty: "Easy",
    prompt:
      "Find employees who earn **more than their manager**. Return both names and both salaries.",
    tables: [
      table(
        "employees",
        ["id", "name", "salary", "manager_id"],
        [
          [1, "Asha", 200, null],
          [2, "Bilal", 150, 1],
          [3, "Chen", 170, 2],
          [4, "Dev", 140, 2],
          [5, "Esha", 210, 1],
        ],
      ),
    ],
    approach: [
      "The manager is another row of the same table: join it to itself under two aliases.",
      "An inner join is right, because someone with no manager cannot earn more than one.",
    ],
    solution: `SELECT e.name, e.salary, m.name AS manager, m.salary AS manager_salary
FROM employees AS e
JOIN employees AS m
  ON m.id = e.manager_id
WHERE e.salary > m.salary
ORDER BY e.name;`,
    result: {
      columns: ["name", "salary", "manager", "manager_salary"],
      rows: [
        ["Chen", 170, "Bilal", 150],
        ["Esha", 210, "Asha", 200],
      ],
    },
    followUps: [
      {
        q: "How would you list everyone under Asha, at any depth?",
        a: "A recursive common table expression: start with Asha's reports, then repeatedly join the employees whose manager is already in the set.",
      },
      {
        q: "What index does the self join want?",
        a: "The join looks managers up by `id`, which the primary key already covers. An index on `manager_id` helps the opposite question, finding someone's reports.",
      },
    ],
    sources: [pg("tutorial-join", "Joins between tables"), pg("queries-with", "WITH queries")],
  },
  {
    chapter: 3,
    slug: "duplicate-emails",
    title: "Find duplicate accounts",
    difficulty: "Easy",
    prompt:
      "Sign-up let the same email in with different capitals. List each address used **more than once**, in lower case, with how many accounts use it.",
    tables: [
      table(
        "accounts",
        ["id", "email"],
        [
          [1, "asha@x.com"],
          [2, "Bilal@x.com"],
          [3, "ASHA@x.com"],
          [4, "chen@x.com"],
          [5, "bilal@x.com"],
          [6, "Asha@X.com"],
        ],
      ),
    ],
    approach: [
      "Group by the lower-cased address, not the stored one.",
      "Keep groups with more than one row: that is a `HAVING` condition.",
    ],
    solution: `SELECT lower(email) AS address, COUNT(*) AS accounts
FROM accounts
GROUP BY lower(email)
HAVING COUNT(*) > 1
ORDER BY accounts DESC, address;`,
    result: {
      columns: ["address", "accounts"],
      rows: [
        ["asha@x.com", 3],
        ["bilal@x.com", 2],
      ],
    },
    followUps: [
      {
        q: "How do you stop it happening again?",
        a: "A unique index on the expression, `CREATE UNIQUE INDEX ON accounts (lower(email))` in PostgreSQL, after cleaning up the existing rows.",
      },
      {
        q: "Which row should survive the clean-up?",
        a: "That is a product decision, often the oldest or the most recently used. Move related rows to the survivor in one transaction before deleting the rest.",
      },
    ],
    sources: [AGGREGATES, pg("indexes-expressional", "Indexes on expressions")],
  },
  {
    chapter: 3,
    slug: "signup-conversion",
    title: "Conversion by country",
    difficulty: "Medium",
    prompt:
      "For each country with **at least 3 users**, return the number of users, how many are on a paid plan, and the paid percentage to one decimal. Best rate first.",
    tables: [
      table(
        "users",
        ["id", "country", "plan"],
        [
          [1, "IN", "paid"],
          [2, "IN", "free"],
          [3, "IN", "free"],
          [4, "US", "paid"],
          [5, "US", "paid"],
          [6, "US", "free"],
          [7, "FR", "paid"],
          [8, "IN", "paid"],
        ],
      ),
    ],
    approach: [
      "Count paid users with a `CASE` inside `SUM`, so free users stay in the total.",
      "Multiply by `100.0` before dividing, or integer division gives 0.",
      "The size rule is about groups, so it goes in `HAVING`.",
    ],
    solution: `SELECT country,
       COUNT(*) AS users,
       SUM(CASE WHEN plan = 'paid' THEN 1 ELSE 0 END) AS paid,
       ROUND(100.0 * SUM(CASE WHEN plan = 'paid' THEN 1 ELSE 0 END) / COUNT(*), 1) AS paid_pct
FROM users
GROUP BY country
HAVING COUNT(*) >= 3
ORDER BY paid_pct DESC, country;`,
    result: {
      columns: ["country", "users", "paid", "paid_pct"],
      rows: [
        ["US", 3, 2, 66.7],
        ["IN", 4, 2, 50.0],
      ],
    },
    followUps: [
      {
        q: "Why is France missing, and is that right?",
        a: "It has one user. A rate from one user is noise, but say so in the report rather than let a country silently vanish.",
      },
      {
        q: "How would you add a row for all countries together?",
        a: "`GROUP BY ROLLUP(country)` in PostgreSQL, or `WITH ROLLUP` in MySQL. SQLite has neither, so use `UNION ALL` with an ungrouped query.",
      },
    ],
    sources: [AGGREGATES, pg("queries-table-expressions", "GROUPING SETS and ROLLUP")],
  },
];
