import type { DbQuestion } from "./types";
import { table } from "./sessions/sql";

const pg = (page: string, title: string) => ({
  title: `PostgreSQL docs: ${title}`,
  url: `https://www.postgresql.org/docs/current/${page}.html`,
});
const lite = (page: string, title: string) => ({
  title: `SQLite docs: ${title}`,
  url: `https://www.sqlite.org/${page}.html`,
});
const WHERE = pg("queries-table-expressions", "Table expressions");
const AGGREGATES = pg("functions-aggregate", "Aggregate functions");
const WINDOWS = pg("functions-window", "Window functions");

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
  {
    chapter: 4,
    slug: "second-highest-salary",
    title: "The second highest salary",
    difficulty: "Medium",
    prompt: "Return the **second highest distinct** salary as `second`, or NULL if there is none.",
    tables: [
      table(
        "employees",
        ["id", "name", "salary"],
        [
          [1, "Asha", 300],
          [2, "Bilal", 200],
          [3, "Chen", 300],
          [4, "Dev", 100],
        ],
      ),
    ],
    approach: [
      'Two people share the top salary, so "second row after sorting" would be wrong.',
      "Take the largest salary that is below the largest salary.",
      "`MAX` over no rows is NULL, which handles the missing case for free.",
    ],
    solution: `SELECT MAX(salary) AS second
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);`,
    result: { columns: ["second"], rows: [[200]] },
    followUps: [
      {
        q: "Generalise to the Nth highest.",
        a: "`SELECT DISTINCT salary FROM (SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS r FROM employees) AS ranked WHERE r = 3;` for N = 3.",
      },
      {
        q: "What about `ORDER BY salary DESC LIMIT 1 OFFSET 1`?",
        a: "It needs `DISTINCT` to skip the tie, and returns no row, not NULL, when there is no second value.",
      },
    ],
    sources: [pg("functions-subquery", "Subquery expressions"), AGGREGATES],
  },
  {
    chapter: 4,
    slug: "top-earner-per-department",
    title: "Top earner in each department",
    difficulty: "Medium",
    prompt:
      "List the highest paid employee of each department. **Everyone tied** for the top should appear.",
    tables: [
      table(
        "employees",
        ["name", "dept", "salary"],
        [
          ["Asha", "apps", 150],
          ["Bilal", "apps", 180],
          ["Chen", "core", 160],
          ["Dev", "core", 160],
          ["Esha", "ops", 90],
        ],
      ),
    ],
    approach: [
      "`GROUP BY dept` gives each maximum but not who earns it.",
      "Compare each row with the maximum of **its own** department: a correlated subquery.",
    ],
    solution: `SELECT e.dept, e.name, e.salary
FROM employees AS e
WHERE e.salary = (
  SELECT MAX(x.salary) FROM employees AS x WHERE x.dept = e.dept
)
ORDER BY e.dept, e.name;`,
    result: {
      columns: ["dept", "name", "salary"],
      rows: [
        ["apps", "Bilal", 180],
        ["core", "Chen", 160],
        ["core", "Dev", 160],
        ["ops", "Esha", 90],
      ],
    },
    followUps: [
      {
        q: "Write it without a correlated subquery.",
        a: "Join to the grouped maxima: `JOIN (SELECT dept, MAX(salary) AS top FROM employees GROUP BY dept) AS t ON t.dept = e.dept AND t.top = e.salary`.",
      },
      {
        q: "And with a window function?",
        a: "`RANK() OVER (PARTITION BY dept ORDER BY salary DESC)` in a subquery, keeping rank 1.",
      },
    ],
    sources: [pg("functions-subquery", "Subquery expressions"), WINDOWS],
  },
  {
    chapter: 5,
    slug: "top-two-products",
    title: "Two best sellers per category",
    difficulty: "Medium",
    prompt:
      "For each category, return the **two** products with the most units sold, numbered 1 and 2. Break ties by name.",
    tables: [
      table(
        "sales",
        ["category", "product", "units"],
        [
          ["desk", "lamp", 40],
          ["desk", "mat", 75],
          ["desk", "lamp", 50],
          ["desk", "stand", 75],
          ["kitchen", "mug", 20],
          ["kitchen", "pan", 35],
          ["kitchen", "mug", 30],
          ["kitchen", "jar", 10],
        ],
      ),
    ],
    approach: [
      "A product has several sales rows, so total the units first.",
      "Number the totals within each category, adding the name as a tie-break.",
      "A window cannot be filtered in `WHERE`, so filter one level out.",
    ],
    solution: `WITH totals AS (
  SELECT category, product, SUM(units) AS units
  FROM sales
  GROUP BY category, product
), ranked AS (
  SELECT category, product, units,
         ROW_NUMBER() OVER (
           PARTITION BY category ORDER BY units DESC, product
         ) AS place
  FROM totals
)
SELECT category, place, product, units
FROM ranked
WHERE place <= 2
ORDER BY category, place;`,
    result: {
      columns: ["category", "place", "product", "units"],
      rows: [
        ["desk", 1, "lamp", 90],
        ["desk", 2, "mat", 75],
        ["kitchen", 1, "mug", 50],
        ["kitchen", 2, "pan", 35],
      ],
    },
    followUps: [
      {
        q: "Stand ties with mat at 75. What if both should appear?",
        a: "Use `DENSE_RANK()` without the name tie-break. A category can then return more than two rows.",
      },
      {
        q: "What would make this fast on a large table?",
        a: "An index on `(category, product, units)` can serve the grouping. If it is read often, keep a totals table updated on write.",
      },
    ],
    sources: [WINDOWS, pg("queries-with", "WITH queries")],
  },
  {
    chapter: 5,
    slug: "login-streaks",
    title: "Longest login streak",
    difficulty: "Hard",
    prompt:
      "Each row is a day on which a user logged in, at most one per user per day. Return each user's **longest run of consecutive days**.",
    tables: [
      table(
        "logins",
        ["user_name", "day"],
        [
          ["asha", 1],
          ["asha", 2],
          ["asha", 3],
          ["asha", 6],
          ["asha", 7],
          ["bilal", 2],
          ["bilal", 4],
          ["bilal", 5],
          ["bilal", 6],
          ["bilal", 7],
          ["chen", 9],
        ],
      ),
    ],
    approach: [
      "Number each user's days in order: 1, 2, 3 and so on.",
      "Within a run, the day and its number rise together, so `day - number` stays the same. It changes at every gap.",
      "Group by user and that difference to get the runs, then take the longest per user.",
    ],
    solution: `WITH numbered AS (
  SELECT user_name, day,
         day - ROW_NUMBER() OVER (PARTITION BY user_name ORDER BY day) AS run
  FROM logins
), runs AS (
  SELECT user_name, run, COUNT(*) AS length
  FROM numbered
  GROUP BY user_name, run
)
SELECT user_name, MAX(length) AS longest
FROM runs
GROUP BY user_name
ORDER BY longest DESC, user_name;`,
    result: {
      columns: ["user_name", "longest"],
      rows: [
        ["bilal", 4],
        ["asha", 3],
        ["chen", 1],
      ],
    },
    followUps: [
      {
        q: "The column is a date, not a day number. What changes?",
        a: "Subtract that many days from the date. PostgreSQL: `day - ROW_NUMBER() OVER (...)::int`. SQLite: `julianday(day) - ROW_NUMBER() OVER (...)`.",
      },
      {
        q: "What if a user can log in twice a day?",
        a: "Take `SELECT DISTINCT user_name, day` first, or the numbering drifts and breaks runs apart.",
      },
    ],
    sources: [WINDOWS, pg("tutorial-window", "Window functions tutorial")],
  },
  {
    chapter: 6,
    slug: "library-schema",
    title: "Design the tables for a library",
    difficulty: "Medium",
    prompt:
      "A library lends books to members. It may own **several copies** of one book, and needs to know who has which copy and the history of past loans.",
    requirements: [
      "A book has an ISBN and a title; each physical copy has its own barcode.",
      "A member has a unique email.",
      "A loan records the copy, the member, when it went out and when it came back.",
      "A copy cannot be on loan to two members at once.",
    ],
    diagram: `erDiagram
  BOOKS ||--o{ COPIES : "has"
  COPIES ||--o{ LOANS : "lent as"
  MEMBERS ||--o{ LOANS : "takes"
  BOOKS { text isbn PK
          text title }
  COPIES { int barcode PK
           text isbn FK }
  MEMBERS { int id PK
            text email UK }
  LOANS { int id PK
          int barcode FK
          int member_id FK
          text out_on
          text back_on }`,
    ddl: `CREATE TABLE books (
  isbn TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL
);
CREATE TABLE copies (
  barcode INTEGER PRIMARY KEY,
  isbn TEXT NOT NULL REFERENCES books
);
CREATE TABLE members (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE
);
CREATE TABLE loans (
  id INTEGER PRIMARY KEY,
  barcode INTEGER NOT NULL REFERENCES copies,
  member_id INTEGER NOT NULL REFERENCES members,
  out_on TEXT NOT NULL,
  back_on TEXT CHECK (back_on >= out_on)
);
-- At most one open loan for each copy.
CREATE UNIQUE INDEX one_open_loan ON loans (barcode) WHERE back_on IS NULL;`,
    accepts: `INSERT INTO books VALUES ('978-0', 'Dune');
INSERT INTO copies VALUES (1, '978-0'), (2, '978-0');
INSERT INTO members VALUES (1, 'a@x.com'), (2, 'b@x.com');
INSERT INTO loans VALUES (1, 1, 1, '2026-01-01', '2026-01-09');
INSERT INTO loans VALUES (2, 1, 2, '2026-01-10', NULL);
INSERT INTO loans VALUES (3, 2, 1, '2026-01-10', NULL);`,
    rejects: [
      "INSERT INTO loans VALUES (4, 1, 1, '2026-01-11', NULL)",
      "INSERT INTO loans VALUES (5, 9, 1, '2026-01-11', NULL)",
      "INSERT INTO members VALUES (3, 'a@x.com')",
      "INSERT INTO loans VALUES (6, 2, 2, '2026-02-02', '2026-02-01')",
    ],
    tradeoffs: [
      {
        choice: "Books and copies as two tables",
        why: "The title is stored once however many copies there are. Finding a book to lend needs a join.",
      },
      {
        choice: "No `available` flag on a copy",
        why: "Availability follows from the loans, so it cannot disagree with them. A flag would be faster to read and one more thing to keep in step.",
      },
      {
        choice: "A partial unique index",
        why: "The database itself stops a double loan, even between two desks at once. PostgreSQL and SQLite support it; MySQL needs a generated column instead.",
      },
    ],
    followUps: [
      {
        q: "Members can reserve a book that is out. What do you add?",
        a: "A `reservations` table on the **book**, not the copy, ordered by creation time, with a unique constraint on open reservations per member and book.",
      },
      {
        q: "How do you list overdue loans quickly?",
        a: "Store `due_on` on the loan and index it where `back_on IS NULL`.",
      },
    ],
    sources: [pg("ddl-constraints", "Constraints"), pg("indexes-partial", "Partial indexes")],
  },
  {
    chapter: 6,
    slug: "shop-orders-schema",
    title: "Normalise a shop's order sheet",
    difficulty: "Medium",
    prompt:
      "A shop keeps one sheet: `order_no, date, customer_email, customer_name, product_codes, product_names, prices, quantities`, with lists packed into cells. Turn it into tables.",
    requirements: [
      "An order belongs to one customer and has one or more lines.",
      "A product has a code, a name and a current price.",
      "Changing a product's price must not change past orders.",
      "A product appears at most once per order, with a quantity of at least 1.",
    ],
    diagram: `erDiagram
  CUSTOMERS ||--o{ ORDERS : "places"
  ORDERS ||--|{ ORDER_LINES : "contains"
  PRODUCTS ||--o{ ORDER_LINES : "appears on"
  CUSTOMERS { int id PK
              text email UK
              text name }
  ORDERS { int order_no PK
           int customer_id FK
           text placed_on }
  PRODUCTS { text code PK
             text name
             int price }
  ORDER_LINES { int order_no PK
                text code PK
                int quantity
                int unit_price }`,
    ddl: `CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);
CREATE TABLE products (
  code TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0)
);
CREATE TABLE orders (
  order_no INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers,
  placed_on TEXT NOT NULL
);
CREATE TABLE order_lines (
  order_no INTEGER NOT NULL REFERENCES orders,
  code TEXT NOT NULL REFERENCES products,
  quantity INTEGER NOT NULL CHECK (quantity >= 1),
  unit_price INTEGER NOT NULL,  -- what was paid, copied at order time
  PRIMARY KEY (order_no, code)
);`,
    accepts: `INSERT INTO customers VALUES (1, 'a@x.com', 'Asha');
INSERT INTO products VALUES ('P1', 'pen', 10);
INSERT INTO orders VALUES (100, 1, '2026-01-01');
INSERT INTO order_lines VALUES (100, 'P1', 2, 10);`,
    rejects: [
      "INSERT INTO order_lines VALUES (100, 'P1', 1, 10)",
      "INSERT INTO order_lines VALUES (100, 'P9', 1, 10)",
      "INSERT INTO orders VALUES (101, 7, '2026-01-02')",
      "INSERT INTO products VALUES ('P2', 'ink', -1)",
    ],
    tradeoffs: [
      {
        choice: "`unit_price` copied onto the line",
        why: "It records a different fact from the current price, so it is not redundant. History stays right when prices change.",
      },
      {
        choice: "Money as an integer of the smallest unit",
        why: "Exact, unlike floating point. Every reader must remember the unit; `NUMERIC` is the other good choice.",
      },
      {
        choice: "No stored order total",
        why: "It is derived from the lines. Store it only if reads demand it, and then update it in the same transaction.",
      },
    ],
    followUps: [
      {
        q: "A customer changes their name. Should old invoices change?",
        a: "Usually not. An issued invoice should keep the name and address as printed, so copy them onto the invoice when it is issued.",
      },
      {
        q: "How would you support discounts?",
        a: "A discount on the line for product offers, one on the order for codes. Keep the amount actually applied, not only a reference to the rule.",
      },
    ],
    sources: [pg("ddl-constraints", "Constraints"), pg("datatype-numeric", "Numeric types")],
  },
  {
    chapter: 7,
    slug: "chat-history-model",
    title: "Model a chat app's messages",
    difficulty: "Medium",
    prompt:
      "A chat app stores messages. Design the tables around its two busiest reads: **the latest messages of a chat**, and **the list of a user's chats** with an unread count for each.",
    requirements: [
      "Opening a chat shows its newest 30 messages.",
      "The chat list is read far more often than messages are sent.",
      "Each member has their own unread count per chat.",
    ],
    ddl: `CREATE TABLE messages (
  chat_id INTEGER NOT NULL,
  seq INTEGER NOT NULL,          -- position within the chat
  sender_id INTEGER NOT NULL,
  body TEXT NOT NULL,
  PRIMARY KEY (chat_id, seq)
) WITHOUT ROWID;

CREATE TABLE memberships (
  user_id INTEGER NOT NULL,
  chat_id INTEGER NOT NULL,
  unread INTEGER NOT NULL DEFAULT 0 CHECK (unread >= 0),  -- kept, not counted
  last_message_at TEXT NOT NULL,                          -- copied for sorting
  PRIMARY KEY (user_id, chat_id)
);
CREATE INDEX chat_list ON memberships (user_id, last_message_at);`,
    accepts: `INSERT INTO messages VALUES (1, 1, 7, 'hi'), (1, 2, 8, 'hello');
INSERT INTO memberships VALUES (7, 1, 1, '2026-01-02');`,
    rejects: [
      "INSERT INTO messages VALUES (1, 2, 7, 'again')",
      "UPDATE memberships SET unread = -1",
    ],
    plans: [
      {
        sql: "SELECT chat_id, unread FROM memberships WHERE user_id = 7 ORDER BY last_message_at DESC LIMIT 20",
        uses: "chat_list",
      },
    ],
    tradeoffs: [
      {
        choice: "`(chat_id, seq)` as the primary key",
        why: "A chat's messages sit together in order, so the newest 30 are one short range. Handing out `seq` needs care when two people send at once.",
      },
      {
        choice: "A stored `unread` count and `last_message_at`",
        why: "The chat list reads one row per chat instead of counting messages. Every send now updates a row per member, which is costly in very large groups.",
      },
    ],
    followUps: [
      {
        q: "A group has 100,000 members. What changes?",
        a: "Do not update every membership on send. Store each member's `last_read_seq` and compute unread as the chat's latest `seq` minus it.",
      },
      {
        q: "Where would you partition this data?",
        a: "Messages by `chat_id`, memberships by `user_id`. Each busy read then goes to one partition.",
      },
    ],
    sources: [
      pg("indexes-multicolumn", "Multicolumn indexes"),
      lite("withoutrowid", "WITHOUT ROWID"),
    ],
  },
  {
    chapter: 7,
    slug: "product-attributes",
    title: "A catalogue with varying attributes",
    difficulty: "Medium",
    prompt:
      "A shop sells books, shoes and laptops. Each category has **different attributes**, and new categories appear often. Design the storage.",
    requirements: [
      "Every product has a SKU, a category and a price.",
      "Attributes differ by category and should not need a schema change.",
      "Listing a category by price must be fast.",
    ],
    ddl: `CREATE TABLE products (
  sku TEXT PRIMARY KEY NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  attributes TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(attributes))
);
CREATE INDEX by_category_price ON products (category, price);`,
    accepts: `INSERT INTO products VALUES
  ('B1', 'book', 500, '{"pages": 300}'),
  ('S1', 'shoe', 4000, '{"size": 9, "colour": "red"}');`,
    rejects: [
      "INSERT INTO products VALUES ('X', 'book', 1, 'not json')",
      "INSERT INTO products VALUES ('B1', 'book', 1, '{}')",
      "INSERT INTO products VALUES ('Y', 'book', -5, '{}')",
    ],
    plans: [
      {
        sql: "SELECT sku FROM products WHERE category = 'shoe' ORDER BY price",
        uses: "by_category_price",
      },
    ],
    tradeoffs: [
      {
        choice: "Common fields as columns, the rest as JSON",
        why: "What you filter and sort on stays typed, constrained and indexed. The database cannot check that a shoe has a size.",
      },
      {
        choice: "Not one row per attribute",
        why: "The entity-attribute-value layout needs a join per attribute and loses types. JSON keeps a product in one row.",
      },
    ],
    followUps: [
      {
        q: "Shoppers now filter shoes by size. How do you keep it fast?",
        a: "Index the expression or a generated column, for example `json_extract(attributes, '$.size')` in SQLite, or a GIN or expression index on `jsonb` in PostgreSQL.",
      },
      {
        q: "Would a document database be better?",
        a: "It suits reading a whole product. You would still want transactions and constraints for orders and stock, so weigh running two stores.",
      },
    ],
    sources: [lite("json1", "JSON functions"), pg("datatype-json", "JSON types")],
  },
  {
    chapter: 8,
    slug: "index-for-inbox",
    title: "Index an inbox query",
    difficulty: "Medium",
    prompt:
      "A `notifications` table has millions of rows. The app shows one user's newest 20. Choose an index, and say which queries it does **not** help.",
    requirements: [
      "Fetch one user's notifications, newest first, 20 at a time.",
      "Do it without sorting the user's whole history.",
    ],
    ddl: `CREATE TABLE notifications (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  body TEXT NOT NULL
);
CREATE INDEX by_user_time ON notifications (user_id, created_at);`,
    accepts: "",
    rejects: [],
    plans: [
      {
        sql: "SELECT * FROM notifications WHERE user_id = 7 ORDER BY created_at DESC LIMIT 20",
        uses: "by_user_time",
      },
      {
        sql: "SELECT * FROM notifications WHERE user_id = 7 AND created_at > '2026-01-01'",
        uses: "by_user_time",
      },
      { sql: "SELECT * FROM notifications WHERE created_at > '2026-01-01'", uses: null },
    ],
    tradeoffs: [
      {
        choice: "`(user_id, created_at)` rather than the reverse",
        why: "Equality first: one user's rows are together and already in time order. A date-only report gets nothing from it.",
      },
      {
        choice: "`body` left out of the index",
        why: "Twenty row lookups are cheap. Including the text would make the index nearly as large as the table.",
      },
    ],
    followUps: [
      {
        q: "Most queries want unread notifications only. Improve it.",
        a: "A partial index on `(user_id, created_at)` `WHERE read_at IS NULL` stays small because read rows leave it.",
      },
      {
        q: "Why page by `created_at < ?` instead of `OFFSET`?",
        a: "The index can jump straight to that point, so page 500 costs the same as page 1. Add `id` to break ties.",
      },
    ],
    sources: [
      pg("indexes-multicolumn", "Multicolumn indexes"),
      lite("queryplanner", "Query planning"),
    ],
  },
  {
    chapter: 8,
    slug: "login-by-email",
    title: "Why is login slow?",
    difficulty: "Easy",
    prompt:
      "There is an index on `users(email)`, yet `WHERE lower(email) = ?` reads the whole table. Explain it and fix it.",
    requirements: [
      "Logging in must not depend on the capitals the user typed.",
      "It must use an index.",
    ],
    ddl: `CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL
);
CREATE INDEX by_email ON users (email);
-- The fix: index what the query compares.
CREATE UNIQUE INDEX by_lower_email ON users (lower(email));`,
    accepts: "INSERT INTO users VALUES (1, 'Asha@x.com', 'h');",
    rejects: ["INSERT INTO users VALUES (2, 'asha@X.com', 'h')"],
    plans: [
      { sql: "SELECT * FROM users WHERE email = 'a@x.com'", uses: "by_email" },
      { sql: "SELECT * FROM users WHERE lower(email) = 'a@x.com'", uses: "by_lower_email" },
      { sql: "SELECT * FROM users WHERE email LIKE '%@x.com'", uses: null },
    ],
    tradeoffs: [
      {
        choice: "An index on the expression",
        why: "It also stops two accounts differing only in capitals. One more index to maintain on every write.",
      },
      {
        choice: "Or store the address already lower-cased",
        why: "Simpler queries and one index, but every writer must remember, and the original capitals are lost.",
      },
    ],
    followUps: [
      {
        q: "You need to find everyone at one domain. How?",
        a: "Store the domain in its own column, or index `reverse(email)` where the database offers it and match a prefix.",
      },
      {
        q: "Should the old `by_email` index stay?",
        a: "Only if some query compares the raw value. Otherwise drop it.",
      },
    ],
    sources: [
      pg("indexes-expressional", "Indexes on expressions"),
      lite("expridx", "Indexes on expressions"),
    ],
  },
  {
    chapter: 9,
    slug: "sargable-report",
    title: "Speed up a yearly report",
    difficulty: "Medium",
    prompt:
      "`WHERE strftime('%Y', placed_on) = '2026'` is slow although `placed_on` is indexed. Rewrite it.",
    requirements: ["Return the orders placed in 2026.", "Use the index on the date."],
    ddl: `CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  placed_on TEXT NOT NULL,
  total INTEGER NOT NULL
);
CREATE INDEX by_date ON orders (placed_on);`,
    accepts: "",
    rejects: [],
    plans: [
      { sql: "SELECT * FROM orders WHERE strftime('%Y', placed_on) = '2026'", uses: null },
      {
        sql: "SELECT * FROM orders WHERE placed_on >= '2026-01-01' AND placed_on < '2027-01-01'",
        uses: "by_date",
      },
    ],
    tradeoffs: [
      {
        choice: "A half-open range",
        why: "It includes every moment of 31 December, which `BETWEEN '2026-01-01' AND '2026-12-31'` misses once there is a time of day.",
      },
      {
        choice: "Rewrite the query rather than add an expression index",
        why: "The existing index then serves it, and also any other date range.",
      },
    ],
    followUps: [
      {
        q: "The report still takes too long: most orders are from 2026. Why?",
        a: "Reading most of a table through an index is slower than scanning it. Consider a covering index, or a summary table by month.",
      },
      {
        q: "What does sargable mean?",
        a: "A condition an index can search on: the column by itself on one side of the comparison.",
      },
    ],
    sources: [lite("queryplanner", "Query planning"), pg("using-explain", "Using EXPLAIN")],
  },
  {
    chapter: 9,
    slug: "slow-customer-orders",
    title: "A join that scans too much",
    difficulty: "Medium",
    prompt:
      "Showing one customer's orders joins `customers` to `orders` and takes seconds. `customers.email` is unique. What is missing?",
    requirements: ["Find a customer by email.", "Fetch only that customer's orders."],
    ddl: `CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers,
  total INTEGER NOT NULL
);
-- The missing piece: the foreign key is not indexed by itself.
CREATE INDEX orders_by_customer ON orders (customer_id);`,
    accepts: "",
    rejects: [],
    plans: [
      {
        sql: "SELECT o.id, o.total FROM customers c JOIN orders o ON o.customer_id = c.id WHERE c.email = 'a@x.com'",
        uses: "orders_by_customer",
      },
      { sql: "SELECT * FROM orders WHERE total > 100", uses: null },
    ],
    tradeoffs: [
      {
        choice: "Index the foreign key",
        why: "The join becomes a nested loop that looks up only one customer's rows. Each new order now writes one more index entry.",
      },
      {
        choice: "`(customer_id, id DESC)` if the newest are wanted",
        why: "It serves the lookup and the ordering together, at the cost of a slightly larger index.",
      },
    ],
    followUps: [
      {
        q: "Which join algorithm does the fixed query use?",
        a: "A nested loop: one customer found by the unique index, then an index lookup into orders.",
      },
      {
        q: "When would a hash join be better?",
        a: "When joining most customers to most orders, as in a report. Then reading each table once wins.",
      },
    ],
    sources: [
      pg("ddl-constraints", "Constraints and foreign keys"),
      lite("eqp", "EXPLAIN QUERY PLAN"),
    ],
  },
];
