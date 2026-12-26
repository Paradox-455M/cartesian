import initSqlJs from "sql.js";
import { beforeAll, describe, expect, it } from "vitest";
import { questions } from "../questions";
import { judge, MAX_ROWS, runSql } from "./engine";

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
beforeAll(async () => {
  SQL = await initSqlJs();
});

const queries = questions.flatMap((q) => ("ddl" in q ? [] : [q]));
const people = [{ name: "people", columns: ["id"], rows: [[1], [2]] }];

describe("the in-browser SQL runner", () => {
  it.each(queries.map((q) => q.slug))("accepts the shown solution of %s", (slug) => {
    const q = queries.find((x) => x.slug === slug)!;
    const outcome = runSql(SQL, q.tables, q.solution);
    if ("error" in outcome) throw new Error(outcome.error);
    expect(outcome.columns).toEqual(q.result.columns);
    expect(judge(outcome.rows, q.result.rows)).toBe("correct");
  });

  it("tells a wrong order from a wrong answer", () => {
    expect(judge([[2], [1]], [[1], [2]])).toBe("order");
    expect(judge([[1], [1]], [[1], [2]])).toBe("wrong");
    expect(judge([], [])).toBe("correct");
  });

  it("keeps the column names of an empty result", () => {
    expect(runSql(SQL, people, "SELECT id FROM people WHERE id > 5")).toEqual({
      columns: ["id"],
      rows: [],
      truncated: false,
    });
  });

  it("reports mistakes instead of throwing", () => {
    expect(runSql(SQL, people, "SELEC 1")).toHaveProperty("error");
    expect(runSql(SQL, people, "DELETE FROM people")).toHaveProperty("error");
    expect(runSql(SQL, people, "")).toHaveProperty("error");
  });

  it("starts from the sample rows every time", () => {
    runSql(SQL, people, "DELETE FROM people; SELECT 1");
    expect(runSql(SQL, people, "SELECT COUNT(*) FROM people")).toHaveProperty("rows", [[2]]);
  });

  it("cuts off a huge result", () => {
    const endless =
      "WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT x FROM n";
    const outcome = runSql(SQL, people, endless);
    expect(outcome).toHaveProperty("truncated", true);
    expect("rows" in outcome && outcome.rows.length).toBe(MAX_ROWS);
  });
});
