import {
  defineAlgorithm,
  type ArchInput,
  type ArchState,
  type NodeStatus,
} from "../../engine/types";
import { recorder } from "./recorder";

/** A router on the left and `count` shards stacked on the right. */
function shardArch(count: number): ArchInput {
  const shards = Array.from({ length: count }, (_, i) => ({
    id: `s${i}`,
    label: `Shard ${i}`,
    x: 84,
    y: 8 + i * 17,
    kind: "store" as const,
  }));
  const mid = 8 + ((count - 1) * 17) / 2;
  return {
    nodes: [{ id: "router", label: "Router", x: 20, y: mid }, ...shards],
    links: shards.map((s): [string, string] => ["router", s.id]),
  };
}

/** Spreads neighbouring keys apart, unlike taking the key itself. */
export const hashKey = (key: number) => Math.imul(key, 2654435761) >>> 16;

const routeSource = `def shard_for(key):
    if STRATEGY == "range":
        return key // RANGE_SIZE
    return hash(key) % SHARDS

def insert(row):
    shard = shard_for(row.key)
    shards[shard].insert(row)`;

export const shardRouting = defineAlgorithm<{ strategy: string; shards: number; keys: number[] }>({
  id: "hld-shard-route",
  title: "Range vs hash sharding",
  blurb:
    "Insert rows with ids from 0 to 99. Sequential ids pile onto one range shard; hashing spreads them.",
  source: routeSource,
  fields: [
    {
      key: "strategy",
      label: "Strategy",
      kind: "choice",
      options: [
        { value: "range", label: "Range" },
        { value: "hash", label: "Hash" },
      ],
    },
    { key: "shards", label: "Shards", kind: "number", min: 2, max: 4 },
    { key: "keys", label: "Keys inserted", kind: "numbers", maxLen: 12, min: 0, max: 99 },
  ],
  defaultInput: {
    strategy: "range",
    shards: 4,
    keys: [80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91],
  },
  arch: (input) => shardArch(input.shards),
  trace({ strategy, shards, keys }) {
    const { frames, snap } = recorder(routeSource);
    const rows = Array.from({ length: shards }, () => 0);
    const size = Math.ceil(100 / shards);
    const vars: Record<string, number> = { busiest: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, {
        arch: { ...arch, notes: Object.fromEntries(rows.map((n, i) => [`s${i}`, `${n} rows`])) },
      });

    step(
      "def insert",
      keys.length
        ? strategy === "range"
          ? `Each shard owns ${size} consecutive ids.`
          : "A hash of the id picks the shard."
        : "Add some keys to insert.",
    );
    for (const key of keys) {
      vars.key = key;
      step("shard = shard_for", `Where does key ${key} go?`, { status: { router: "active" } });
      const s = strategy === "range" ? Math.floor(key / size) : hashKey(key) % shards;
      vars.shard = s;
      step(strategy === "range" ? "return key // RANGE_SIZE" : "return hash(key)", `Shard ${s}.`, {
        status: { [`s${s}`]: "active" },
      });
      rows[s] += 1;
      vars.busiest = Math.max(...rows);
      step("shards[shard].insert", `Shard ${s} now holds ${rows[s]}.`, {
        status: { [`s${s}`]: "active" },
        hop: ["router", `s${s}`],
      });
    }
    step("shards[shard].insert", `The busiest shard holds ${vars.busiest} of ${keys.length} rows.`);
    return frames;
  },
});

const reshardSource = `def reshard(keys, old, new):
    moved = 0
    for key in keys:
        source = key % old
        target = key % new
        if source != target:
            shards[target].copy(key)
            shards[source].delete(key)
            moved += 1
    return moved`;

export const resharding = defineAlgorithm<{ old: number; next: number; keys: number }>({
  id: "hld-reshard",
  title: "Adding a shard",
  blurb: "With key mod N, changing N moves most rows. Count how many have to travel.",
  source: reshardSource,
  fields: [
    { key: "old", label: "Shards before", kind: "number", min: 2, max: 5 },
    { key: "next", label: "Shards after", kind: "number", min: 2, max: 5 },
    { key: "keys", label: "Keys", kind: "number", min: 1, max: 24 },
  ],
  defaultInput: { old: 4, next: 5, keys: 20 },
  arch: (input) => shardArch(Math.max(input.old, input.next)),
  trace({ old, next, keys }) {
    const { frames, snap } = recorder(reshardSource);
    const count = Math.max(old, next);
    const rows = Array.from({ length: count }, () => 0);
    for (let k = 0; k < keys; k++) rows[k % old] += 1;
    const vars: Record<string, number> = { old, new: next, moved: 0 };
    const step = (
      snippet: string,
      note: string,
      status: Record<string, NodeStatus> = {},
      hop?: [string, string],
    ) =>
      snap(snippet, vars, note, {
        arch: {
          status,
          hop,
          notes: Object.fromEntries(rows.map((n, i) => [`s${i}`, `${n} rows`])),
        },
      });

    step("moved = 0", `${keys} keys spread over ${old} shards.`);
    for (let key = 0; key < keys; key++) {
      const source = key % old;
      const target = key % next;
      vars.key = key;
      vars.source = source;
      vars.target = target;
      step("target = key % new", `Key ${key}: shard ${source} → shard ${target}.`, {
        [`s${source}`]: "active",
      });
      if (source === target) continue;
      rows[target] += 1;
      step("copy(key)", "It has to move: copy it first.", { [`s${target}`]: "active" }, [
        "router",
        `s${target}`,
      ]);
      rows[source] -= 1;
      vars.moved += 1;
      step("delete(key)", "Then remove the old copy.", { [`s${source}`]: "miss" }, [
        "router",
        `s${source}`,
      ]);
    }
    step(
      "return moved",
      `${vars.moved} of ${keys} keys moved (${Math.round((vars.moved / keys) * 100)}%). Consistent hashing exists to shrink this.`,
    );
    return frames;
  },
});
