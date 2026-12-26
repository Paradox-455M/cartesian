/// <reference types="node" />
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { Cell } from "../engine/types";
import { casesFor } from "./cases";
import { questions } from "./questions";
import { sessions } from "./sessions";

/**
 * The same SQL on real PostgreSQL and MySQL servers. Needs both running and the drivers in
 * dialect_check.py, so it is skipped unless DB_DIALECTS is set; CI runs it in its own job.
 */
const enabled = !!process.env.DB_DIALECTS;

// Generated once: every call draws new random inputs.
const cases = casesFor(30).flatMap((c) =>
  "tables" in c.run ? [{ id: c.id, input: c.input, ...c.run }] : [],
);
const queries = questions.flatMap((q) => ("ddl" in q ? [] : [q]));
const schemas = questions.flatMap((q) => ("ddl" in q ? [q] : []));

/** A column's SQL type cannot be read from an empty table, so take it from any case. */
const kinds: Record<string, "int" | "text"> = {};
for (const { tables } of [...cases, ...queries])
  for (const t of tables!)
    t.rows.forEach((row) =>
      row.forEach((v, i) => {
        if (v !== null) kinds[`${t.name}.${t.columns[i]}`] = typeof v === "number" ? "int" : "text";
      }),
    );

type Result = { postgres: Cell[][] | string | []; mysql: Cell[][] | string | null };

const results: Result[] = enabled
  ? JSON.parse(
      execFileSync(
        process.env.DB_PYTHON ?? "python3",
        [fileURLToPath(new URL("dialect_check.py", import.meta.url))],
        {
          input: JSON.stringify({
            kinds,
            cases: [
              ...cases.map(({ sql, tables }) => ({ sql, tables })),
              ...queries.map((q) => ({ sql: q.solution, tables: q.tables })),
              ...schemas.map((q) => ({ ddl: q.ddl, accepts: q.accepts, rejects: q.rejects })),
            ],
          }),
          encoding: "utf8",
          maxBuffer: 32 * 1024 * 1024,
          timeout: 600_000,
        },
      ),
    )
  : [];

/** MySQL gives averages to four places. */
function same(got: Cell[][] | string | null, want: Cell[][]) {
  if (typeof got === "string" || got === null) return expect(got).toEqual(want);
  expect(got.length).toBe(want.length);
  got.forEach((row, i) =>
    row.forEach((v, j) => {
      const w = want[i][j];
      if (typeof w === "number" && typeof v === "number") expect(v).toBeCloseTo(w, 3);
      else expect(v).toBe(w);
    }),
  );
}

describe.skipIf(!enabled).each(["postgres", "mysql"] as const)("on %s", (dialect) => {
  it.each(sessions.filter((s) => "tables" in s).map((s) => s.id))("%s", (id) => {
    const s = sessions.find((x) => x.id === id)!;
    cases.forEach((c, i) => {
      if (c.id !== id) return;
      const frames = s.trace(c.input);
      const shown = frames[frames.length - 1].tables!.find((t) => t.name === "Result")!.rows;
      same(results[i][dialect], shown);
    });
  });

  it.each(queries.map((q) => q.slug))("%s", (slug) => {
    const i = queries.findIndex((q) => q.slug === slug);
    same(results[cases.length + i][dialect], queries[i].result.rows);
  });
});

describe.skipIf(!enabled)("schema problems on PostgreSQL", () => {
  it.each(schemas.map((q) => q.slug))("%s", (slug) => {
    const i = schemas.findIndex((q) => q.slug === slug);
    const got = results[cases.length + queries.length + i].postgres;
    // A problem marked as SQLite only must really be so, or the note on the page is stale.
    if (schemas[i].sqliteOnly) expect(typeof got).toBe("string");
    else expect(got).toEqual([]);
  });
});

/** Every order of turns up to eight long. */
const schedules = Array.from({ length: 9 }, (_, n) =>
  Array.from({ length: 2 ** n }, (_, i) =>
    Array.from({ length: n }, (_, k) => ((i >> k) & 1 ? "B" : "A")).join(""),
  ),
).flat();

/** What the session on the site ends on, for each schedule and setting. */
const shown = (id: string, setting: string, values: string[]) =>
  values.flatMap((value) =>
    schedules.map((schedule) => {
      const frames = sessions.find((s) => s.id === id)!.trace({ schedule, [setting]: value });
      return [schedule, value, frames[frames.length - 1].tables![0].rows];
    }),
  );

describe.skipIf(!enabled)("behaviour on real servers", () => {
  it("matches the two isolation sessions and the claims in the text", () => {
    const failures = execFileSync(
      process.env.DB_PYTHON ?? "python3",
      [fileURLToPath(new URL("claims_check.py", import.meta.url))],
      {
        input: JSON.stringify({
          lost_update: shown("db-lost-update", "mode", ["plain", "atomic", "version"]),
          write_skew: shown("db-write-skew", "level", ["snapshot", "serializable"]),
        }),
        encoding: "utf8",
        timeout: 600_000,
      },
    );
    expect(JSON.parse(failures)).toEqual([]);
  }, 600_000);
});
