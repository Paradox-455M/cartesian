import type { SqlSession } from "../types";
import { filtering, nullLogic } from "./filtering";
import { countNulls, groupBy } from "./grouping";
import { antiJoin, innerJoin } from "./joins";

export const sessions: SqlSession[] = [
  filtering,
  nullLogic,
  innerJoin,
  antiJoin,
  groupBy,
  countNulls,
];

export const sessionById = (id: string) => sessions.find((s) => s.id === id);
