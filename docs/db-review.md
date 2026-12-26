# Database track: what was checked

All SQL shown is run in SQLite by `src/db/db.test.ts`: each session's query against its trace on
about 200 inputs, and each problem's solution against its stated result.

Behaviour that differs between databases, checked in December 2026:

| Claim | Checked against |
|---|---|
| PostgreSQL can roll back `TRUNCATE` | PostgreSQL manual, TRUNCATE |
| MySQL cannot (implicit commit) | MySQL 8.4 manual, TRUNCATE TABLE (via search summary) |
| PostgreSQL does not index foreign key columns for you | PostgreSQL manual, constraints |
| MySQL creates the index if it is missing | MySQL 8.4 manual, FOREIGN KEY (via search summary) |
| Unique columns may hold several NULLs | PostgreSQL manual; SQLite run; MySQL bug tracker and third-party summaries only |
| MySQL enables `ONLY_FULL_GROUP_BY` by default | MySQL documentation |
| SQLite allows bare columns in aggregate queries | SQLite, quirks |
| SQLite accepts a column alias in `WHERE`; `7 / 2` is 3 | Run in SQLite 3.53 |

Chapters 4 to 6, checked against the PostgreSQL and SQLite manuals: CTE inlining since PostgreSQL 12
and `MATERIALIZED`, the default window frame including ties, the unused column list in `EXISTS`, and
a multi-row scalar subquery (an error in PostgreSQL, the first row in SQLite). The schema problems'
constraints are exercised in SQLite only.

Chapters 7 to 9: each index claim in a problem is confirmed with `EXPLAIN QUERY PLAN` in SQLite, not
in PostgreSQL or MySQL. Checked in the PostgreSQL manual: `EXPLAIN ANALYZE` executes the query,
`REFRESH MATERIALIZED VIEW`, leading-column use of multicolumn indexes, GIN on `jsonb`. Not re-read:
InnoDB's clustered primary key and the MongoDB and DynamoDB guidance (links load).

Not checked against a source: that PostgreSQL and MySQL reject an alias in `WHERE` (standard SQL
behaviour), and the dialect notes in problem follow-ups (date subtraction, `ROLLUP`, null-safe
equality). Nothing has been run on a real PostgreSQL or MySQL server, and nobody else has reviewed
the text.
