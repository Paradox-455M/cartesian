import type { Difficulty } from "../content/problems";
import type { Algorithm, Cell } from "../engine/types";

export interface Data {
  name: string;
  columns: string[];
  rows: Cell[][];
}

/**
 * A session over SQL. `tables` turns the input into the data the query runs on, so a test can
 * load the same rows into SQLite and compare its answer with the trace's "Result" table.
 */
export type SqlSession = Algorithm & { tables(input: any): Data[] };

/** A session over Python. `call` is an expression that returns the trace's "Result" rows. */
export type PySession = Algorithm & { call(input: any): string };

interface Problem {
  chapter: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  prompt: string;
  followUps: { q: string; a: string }[];
  sources: { title: string; url: string }[];
}

/** Tables to work from, then a worked solution. */
export interface QueryProblem extends Problem {
  tables: Data[];
  approach: string[];
  solution: string;
  /** What the solution returns on those tables. */
  result: { columns: string[]; rows: Cell[][] };
}

/** Requirements to turn into tables. */
export interface SchemaProblem extends Problem {
  requirements: string[];
  /** Mermaid erDiagram. Without one, the SQL is the solution. */
  diagram?: string;
  /** Queries and the index SQLite must use for each, or null if it has to read every row. */
  plans?: { sql: string; uses: string | null }[];
  /** SQL that creates the tables. */
  ddl: string;
  /** The SQL uses something PostgreSQL does not have. */
  sqliteOnly?: boolean;
  /** Rows the constraints accept. */
  accepts: string;
  /** Statements that must then fail, each breaking one rule. */
  rejects: string[];
  tradeoffs: { choice: string; why: string }[];
}

export type DbQuestion = QueryProblem | SchemaProblem;
