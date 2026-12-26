import type { SqlJsStatic, SqlValue } from "sql.js";
import type { Cell } from "../../engine/types";
import type { Data } from "../types";

export const MAX_ROWS = 200;

export type Outcome = { columns: string[]; rows: Cell[][]; truncated: boolean } | { error: string };

const toCell = (v: SqlValue): Cell => (v instanceof Uint8Array ? "(binary)" : v);

/** Runs the learner's SQL on a fresh copy of the tables and returns the last result set. */
export function runSql(SQL: SqlJsStatic, tables: Data[], sql: string): Outcome {
  const db = new SQL.Database();
  try {
    for (const t of tables) {
      db.run(`CREATE TABLE "${t.name}" (${t.columns.map((c) => `"${c}"`).join(", ")})`);
      const marks = t.columns.map(() => "?").join(", ");
      for (const row of t.rows) db.run(`INSERT INTO "${t.name}" VALUES (${marks})`, row);
    }
    let result: Outcome | undefined;
    for (const statement of db.iterateStatements(sql)) {
      const columns = statement.getColumnNames();
      const rows: Cell[][] = [];
      let truncated = false;
      while (statement.step()) {
        if (rows.length === MAX_ROWS) {
          truncated = true;
          break;
        }
        rows.push(statement.get().map(toCell));
      }
      if (columns.length) result = { columns, rows, truncated };
    }
    return result ?? { error: "Nothing was selected. End with a SELECT." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  } finally {
    db.close();
  }
}

export type Verdict = "correct" | "order" | "wrong";

const key = (row: Cell[]) =>
  JSON.stringify(row.map((v) => (typeof v === "number" ? Math.round(v * 1e9) / 1e9 : v)));

/** Column names are the learner's choice; values and their order are not. */
export function judge(got: Cell[][], want: Cell[][]): Verdict {
  const a = got.map(key);
  const b = want.map(key);
  const same = (x: string[], y: string[]) => x.length === y.length && x.every((v, i) => v === y[i]);
  if (same(a, b)) return "correct";
  return same([...a].sort(), [...b].sort()) ? "order" : "wrong";
}
