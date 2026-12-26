import type { SqlSession } from "../types";
import { filtering, nullLogic } from "./filtering";
import { countNulls, groupBy } from "./grouping";
import { antiJoin, innerJoin } from "./joins";
import { anomaly, lossless } from "./keys";
import { aboveAverage, cte } from "./subqueries";
import { ranking, running } from "./windows";

export const sessions: SqlSession[] = [
  filtering,
  nullLogic,
  innerJoin,
  antiJoin,
  groupBy,
  countNulls,
  aboveAverage,
  cte,
  ranking,
  running,
  anomaly,
  lossless,
];

export const sessionById = (id: string) => sessions.find((s) => s.id === id);
