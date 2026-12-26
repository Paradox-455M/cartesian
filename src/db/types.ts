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

/** A query problem: tables to work from, then a worked solution. */
export interface DbQuestion {
  chapter: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  prompt: string;
  tables: Data[];
  approach: string[];
  solution: string;
  /** What the solution returns on those tables. */
  result: { columns: string[]; rows: Cell[][] };
  followUps: { q: string; a: string }[];
  sources: { title: string; url: string }[];
}
