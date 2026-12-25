import type { Algorithm } from "../../engine/types";
import { balancing, healthChecks } from "./balancing";
import { cacheAside, writePolicies } from "./caching";
import { cdnDeploy, cdnEdge } from "./cdn";
import { partition, quorum } from "./consistency";
import { indexLookup, lostUpdate } from "./databases";
import { storageEstimate, trafficEstimate } from "./estimation";
import { idempotentRetry, requestLifecycle } from "./networking";
import { burstBuffer, delivery } from "./queues";
import { tokenBucket, windows } from "./ratelimit";
import { failover, replicationLag } from "./replication";
import { hashRing, virtualNodes } from "./ring";
import { resharding, shardRouting } from "./sharding";
import { election, fencing } from "./consensus";
import { idBlocks, snowflake } from "./ids";
import { percentiles, tracing } from "./observability";
import { gateways, polling } from "./realtime";
import { backoff, breaker } from "./reliability";
import { invertedIndex, scatterGather } from "./search";
import { outbox, saga } from "./services";
import { durability, multipart } from "./storage";

/** Kept apart from the DSA registry: each track checks its own chapter coverage. */
export const scenarios: Algorithm[] = [
  trafficEstimate,
  storageEstimate,
  requestLifecycle,
  idempotentRetry,
  balancing,
  healthChecks,
  cacheAside,
  writePolicies,
  cdnEdge,
  cdnDeploy,
  indexLookup,
  lostUpdate,
  replicationLag,
  failover,
  shardRouting,
  resharding,
  hashRing,
  virtualNodes,
  partition,
  quorum,
  burstBuffer,
  delivery,
  tokenBucket,
  windows,
  snowflake,
  idBlocks,
  multipart,
  durability,
  invertedIndex,
  scatterGather,
  polling,
  gateways,
  election,
  fencing,
  saga,
  outbox,
  breaker,
  backoff,
  percentiles,
  tracing,
];

export const scenarioById = (id: string) => scenarios.find((s) => s.id === id);
