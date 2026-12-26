import type { Chapter } from "../content/chapters";
import { OPEN } from "../tracks/counts";

/** Chapters 1..OPEN_CHAPTERS have lessons, sessions and questions; any later ones show as "soon". */
export const OPEN_CHAPTERS = OPEN.db;

const chapter = (
  n: number,
  title: string,
  short: string,
  summary: string,
  requires: number[],
  algorithmIds: string[] = [],
): Chapter => ({ n, title, short, summary, requires, algorithmIds });

export const dbChapters: Chapter[] = [
  chapter(
    1,
    "Tables and Filtering",
    "Filtering",
    "Rows, columns, the order a query really runs in, and what NULL does to a condition.",
    [],
    ["db-filter", "db-null"],
  ),
  chapter(
    2,
    "Joins",
    "Joins",
    "Combine tables, keep the unmatched rows when you need them, and join a table to itself.",
    [1],
    ["db-inner-join", "db-anti-join"],
  ),
  chapter(
    3,
    "Grouping and Aggregates",
    "Grouping",
    "Collapse rows into groups, filter the groups, and know what each aggregate counts.",
    [1],
    ["db-group", "db-count-null"],
  ),
  chapter(
    4,
    "Subqueries and CTEs",
    "Subqueries",
    "Queries built from other queries.",
    [2, 3],
    ["db-subquery", "db-cte"],
  ),
  chapter(
    5,
    "Window Functions",
    "Windows",
    "Rank and total rows without collapsing them.",
    [3],
    ["db-rank", "db-running"],
  ),
  chapter(
    6,
    "Keys and Normalisation",
    "Keys",
    "Store each fact once.",
    [2],
    ["db-anomaly", "db-split"],
  ),
  chapter(
    7,
    "Modelling for Access Patterns",
    "Modelling",
    "Denormalise on purpose, and choose between SQL and NoSQL.",
    [6],
    ["db-counter", "db-partition"],
  ),
  chapter(
    8,
    "Indexes and B-trees",
    "Indexes",
    "Find rows without reading the whole table.",
    [6],
    ["db-index-lookup", "db-btree"],
  ),
  chapter(
    9,
    "Query Plans and Join Algorithms",
    "Query plans",
    "How a query is executed.",
    [8],
    ["db-nested-loop", "db-hash-join"],
  ),
  chapter(
    10,
    "Transactions and Isolation",
    "Transactions",
    "Changes that happen together.",
    [1],
    ["db-lost-update", "db-write-skew"],
  ),
  chapter(
    11,
    "Locks, MVCC and Deadlocks",
    "Locks",
    "Many writers, one truth.",
    [10],
    ["db-mvcc", "db-deadlock"],
  ),
  chapter(
    12,
    "Logging and Crash Recovery",
    "Recovery",
    "Survive a power cut.",
    [10],
    ["db-recovery", "db-flush"],
  ),
];
