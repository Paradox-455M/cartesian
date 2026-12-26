import { recorder } from "../../engine/recorder";
import type { Algorithm, Cell, TableView } from "../../engine/types";
import type { Data, SqlSession } from "../types";

export type Step = (snippet: string, note: string, views: TableView[]) => void;

export function sqlSession<I>(
  spec: Omit<Algorithm<I>, "trace" | "badges"> & {
    tables(input: I): Data[];
    run(tables: Data[], step: Step): void;
  },
): SqlSession {
  const { run, ...algo } = spec;
  return {
    ...algo,
    badges: ["SQL"],
    trace(input: I) {
      const { frames, snap } = recorder(spec.source);
      // Views are copied, so later steps cannot change what an earlier frame shows.
      run(spec.tables(input), (snippet, note, views) =>
        snap(snippet, {}, note, { tables: structuredClone(views) }),
      );
      return frames;
    },
  } as SqlSession;
}

export const view = (data: Data, marks: Partial<TableView> = {}): TableView => ({
  ...data,
  ...marks,
});

export const table = (name: string, columns: string[], rows: Cell[][]): Data => ({
  name,
  columns,
  rows,
});

/** NULL first, then numbers or text ascending, as SQLite sorts. */
export function compare(a: Cell, b: Cell) {
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  return a < b ? -1 : 1;
}
