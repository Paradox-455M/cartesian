import type { Cell } from "../../engine/types";
import { compare, sqlSession, table, view } from "./sql";

const CITIES: Record<string, string> = { P: "Pune", D: "Delhi", M: "Mumbai" };
const PLAYERS = ["asha", "bilal", "chen", "dev", "esha", "farid", "gita", "hari"];

export const groupBy = sqlSession<{ cities: string; amounts: number[] }>({
  id: "db-group",
  title: "WHERE, GROUP BY, HAVING",
  blurb: "WHERE filters rows before they are grouped; HAVING filters the groups afterwards.",
  source: `SELECT city, COUNT(*) AS orders, SUM(amount) AS total
FROM orders
WHERE amount >= 10
GROUP BY city
HAVING COUNT(*) >= 2
ORDER BY total DESC, city;`,
  fields: [
    {
      key: "cities",
      label: "City of each order",
      kind: "text",
      maxLen: 8,
      allowed: /^[PDM]*$/,
      hint: "P = Pune, D = Delhi, M = Mumbai",
    },
    { key: "amounts", label: "Order amounts", kind: "numbers", maxLen: 8, min: 0, max: 500 },
  ],
  defaultInput: { cities: "PDPMDPM", amounts: [120, 40, 5, 300, 60, 80, 8] },
  tables: ({ cities, amounts }) => [
    table(
      "orders",
      ["city", "amount"],
      [...cities].map((c, i) => [CITIES[c], amounts[i] ?? 0]),
    ),
  ],
  run([orders], step) {
    const dim: number[] = [];
    const now = (active: number[]) => view(orders, { active, dim });
    step("FROM orders", "Start with every order.", [now([])]);
    orders.rows.forEach(([city, amount], i) => {
      const keep = (amount as number) >= 10;
      if (!keep) dim.push(i);
      step("WHERE", `${city} ${amount}: ${keep ? "kept." : "under 10, dropped before grouping."}`, [
        now([i]),
      ]);
    });
    const groups = table("groups", ["city", "COUNT(*)", "SUM(amount)"], []);
    orders.rows.forEach(([city, amount], i) => {
      if (dim.includes(i)) return;
      let g = groups.rows.findIndex((r) => r[0] === city);
      if (g < 0) g = groups.rows.push([city, 0, 0]) - 1;
      groups.rows[g][1] = (groups.rows[g][1] as number) + 1;
      groups.rows[g][2] = (groups.rows[g][2] as number) + (amount as number);
      step("GROUP BY", `${amount} goes into the ${city} group.`, [
        now([i]),
        view(groups, { active: [g] }),
      ]);
    });
    const out: number[] = [];
    const kept: number[] = [];
    groups.rows.forEach(([city, count], g) => {
      const keep = (count as number) >= 2;
      (keep ? kept : out).push(g);
      step("HAVING", `${city} has ${count}: ${keep ? "kept." : "fewer than 2, dropped."}`, [
        view(groups, { active: [g], dim: out, found: kept }),
      ]);
    });
    const rows: Cell[][] = kept.map((g) => [...groups.rows[g]]);
    const all = () => [
      view(groups, { dim: out, found: kept }),
      view(table("Result", ["city", "orders", "total"], rows)),
    ];
    step("SELECT", "One row per surviving group.", all());
    rows.sort((a, b) => compare(b[2], a[2]) || compare(a[0], b[0]));
    step("ORDER BY", "Largest total first.", all());
  },
});

export const countNulls = sqlSession<{ teams: string; scores: (number | null)[] }>({
  id: "db-count-null",
  title: "What aggregates ignore",
  blurb: "COUNT(*) counts rows. COUNT(score) and AVG(score) skip NULL scores entirely.",
  source: `SELECT team,
       COUNT(*) AS players,
       COUNT(score) AS scored,
       AVG(score) AS average
FROM players
GROUP BY team
ORDER BY team;`,
  fields: [
    {
      key: "teams",
      label: "Team of each player",
      kind: "text",
      maxLen: 8,
      allowed: /^[ABC]*$/,
      hint: "the letters A, B and C",
    },
    { key: "scores", label: "Scores", kind: "numbers", gaps: true, maxLen: 8, min: 0, max: 100 },
  ],
  defaultInput: { teams: "AABBBC", scores: [80, null, 60, 90, null, null] },
  tables: ({ teams, scores }) => [
    table(
      "players",
      ["name", "team", "score"],
      [...teams].map((t, i) => [PLAYERS[i], t, scores[i] ?? null]),
    ),
  ],
  run([players], step) {
    const result = table("Result", ["team", "players", "scored", "average"], []);
    step("FROM players", "A missing score is stored as NULL, not as 0.", [view(players)]);
    const teams = [...new Set(players.rows.map((r) => r[1] as string))].sort();
    for (const team of teams) {
      const own = players.rows.flatMap((r, i) => (r[1] === team ? [i] : []));
      const scores = own.map((i) => players.rows[i][2]).filter((s) => s !== null) as number[];
      const row: Cell[] = [team, null, null, null];
      result.rows.push(row);
      const show = () => [view(players, { active: own }), view(result)];
      step("GROUP BY", `Team ${team} has ${own.length} row${own.length > 1 ? "s" : ""}.`, show());
      row[1] = own.length;
      step("COUNT(*)", "COUNT(*) counts every row in the group.", show());
      row[2] = scores.length;
      step("COUNT(score)", "COUNT(score) counts only rows where score is not NULL.", show());
      row[3] = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
      step(
        "AVG(score)",
        scores.length
          ? `AVG divides by ${scores.length}, not by ${own.length}.`
          : "Nothing to average, so the answer is NULL rather than 0.",
        show(),
      );
    }
    step("ORDER BY", "One row per team.", [view(players), view(result)]);
  },
});
