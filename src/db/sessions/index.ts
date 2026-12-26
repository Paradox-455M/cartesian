import type { PySession, SqlSession } from "../types";
import { filtering, nullLogic } from "./filtering";
import { countNulls, groupBy } from "./grouping";
import { btree, lookup } from "./indexes";
import { antiJoin, innerJoin } from "./joins";
import { anomaly, lossless } from "./keys";
import { deadlock, snapshots } from "./locking";
import { counters, partitionKey } from "./modelling";
import { hashJoin, nestedLoop } from "./plans";
import { flushing, recovery } from "./recovery";
import { aboveAverage, cte } from "./subqueries";
import { lostUpdate, writeSkew } from "./transactions";
import { ranking, running } from "./windows";

export const sessions: (SqlSession | PySession)[] = [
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
  counters,
  partitionKey,
  lookup,
  btree,
  nestedLoop,
  hashJoin,
  lostUpdate,
  writeSkew,
  snapshots,
  deadlock,
  recovery,
  flushing,
];

export const sessionById = (id: string) => sessions.find((s) => s.id === id);
