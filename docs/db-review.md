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
constraints are exercised in SQLite and, except those marked `sqliteOnly`, in PostgreSQL.

Chapters 7 to 9: each index claim in a problem is confirmed with `EXPLAIN QUERY PLAN` in SQLite, not
in PostgreSQL or MySQL. Checked in the PostgreSQL manual: `EXPLAIN ANALYZE` executes the query,
`REFRESH MATERIALIZED VIEW`, leading-column use of multicolumn indexes, GIN on `jsonb`. Not re-read:
InnoDB's clustered primary key and the MongoDB and DynamoDB guidance (links load).

Chapters 10 to 12. Checked in the PostgreSQL manual: read committed is the default, read uncommitted
behaves like it, serialization failures need retries, deadlock detection and the one second
`deadlock_timeout`, write-ahead logging, data loss without corruption under asynchronous commit,
`SKIP LOCKED` for queue-like tables, and vacuum keeping versions that may still be seen. Checked for
MySQL through search summaries of the 8.4 and 8.0 manuals: repeatable read by default, locking reads
seeing the latest rows, smaller transactions chosen as deadlock victims, `SKIP LOCKED`. The write
skew session models serializable as "abort if anything read has changed", which is stricter and
simpler than PostgreSQL's real detection, though the two agree on this session's schedules. SQL in comments
that uses `now()` or `ON CONFLICT` has not been executed as written.

Also from general knowledge, not found on the pages read: that PostgreSQL recovery needs no undo pass,
and that SQL Server escalates row locks to table locks.

## Run on real servers

`npm run test:dialects` (a CI job) runs, on PostgreSQL 17 and MySQL 8.4:

- every SQL session, on its default, empty and random inputs, and every query problem
- every schema problem, on PostgreSQL. Three use SQLite-only syntax and say so on the page
- the lost-update session, for every order of turns up to eight, on both at their default levels
- the write-skew session, the same way, on PostgreSQL at repeatable read and serializable
- alias in `WHERE`, ungrouped columns, two-row scalar subqueries, `NULL` in `UNIQUE` and `NOT IN`,
  rolling back `TRUNCATE`, indexes on foreign keys, `SKIP LOCKED` and deadlock detection

Not run there: query plans and index choice (SQLite only), MySQL's schema syntax, `VACUUM`,
checkpoints, crash recovery and anything about MongoDB or DynamoDB.

Not checked against a source: the dialect notes in problem follow-ups (date subtraction, `ROLLUP`,
null-safe equality). No person has reviewed the text.

## Second pass

A separate agent re-read all 12 chapters against documentation, and its findings were corrected:
among them, a failed statement does not abort a transaction in SQLite or MySQL, `INSERT OR REPLACE`
skips delete triggers, and MySQL wants `LIMIT` before `FOR UPDATE`. The MySQL points come from the
documentation and were not run. MongoDB and DynamoDB claims were read but not checked against
their documentation.
