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
        a: "Badly: the database still produces and discards every skipped row. Keyset pagination remembers the last value seen (`WHERE (created, id) < (?, ?) ORDER BY created DESC, id DESC LIMIT 20`) and, with an index on `(created, id)`, costs about the same on every page. MySQL may not use that index well for the row comparison; spelling it out with `OR` is safer there.",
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
          "**Full**: both sides survive. MySQL has no `FULL JOIN`.",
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
    tryIt:
      "In the first session, give every order to one customer and watch the name repeat on each row.",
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
          "A column in `SELECT` should be grouped by or sit inside an aggregate, because a group of many rows has no single value otherwise. PostgreSQL and MySQL (in its default `ONLY_FULL_GROUP_BY` mode) reject a query that breaks this rule; SQLite picks a value from some row. (PostgreSQL and MySQL also allow columns determined by a grouped primary key.)",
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
      "In the second session, give team B only unknown scores, like team C, and see which columns become 0 and which become NULL.",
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
        a: "A stricter 3NF: for every non-trivial dependency X → Y, X must be a superkey. The difference shows only with overlapping candidate keys.",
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
    tryIt:
      "In the first session, give each customer a single city (try `PDPPMD`) and compare what survives.",
    sources: [
      pg("ddl-constraints", "Constraints"),
      lite("foreignkeys", "Foreign key support"),
      {
        title: "Wikipedia: Database normalization",
        url: "https://en.wikipedia.org/wiki/Database_normalization",
      },
    ],
  },
  {
    n: 7,
    intro:
      "Normalised tables store each fact once. Sometimes reading them that way is too slow, so you keep a second copy on purpose. **Modelling for access patterns** means listing the queries first, then shaping the data around them.",
    sections: [
      {
        heading: "Start from the queries",
        body: [
          "Write down each read and write with how often it happens and how fresh it must be. A screen loaded a million times a day deserves a different shape from a monthly report.",
        ],
      },
      {
        heading: "Ways to denormalise",
        body: ["Each makes reads cheaper by giving writes more to do."],
        bullets: [
          "**Copy a column**: the author's name on each post.",
          "**Keep a total**: a like count beside the post.",
          "**Precompute a view**: a materialised view or a summary table, refreshed on a schedule or on write.",
        ],
      },
      {
        heading: "Every copy needs an owner",
        body: [
          "Decide which one is the truth and how the others follow: in the same transaction, by a trigger, or by a background job that reads a change log. Have a way to rebuild a copy, because one day it will be wrong.",
        ],
      },
      {
        heading: "SQL or NoSQL",
        body: ["The names cover very different systems, so compare what you need."],
        bullets: [
          "**Relational**: joins, constraints, transactions across rows. The sensible default.",
          "**Document**: a whole aggregate read and written together, with fields that vary.",
          "**Key-value**: lookups by one key, at very large scale.",
          "**Wide-column**: heavy writes, queries planned around a partition key.",
        ],
      },
    ],
    costs: [
      { op: "join at read time", cost: "cheap writes" },
      { op: "copied column", cost: "cheap reads" },
      { op: "stored counter", cost: "update on change" },
      { op: "partition key", cost: "where a row lives" },
      { op: "sort key", cost: "order within it" },
    ],
    pitfalls: [
      "Denormalising before measuring a slow query.",
      "A counter changed by the request rather than by what actually changed.",
      "A partition key with one very busy value, such as a celebrity's id.",
      "Choosing a document store, then writing joins in application code.",
    ],
    interview: [
      {
        q: "When do you embed data in a document, and when do you reference it?",
        a: "Embed what is read together, belongs to the parent and stays small. Reference what is shared, grows without limit or changes on its own.",
      },
      {
        q: "What is a materialised view?",
        a: "The stored result of a query. Reading it is fast, but it is as old as its last refresh. PostgreSQL refreshes one when you run `REFRESH MATERIALIZED VIEW`.",
      },
      {
        q: "Does NoSQL mean no schema?",
        a: "The store may not enforce one, but the code still expects one. The schema moves into every program that reads the data, including old records.",
      },
      {
        q: "How would you handle a counter with thousands of writes a second?",
        a: "Split it into several rows or keys and add them up on read, or buffer increments and write them in batches, accepting a slightly stale total.",
      },
    ],
    tryIt:
      "In the second session, switch the partition key and count how many partitions one read touches.",
    sources: [
      pg("rules-materializedviews", "Materialized views"),
      {
        title: "MongoDB manual: Data modeling",
        url: "https://www.mongodb.com/docs/manual/data-modeling/",
      },
      {
        title: "Amazon DynamoDB: Best practices for partition keys",
        url: "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html",
      },
    ],
  },
  {
    n: 8,
    intro:
      "Without an index, finding a row means reading them all. An **index** is a separate structure, sorted by some columns, that leads straight to the matching rows. Most relational databases use a **B-tree**.",
    sections: [
      {
        heading: "Why a tree of wide nodes",
        body: [
          "A disk or memory page is read whole, so a node holds hundreds of keys. The tree is very shallow: a few page reads reach any of millions of rows. The leaves are kept in order, which is why a B-tree also serves ranges and `ORDER BY`.",
        ],
      },
      {
        heading: "Column order in a composite index",
        body: [
          "An index on `(user_id, created_at)` is sorted by user, then by time within a user. It serves `user_id = ?`, and `user_id = ?` with a time range. It is little use for a time range alone. Put columns compared with `=` before the one compared with a range.",
        ],
      },
      {
        heading: "What stops an index being used",
        body: ["The index is sorted by the stored value, so these hide it."],
        bullets: [
          "A function or arithmetic on the column: `lower(email) = ?`.",
          "A pattern that starts with a wildcard: `LIKE '%son'`.",
          "Comparing with a different type, which may convert every row.",
          "A condition that matches most rows: reading the table is cheaper.",
        ],
      },
      {
        heading: "The price",
        body: [
          "Every insert, delete and update of an indexed column changes the index too, and it takes space. An index that holds all the columns a query needs, a **covering index**, can answer without visiting the table.",
        ],
      },
    ],
    costs: [
      { op: "full scan", cost: "O(n)" },
      { op: "B-tree lookup", cost: "O(log n)" },
      { op: "range of k rows", cost: "O(log n + k)" },
      { op: "insert with index", cost: "O(log n)" },
      { op: "hash index", cost: "equality only" },
    ],
    pitfalls: [
      "An index on every column, slowing every write.",
      "`(a, b)` and `(a)` both kept, when the first already covers the second.",
      "Indexing a column with two values and expecting a speed-up.",
      "Never checking the plan to see whether the index is used.",
    ],
    interview: [
      {
        q: "What is the difference between a clustered and a secondary index?",
        a: "A clustered index is the table itself, stored in key order, as in MySQL's InnoDB primary key. A secondary index is separate and points back to the row. PostgreSQL keeps tables as heaps, so all its indexes are secondary.",
      },
      {
        q: "Why is a random UUID a costly primary key in InnoDB?",
        a: "Rows are stored in key order, so each insert lands in an arbitrary page, splitting pages and touching more of the cache. Ordered ids append at the end.",
      },
      {
        q: "B-tree or hash index?",
        a: "A hash index answers only equality. A B-tree also answers ranges, prefixes and sorting, which is why it is the default.",
      },
      {
        q: "How do you decide what to index?",
        a: "From the slow queries: index what they filter, join and sort on, check the plan before and after, and remove indexes nothing uses.",
      },
    ],
    tryIt:
      "In the second session, insert keys in increasing order and watch where the splits happen.",
    sources: [
      pg("indexes-intro", "Indexes"),
      pg("indexes-multicolumn", "Multicolumn indexes"),
      lite("queryplanner", "Query planning"),
      { title: "Wikipedia: B-tree", url: "https://en.wikipedia.org/wiki/B-tree" },
    ],
  },
  {
    n: 9,
    intro:
      "You say what you want; the **planner** decides how to get it. Reading its plan tells you why a query is slow: how each table is read, how they are joined, and how many rows it expected.",
    sections: [
      {
        heading: "Reading a plan",
        body: [
          "`EXPLAIN` shows the plan. In PostgreSQL, `EXPLAIN ANALYZE` also **runs** the query and reports real row counts and times, so be careful with writes. SQLite uses `EXPLAIN QUERY PLAN`. Start at the innermost step and compare the estimated rows with the actual ones.",
        ],
      },
      {
        heading: "Ways to read one table",
        body: ["The choice depends mostly on how many rows match."],
        bullets: [
          "**Sequential scan**: every row. Best when most match.",
          "**Index scan**: walk the index, fetch each row.",
          "**Index-only scan**: the index has every column needed. PostgreSQL still visits the table for pages `VACUUM` has not marked all-visible.",
        ],
      },
      {
        heading: "Ways to join two",
        body: ["Three algorithms cover nearly every plan."],
        bullets: [
          "**Nested loop**: for each outer row, look up matches. Excellent when the outer side is small and the inner is indexed.",
          "**Hash join**: build a table from one side, probe it with the other. For large equality joins.",
          "**Merge join**: walk two sorted inputs together.",
        ],
      },
      {
        heading: "Statistics drive the choice",
        body: [
          "The planner estimates row counts from statistics about each column. After a large load they can be stale, and a bad estimate leads to a bad join choice. `ANALYZE` refreshes them.",
        ],
      },
    ],
    costs: [
      { op: "sequential scan", cost: "O(n)" },
      { op: "nested loop", cost: "O(n·m)" },
      { op: "indexed nested loop", cost: "O(n log m)" },
      { op: "hash join", cost: "O(n + m)" },
      { op: "merge join", cost: "O(n + m)", note: "once sorted" },
    ],
    pitfalls: [
      "One query per row from application code, the N+1 problem.",
      "Judging a plan on a tiny development table.",
      "Forcing an index instead of fixing the statistics or the query.",
      "Running `EXPLAIN ANALYZE` on a `DELETE` outside a transaction.",
    ],
    interview: [
      {
        q: "A query was fast yesterday and is slow today. What do you check?",
        a: "Whether the plan changed, how much the data grew, stale statistics, locks it is waiting on, and whether the cache is cold after a restart.",
      },
      {
        q: "What is the N+1 problem?",
        a: "Fetching a list, then running one more query for each item. Replace it with a join or a single `WHERE id IN (...)`.",
      },
      {
        q: "Why might the database ignore your index?",
        a: "It expects so many rows to match that a scan is cheaper, the condition hides the column, or its statistics are wrong.",
      },
      {
        q: "What does the N+1 problem look like in a plan?",
        a: "It does not show in any one plan: each query is fast. Look at the query log for the same statement repeated with different values.",
      },
    ],
    tryIt: "Run both join sessions on the same orders and compare the two counters.",
    sources: [
      pg("using-explain", "Using EXPLAIN"),
      pg("planner-stats", "Statistics used by the planner"),
      lite("eqp", "EXPLAIN QUERY PLAN"),
      lite("optoverview", "Query optimizer overview"),
    ],
  },
  {
    n: 10,
    intro:
      "A **transaction** makes several changes succeed or fail together. The hard part is not the all-or-nothing: it is deciding what two transactions running at once may see of each other.",
    sections: [
      {
        heading: "ACID",
        body: ["Four promises, each about a different danger."],
        bullets: [
          "**Atomicity**: all of it happens, or none.",
          "**Consistency**: declared constraints hold before and after.",
          "**Isolation**: concurrent transactions do not trip over each other, to the degree you choose.",
          "**Durability**: what was committed survives a crash.",
        ],
      },
      {
        heading: "Anomalies",
        body: [
          "The SQL standard defines its levels by the first three. Lost update and write skew are not part of those definitions.",
        ],
        bullets: [
          "**Dirty read**: seeing uncommitted data.",
          "**Non-repeatable read**: a row changes between two reads.",
          "**Phantom**: new rows appear in a repeated query.",
          "**Lost update**: two read-modify-writes, one vanishes.",
          "**Write skew**: each checks a rule, writes a different row, and together they break it.",
        ],
      },
      {
        heading: "What the defaults actually are",
        body: [
          "PostgreSQL defaults to **read committed**: each statement sees what had committed when it began. Its repeatable read is snapshot isolation, and its read uncommitted behaves like read committed.",
          "MySQL's InnoDB defaults to **repeatable read**: plain reads use one snapshot, but updates and locking reads act on the latest rows. The same level name does not mean the same behaviour.",
        ],
      },
      {
        heading: "Ways to stop a lost update",
        body: ["In order of preference."],
        bullets: [
          "Do it in one statement: `SET balance = balance - 30 WHERE balance >= 30`.",
          "Lock the row first: `SELECT ... FOR UPDATE`.",
          "Check a version: `UPDATE ... WHERE id = ? AND version = ?`, and on 0 rows end the transaction and start it again (re-reading inside it can return the same old snapshot).",
          "Use serializable and retry on a serialization failure.",
        ],
      },
    ],
    costs: [
      { op: "read uncommitted", cost: "dirty reads allowed" },
      { op: "read committed", cost: "no dirty reads" },
      { op: "repeatable read", cost: "stable rows" },
      { op: "serializable", cost: "as if one at a time" },
      { op: "`FOR UPDATE`", cost: "lock rows read" },
    ],
    pitfalls: [
      "Reading a value into the application, then writing it back.",
      "Using serializable without a retry loop.",
      "Calling a payment service inside an open transaction.",
      'Assuming two databases mean the same thing by "repeatable read".',
    ],
    interview: [
      {
        q: "Does a transaction at the default level prevent lost updates?",
        a: "Not for read-then-write. Under PostgreSQL's read committed, or InnoDB's repeatable read with a plain `SELECT`, both can read 100 and both write 70. Use an atomic update, a lock or a version check.",
      },
      {
        q: "Optimistic or pessimistic locking?",
        a: "Optimistic (a version check) costs nothing when conflicts are rare, and retries when they happen. Pessimistic (`FOR UPDATE`) makes others wait, which suits rows that are often contested.",
      },
      {
        q: "What does serializable cost?",
        a: "The database must detect dangerous patterns, and aborts some transactions. You pay in retries, more so with long transactions and busy rows. InnoDB does it differently: it locks what you read, so there the cost is mostly blocking and deadlocks.",
      },
      {
        q: "Why keep transactions short?",
        a: "Locks are held until the end, and old row versions cannot be cleaned up while a transaction might still need them.",
      },
    ],
    tryIt: "In the first session, find a turn order where the plain write gives the right answer.",
    sources: [
      pg("transaction-iso", "Transaction isolation"),
      {
        title: "MySQL manual: InnoDB isolation levels",
        url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html",
      },
      lite("transactional", "SQLite is transactional"),
    ],
  },
  {
    n: 11,
    intro:
      "Writers must queue for the same row. **Multi-version concurrency control** lets readers skip that queue by keeping old versions, and a **deadlock** is what happens when the queue bites its own tail.",
    sections: [
      {
        heading: "MVCC",
        body: [
          "An update writes a new version rather than changing the old one. Each transaction has a snapshot that decides which version it sees, so readers do not block writers and writers do not block readers. Writers of the **same row** still wait for each other.",
        ],
      },
      {
        heading: "Old versions cost space",
        body: [
          "PostgreSQL keeps old versions in the table until `VACUUM` removes them; InnoDB keeps them in undo logs. Either way, one transaction left open for hours stops the clean-up.",
        ],
      },
      {
        heading: "Deadlocks",
        body: [
          "A holds row 1 and wants row 2; B holds row 2 and wants row 1. Neither can move. PostgreSQL checks for a cycle after a transaction has waited `deadlock_timeout` (one second by default) and aborts one; InnoDB tries to roll back the smaller one.",
        ],
      },
      {
        heading: "Avoiding them",
        body: ["They cannot be ruled out entirely, so retry, and make them rare."],
        bullets: [
          "Lock rows in the same order everywhere, such as by id.",
          "Take all the locks in one statement where you can.",
          "Keep transactions short.",
          "Index the columns you update by, so fewer rows are locked (this matters most in InnoDB).",
        ],
      },
    ],
    costs: [
      { op: "shared lock", cost: "many readers" },
      { op: "exclusive lock", cost: "one writer" },
      { op: "`FOR UPDATE`", cost: "exclusive row lock" },
      { op: "`SKIP LOCKED`", cost: "take another row" },
      { op: "`NOWAIT`", cost: "fail instead of wait" },
    ],
    pitfalls: [
      "Treating a deadlock error as a bug to log rather than a case to retry.",
      "Locking rows in the order the user happened to send them.",
      "An idle transaction left open by a forgotten connection.",
      "`SKIP LOCKED` for anything that needs a complete answer.",
    ],
    interview: [
      {
        q: "What are the conditions for a deadlock?",
        a: "Mutual exclusion, holding one lock while waiting for another, no taking locks away, and a circular wait. Ordering locks removes the last one.",
      },
      {
        q: "Does MVCC mean there are no locks?",
        a: "No. It removes most read-write blocking. Updates to the same row still lock it, and schema changes can lock the whole table.",
      },
      {
        q: "How do several workers take jobs from one table?",
        a: "`SELECT ... LIMIT 1 FOR UPDATE SKIP LOCKED`, then update it in the same transaction. Each worker gets a different row without waiting. PostgreSQL and MySQL 8 support it.",
      },
      {
        q: "What is lock escalation?",
        a: "Some databases, such as SQL Server, replace many row locks with a table lock to save memory. PostgreSQL does not.",
      },
    ],
    tryIt: "In the second session, make every transaction ask for rows in the same order.",
    sources: [
      pg("explicit-locking", "Explicit locking"),
      pg("mvcc-intro", "Concurrency control"),
      pg("routine-vacuuming", "Routine vacuuming"),
      {
        title: "MySQL manual: Deadlocks in InnoDB",
        url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks.html",
      },
    ],
  },
  {
    n: 12,
    intro:
      "A crash can leave data pages half written. Databases stay correct by writing what they are about to do to a **log** first, and replaying it afterwards.",
    sections: [
      {
        heading: "Write-ahead logging",
        body: [
          "A change to a data page may reach the disk only after the log record describing it has. Commit flushes the log, not every page: appending to one file is far cheaper than writing pages scattered across the disk.",
        ],
      },
      {
        heading: "Recovery",
        body: [
          "The classic design redoes history from the log, then undoes unfinished transactions. PostgreSQL needs no undo pass: versions written by a transaction that never committed are simply never visible.",
        ],
      },
      {
        heading: "Checkpoints",
        body: [
          "A checkpoint writes the changed pages out, so recovery can start from there instead of from the beginning. Frequent checkpoints mean fast recovery and more writing.",
        ],
      },
      {
        heading: "Durability has settings",
        body: [
          "Flushing on every commit is the safe default. Turning it off (`synchronous_commit = off` in PostgreSQL) acknowledges first: a crash loses the last moments of commits, without corrupting the data. Replication and backups guard against losing the disk itself.",
        ],
      },
    ],
    costs: [
      { op: "log append", cost: "sequential write" },
      { op: "`fsync`", cost: "force to disk" },
      { op: "checkpoint", cost: "bounds recovery" },
      { op: "group commit", cost: "one flush, many commits" },
      { op: "point-in-time recovery", cost: "backup + log" },
    ],
    pitfalls: [
      "Treating a replica as a backup: it copies your mistakes too.",
      "A backup that has never been restored.",
      "Turning off durability settings for speed and forgetting.",
      "Letting the log fill the disk because nothing is consuming it.",
    ],
    interview: [
      {
        q: "Why is committing fast if data pages are not written?",
        a: "Only the log has to be durable. It is written sequentially, and several transactions can share one flush.",
      },
      {
        q: "What are RPO and RTO?",
        a: "Recovery point objective: how much recent data you can afford to lose. Recovery time objective: how long you can be down. They decide between nightly backups, log archiving and a standby.",
      },
      {
        q: "How does point-in-time recovery work?",
        a: "Restore a base backup, then replay the archived log up to the moment before the mistake.",
      },
      {
        q: "Is a committed transaction safe if the server catches fire?",
        a: "Only if it also reached another machine: synchronous replication, at the price of a slower commit.",
      },
    ],
    tryIt: "In the first session, change how much had reached the disk. Does the result change?",
    sources: [
      pg("wal-intro", "Write-ahead logging"),
      pg("wal-async-commit", "Asynchronous commit"),
      pg("continuous-archiving", "Point-in-time recovery"),
      lite("wal", "Write-ahead logging"),
    ],
  },
];

export const dbLessonFor = (n: number) => dbLessons.find((l) => l.n === n);
