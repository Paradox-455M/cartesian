import type { Lesson } from "../content/lessonTypes";

const pg = (page: string, title: string) => ({
  title: `PostgreSQL docs: ${title}`,
  url: `https://www.postgresql.org/docs/current/${page}.html`,
});
const lite = (page: string, title: string) => ({
  title: `SQLite docs: ${title}`,
  url: `https://www.sqlite.org/${page}.html`,
});

export const dbLessons: Lesson[] = [
  {
    n: 1,
    intro:
      "A relational database stores **rows** in **tables**, and you describe the rows you want rather than how to fetch them. To predict what a query returns, you need the order it is evaluated in and the odd behaviour of **NULL**.",
    sections: [
      {
        heading: "Written order is not running order",
        body: [
          "You write `SELECT` first, but logically it runs near the end. The result is as if the database had done these in order, whatever it really does to go faster.",
        ],
        bullets: [
          "`FROM` and joins: build the set of rows.",
          "`WHERE`: keep the rows whose condition is TRUE.",
          "`GROUP BY`, then `HAVING`: form groups and filter them.",
          "`SELECT`: compute the output columns.",
          "`ORDER BY`, then `LIMIT`: sort and cut.",
        ],
      },
      {
        heading: "So an alias is not visible in WHERE",
        body: [
          "`SELECT price * qty AS total ... WHERE total > 100` fails in PostgreSQL and MySQL, because `total` does not exist yet when `WHERE` runs. Repeat the expression, or wrap the query in another one. SQLite happens to accept it, which is why code that works there can fail elsewhere.",
        ],
      },
      {
        heading: "NULL means unknown",
        body: [
          "`NULL = NULL` is not true: comparing two unknown things gives **UNKNOWN**. Conditions have three results, and `WHERE` keeps only TRUE. Test for it with `IS NULL` and `IS NOT NULL`.",
          "`NOT IN` is the sharpest trap. If the list contains a NULL, `x NOT IN (...)` can never be TRUE, so the query returns nothing.",
        ],
      },
      {
        heading: "No order unless you ask",
        body: [
          "A table is a set of rows. Without `ORDER BY` the database may return them in any order, and the order can change after an update or an index. If two rows can tie, add a second sort column.",
        ],
      },
    ],
    costs: [
      { op: "`WHERE`", cost: "filters rows" },
      { op: "`ORDER BY`", cost: "sorts the output" },
      { op: "`LIMIT n`", cost: "keeps the first n", note: "standard SQL: FETCH FIRST" },
      { op: "`DISTINCT`", cost: "removes duplicates" },
      { op: "`IS NULL`", cost: "tests for unknown" },
      { op: "`COALESCE(a, b)`", cost: "first non-NULL" },
    ],
    pitfalls: [
      "`= NULL` instead of `IS NULL`: it is never true.",
      "`<> 'x'` silently dropping the rows where the column is NULL.",
      "`LIMIT` without `ORDER BY`, which returns an arbitrary few.",
      "`AND` binds tighter than `OR`: use brackets when mixing them.",
    ],
    interview: [
      {
        q: "What is the difference between a primary key and a unique constraint?",
        a: "Both forbid duplicates. A table has one primary key, its columns cannot be NULL, and it is what foreign keys point at by default. A table can have several unique constraints, and in PostgreSQL, MySQL and SQLite their columns may hold several NULLs.",
      },
      {
        q: "Why is `SELECT *` discouraged in application code?",
        a: "It fetches columns nobody uses, stops the database answering from an index alone, and changes shape when a column is added, which can break code that reads by position.",
      },
      {
        q: "`DELETE`, `TRUNCATE` and `DROP`: what differs?",
        a: "`DELETE` removes chosen rows and fires row triggers. `TRUNCATE` empties the table quickly without visiting rows. `DROP` removes the table itself. Whether `TRUNCATE` can be rolled back depends on the database: it can in PostgreSQL, not in MySQL.",
      },
      {
        q: "How does pagination with `OFFSET` behave on page 10,000?",
        a: "Badly: the database still produces and discards every skipped row. Keyset pagination remembers the last value seen (`WHERE (created, id) < (?, ?) ORDER BY created DESC, id DESC LIMIT 20`) and costs the same on every page.",
      },
    ],
    tryIt:
      "In the second session, make every city unknown (`??????`) and predict the result before you step.",
    sources: [
      pg("queries-table-expressions", "Table expressions"),
      pg("functions-comparison", "Comparison functions"),
      pg("queries-order", "Sorting rows"),
      lite("lang_select", "SELECT"),
    ],
  },
  {
    n: 2,
    intro:
      "Data is split across tables so each fact is stored once. A **join** puts it back together. Picture every pair of rows, then keep the pairs that satisfy `ON`: real databases are cleverer, but the answer is the same.",
    sections: [
      {
        heading: "The kinds of join",
        body: ["They differ only in what happens to a row that matched nothing."],
        bullets: [
          "**Inner**: it disappears.",
          "**Left**: every left row survives, with NULLs for the right side. **Right** is the mirror image.",
          "**Full**: both sides survive.",
          "**Cross**: no condition, every pair.",
        ],
      },
      {
        heading: "ON and WHERE differ in an outer join",
        body: [
          "`ON` decides which pairs match. `WHERE` runs afterwards on the joined rows. In a left join, a condition on the right table placed in `WHERE` removes the NULL rows, turning it back into an inner join. Put it in `ON` to filter what may match while keeping every left row.",
        ],
      },
      {
        heading: "Joins can multiply rows",
        body: [
          "A customer with 3 orders and 2 addresses, joined to both, appears 6 times, and a `SUM` of order amounts doubles. Aggregate each side before joining, or check for existence with `EXISTS` instead of joining.",
        ],
      },
      {
        heading: "Self joins",
        body: [
          "A table can join to itself under two aliases: an employee row to the row of their manager, or each flight to a connecting one.",
        ],
      },
    ],
    costs: [
      { op: "`JOIN ... ON`", cost: "matching pairs" },
      { op: "`LEFT JOIN`", cost: "all left rows" },
      { op: "`CROSS JOIN`", cost: "every pair" },
      { op: "`LEFT JOIN ... IS NULL`", cost: "rows with no match" },
      { op: "`EXISTS`", cost: "is there any match" },
    ],
    pitfalls: [
      "Filtering the right table of a left join in `WHERE`.",
      "Forgetting the `ON` condition and getting every pair.",
      "Summing after a join that duplicated the rows.",
      "Expecting NULL keys to match each other.",
    ],
    interview: [
      {
        q: "What is the difference between `JOIN` and `UNION`?",
        a: "A join puts columns side by side from rows that match. A union stacks the rows of two results that have the same columns; `UNION` removes duplicates and `UNION ALL` keeps them, which is cheaper.",
      },
      {
        q: '`EXISTS`, `IN` or a join: which for "customers who have ordered"?',
        a: "`EXISTS` or `IN` say it directly and return each customer once. A join returns one row per order, so it needs `DISTINCT`. Modern planners often run all three the same way; choose the clearest one.",
      },
      {
        q: "Why can `NOT IN` return nothing when `NOT EXISTS` returns rows?",
        a: "If the subquery yields a NULL, `x NOT IN (...)` is UNKNOWN for every `x`. `NOT EXISTS` only asks whether a matching row is there, so NULLs do not poison it.",
      },
      {
        q: "Should a foreign key column be indexed?",
        a: "Usually. PostgreSQL does not create that index for you, and without it both joins from the parent and deletes of a parent row scan the child table. MySQL's InnoDB does require one and creates it if missing.",
      },
    ],
    tryIt: "In the first session, give one customer two orders and watch their name appear twice.",
    sources: [
      pg("tutorial-join", "Joins between tables"),
      pg("queries-table-expressions", "Joined tables"),
      pg("ddl-constraints", "Constraints and foreign keys"),
      lite("lang_select", "SELECT"),
    ],
  },
  {
    n: 3,
    intro:
      "`GROUP BY` collapses the rows that share a value into one, and **aggregate functions** summarise each group. Most mistakes come from filtering in the wrong place or counting the wrong thing.",
    sections: [
      {
        heading: "One row per group",
        body: [
          "Every column in `SELECT` must either be grouped by or sit inside an aggregate, because a group of many rows has no single value otherwise. PostgreSQL and MySQL (in its default `ONLY_FULL_GROUP_BY` mode) reject the query; SQLite picks a value from some row.",
        ],
      },
      {
        heading: "WHERE before, HAVING after",
        body: [
          "`WHERE` filters rows before grouping and cannot see aggregates. `HAVING` filters whole groups and can. Filter in `WHERE` whenever possible: fewer rows are grouped.",
        ],
      },
      {
        heading: "What each aggregate counts",
        body: ["All of them except `COUNT(*)` ignore NULL."],
        bullets: [
          "`COUNT(*)` counts rows; `COUNT(col)` counts rows where `col` is not NULL.",
          "`COUNT(DISTINCT col)` counts different values.",
          "`SUM` and `AVG` of no values are NULL, not 0.",
        ],
      },
      {
        heading: "Conditional aggregation",
        body: [
          "`SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END)` counts one kind of row without filtering the others away, so several measures come out of one pass. PostgreSQL and SQLite also accept `COUNT(*) FILTER (WHERE ...)`.",
        ],
      },
    ],
    costs: [
      { op: "`GROUP BY`", cost: "one row per group" },
      { op: "`HAVING`", cost: "filters groups" },
      { op: "`COUNT(*)`", cost: "rows" },
      { op: "`COUNT(x)`", cost: "non-NULL values" },
      { op: "`CASE WHEN`", cost: "conditional value" },
    ],
    pitfalls: [
      "An aggregate in `WHERE`.",
      "`AVG` quietly leaving NULLs out of the divisor.",
      "Integer division: in PostgreSQL and SQLite `7 / 2` is `3`. Multiply by `1.0` first.",
      "`COUNT(*)` after a left join, which counts 1 for a row with no match.",
    ],
    interview: [
      {
        q: "`COUNT(*)`, `COUNT(1)` and `COUNT(col)`: what differs?",
        a: "`COUNT(*)` and `COUNT(1)` both count rows. `COUNT(col)` skips NULLs. After a left join, count a column of the right table to get 0 for unmatched rows.",
      },
      {
        q: "How do you find duplicate values in a column?",
        a: "`GROUP BY` that column and keep `HAVING COUNT(*) > 1`. Normalise first if `Asha@x.com` and `asha@x.com` should be the same.",
      },
      {
        q: "How do you get the top row of each group?",
        a: "`ROW_NUMBER() OVER (PARTITION BY group ORDER BY value DESC)` and keep number 1. A plain `GROUP BY` with `MAX` gives the value but not the rest of its row.",
      },
      {
        q: "Can `HAVING` be used without `GROUP BY`?",
        a: "Yes: the whole table is one group, so the query returns one row or none, for example `SELECT COUNT(*) FROM orders HAVING COUNT(*) > 100`.",
      },
    ],
    tryIt:
      "In the second session, give team C only unknown scores and see which columns become 0 and which become NULL.",
    sources: [
      pg("functions-aggregate", "Aggregate functions"),
      pg("queries-table-expressions", "GROUP BY and HAVING"),
      lite("lang_aggfunc", "Aggregate functions"),
      lite("quirks", "Quirks and caveats"),
    ],
  },
  {
    n: 4,
    intro:
      "A query can use the result of another. A **subquery** sits in brackets inside it, and a **common table expression** gives that inner result a name. The questions to ask are how many rows it returns, and whether it depends on the outer row.",
    sections: [
      {
        heading: "Three shapes",
        body: ["Where a subquery may go depends on what it returns."],
        bullets: [
          "**Scalar**: one row, one column. Use it anywhere a value fits. No rows gives NULL.",
          "**List**: one column. Use it with `IN` or `EXISTS`.",
          "**Table**: used in `FROM`, with an alias, like any other table.",
        ],
      },
      {
        heading: "Correlated subqueries",
        body: [
          "A subquery that mentions a column of the outer row is evaluated, logically, once per outer row: `WHERE salary = (SELECT MAX(salary) FROM employees AS x WHERE x.dept = e.dept)`. Planners often rewrite it as a join, but on a large table it is worth checking the plan.",
        ],
      },
      {
        heading: "Common table expressions",
        body: [
          "`WITH name AS (...)` puts the steps of a query in reading order, and lets the same step be used twice. It is not automatically faster. Since version 12, PostgreSQL may merge a CTE into the outer query when it is used once and has no side effects; `MATERIALIZED` asks it not to.",
        ],
      },
      {
        heading: "Recursive queries",
        body: [
          "`WITH RECURSIVE` starts from some rows and keeps joining to find more, until a pass adds nothing: every report under a manager, or every folder under a folder. Guard against cycles, or it may never stop.",
        ],
      },
    ],
    costs: [
      { op: "`IN (SELECT ...)`", cost: "is it in the list" },
      { op: "`EXISTS (SELECT ...)`", cost: "is there any row" },
      { op: "scalar subquery", cost: "one value" },
      { op: "`WITH a AS (...)`", cost: "named step" },
      { op: "`WITH RECURSIVE`", cost: "walk a hierarchy" },
    ],
    pitfalls: [
      "A scalar subquery that returns two rows: PostgreSQL raises an error, SQLite silently takes the first.",
      "`NOT IN` over a column that can be NULL.",
      "Assuming a CTE is computed once and stored.",
      "A recursive query over data with a loop in it.",
    ],
    interview: [
      {
        q: "What is the difference between a correlated and an uncorrelated subquery?",
        a: "An uncorrelated one could run by itself and needs evaluating once. A correlated one refers to the current outer row, so its result can differ for every row.",
      },
      {
        q: "CTE, subquery or temporary table?",
        a: "A CTE or subquery for one statement, chosen for readability. A temporary table when several statements reuse an expensive result, or when you want to index it.",
      },
      {
        q: "How do you find the second highest salary?",
        a: "`SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees)`. It returns NULL when there is no second value. For the Nth, use `DENSE_RANK()`.",
      },
      {
        q: "Is `EXISTS (SELECT *` slower than `EXISTS (SELECT 1`?",
        a: "No. `EXISTS` only asks whether a row comes back, so the columns listed are not fetched in PostgreSQL or MySQL.",
      },
    ],
    tryIt: "In the first session, give everyone the same salary. Who is above the average?",
    sources: [
      pg("functions-subquery", "Subquery expressions"),
      pg("queries-with", "WITH queries"),
      lite("lang_with", "The WITH clause"),
      lite("lang_expr", "Expressions and subqueries"),
    ],
  },
  {
    n: 5,
    intro:
      "`GROUP BY` collapses rows. A **window function** looks across related rows and leaves each one where it is, which is what you need for rankings, running totals and comparing a row with the one before.",
    sections: [
      {
        heading: "The parts of OVER",
        body: ["Everything about which rows are visible is written inside `OVER (...)`."],
        bullets: [
          "`PARTITION BY` splits the rows into independent groups.",
          "`ORDER BY` orders them within the partition.",
          "A **frame** (`ROWS BETWEEN ...`) limits which of them this row sees.",
        ],
      },
      {
        heading: "The default frame surprises people",
        body: [
          "With `ORDER BY` and no frame clause, an aggregate sees everything from the start of the partition up to the current row **and its ties**. Two rows with the same date get the same running total. Write `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` to go row by row.",
        ],
      },
      {
        heading: "Ranking",
        body: ["For salaries 150, 120, 120, 90:"],
        bullets: [
          "`ROW_NUMBER` gives 1, 2, 3, 4: ties are broken arbitrarily unless you add a column.",
          "`RANK` gives 1, 2, 2, 4: ties share and leave a gap.",
          "`DENSE_RANK` gives 1, 2, 2, 3: no gap.",
        ],
      },
      {
        heading: "Filtering on a window",
        body: [
          "Windows are computed after `WHERE`, `GROUP BY` and `HAVING`, so none of those can test them. Compute the value in a subquery or CTE and filter outside.",
        ],
      },
    ],
    costs: [
      { op: "`PARTITION BY`", cost: "restart per group" },
      { op: "`ROW_NUMBER()`", cost: "1, 2, 3" },
      { op: "`RANK()`", cost: "gaps after ties" },
      { op: "`LAG` / `LEAD`", cost: "previous / next row" },
      { op: "`SUM() OVER`", cost: "running total" },
      { op: "`ROWS BETWEEN`", cost: "moving window" },
    ],
    pitfalls: [
      "Putting a window function in `WHERE`.",
      "Relying on the default frame when the ordering column has duplicates.",
      "`ROW_NUMBER` with ties and no tie-break, giving different answers on different runs.",
      "`LAST_VALUE` with the default frame, which returns the current row's peer, not the last.",
    ],
    interview: [
      {
        q: "How is a window function different from `GROUP BY`?",
        a: "Grouping returns one row per group. A window returns every input row with an extra value computed over its partition, so detail and summary sit side by side.",
      },
      {
        q: "How do you take the top 3 per category?",
        a: "Number the rows with `ROW_NUMBER()` or `DENSE_RANK()` partitioned by category, then filter `<= 3` in an outer query. Choose by what should happen on a tie.",
      },
      {
        q: "How do you compare each month with the one before?",
        a: "`LAG(total) OVER (ORDER BY month)`. The first month gets NULL. Note that `LAG` means the previous **row**, so a missing month is silently skipped.",
      },
      {
        q: "What does `AVG(x) OVER ()` return?",
        a: "The average over the whole result, repeated on every row. It is the neat way to show each row beside the overall figure.",
      },
    ],
    tryIt:
      "In the first session, make three salaries in one department equal and watch RANK and DENSE_RANK part ways.",
    sources: [
      pg("tutorial-window", "Window functions tutorial"),
      pg("functions-window", "Window functions"),
      lite("windowfunctions", "Window functions"),
    ],
  },
  {
    n: 6,
    intro:
      "A **key** identifies a row. **Normalisation** arranges columns so each fact is written in one place. The reason is practical: a fact stored twice will one day be updated once.",
    sections: [
      {
        heading: "Kinds of key",
        body: ["Choose what identifies a row before anything else."],
        bullets: [
          "**Primary key**: unique and never NULL.",
          "**Natural** key: a real-world value such as an ISBN. **Surrogate**: a number made up by the system.",
          "**Composite**: several columns together, such as `(order_id, product_id)`.",
          "**Foreign key**: a value that must exist in another table.",
        ],
      },
      {
        heading: "The three normal forms",
        body: ["In plain words, every non-key column should describe the key."],
        bullets: [
          "**1NF**: one value per cell. No comma-separated lists.",
          "**2NF**: with a composite key, no column depends on just part of it.",
          "**3NF**: no column depends on another non-key column, like a city that follows from a postcode.",
        ],
      },
      {
        heading: "What goes wrong without it",
        body: [
          "**Update**: one copy changes and the others do not. **Insert**: a new product cannot be recorded until someone orders it. **Delete**: removing the last order also forgets the customer.",
        ],
      },
      {
        heading: "Let the database hold the rules",
        body: [
          "`NOT NULL`, `UNIQUE`, `CHECK` and foreign keys are enforced for every program that writes, including the script someone runs by hand. SQLite checks foreign keys only after `PRAGMA foreign_keys = ON`.",
        ],
      },
    ],
    costs: [
      { op: "`PRIMARY KEY`", cost: "identifies the row" },
      { op: "`REFERENCES`", cost: "must exist there" },
      { op: "`UNIQUE`", cost: "no duplicates" },
      { op: "`CHECK`", cost: "rule on values" },
      { op: "junction table", cost: "many to many" },
    ],
    pitfalls: [
      "A list of ids packed into one text column.",
      "A price looked up live, when the order should keep the price paid.",
      "No unique constraint on the natural key behind a surrogate id, so duplicates creep in.",
      "`ON DELETE CASCADE` where history must survive.",
    ],
    interview: [
      {
        q: "Natural or surrogate primary key?",
        a: "Surrogate keys never need to change and keep foreign keys small. Still put a unique constraint on the natural identifier, or the same thing gets entered twice.",
      },
      {
        q: "What is BCNF?",
        a: "A stricter 3NF: whenever one set of columns determines another, the first must be a candidate key. The difference shows only with overlapping candidate keys.",
      },
      {
        q: "Is copying the price onto an order line a normalisation error?",
        a: "No. The price paid is a different fact from the current price: it belongs to the order line and must not change when the catalogue does.",
      },
      {
        q: "How do you model a many-to-many relationship?",
        a: "A junction table holding the two foreign keys, with their pair as the primary key. Facts about the pairing, such as a role or a date, live there too.",
      },
    ],
    tryIt: "In the first session, give one customer two different cities and see what survives.",
    sources: [
      pg("ddl-constraints", "Constraints"),
      lite("foreignkeys", "Foreign key support"),
      {
        title: "Wikipedia: Database normalization",
        url: "https://en.wikipedia.org/wiki/Database_normalization",
      },
    ],
  },
];

export const dbLessonFor = (n: number) => dbLessons.find((l) => l.n === n);
