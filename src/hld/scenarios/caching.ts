import {
  defineAlgorithm,
  type ArchInput,
  type ArchState,
  type ArrayState,
} from "../../engine/types";
import { randInt } from "../../engine/helpers";
import { recorder } from "./recorder";

const cacheArch: ArchInput = {
  nodes: [
    { id: "client", label: "Client", x: 12, y: 28, kind: "client" },
    { id: "app", label: "App server", x: 50, y: 28 },
    { id: "cache", label: "Cache", x: 88, y: 9, kind: "cache" },
    { id: "db", label: "Database", x: 88, y: 46, kind: "store" },
  ],
  links: [
    ["client", "app"],
    ["app", "cache"],
    ["app", "db"],
  ],
};

const asideSource = `def get(key, now):
    if not CACHE_ON:
        return db.read(key)
    entry = cache.get(key)
    if entry and now < entry.expires:
        cache.mark_recent(key)
        return entry.value
    value = db.read(key)
    if key not in cache and len(cache) == CAPACITY:
        cache.evict_least_recent()
    cache[key] = (value, now + TTL)
    return value`;

export const cacheAside = defineAlgorithm<{
  cache: string;
  capacity: number;
  ttl: number;
  reads: number[];
}>({
  id: "hld-cache-aside",
  title: "Cache-aside with TTL and LRU",
  blurb:
    "The app checks the cache first and fills it on a miss. Entries leave by expiring or by being least recently used.",
  source: asideSource,
  fields: [
    {
      key: "cache",
      label: "Cache",
      kind: "choice",
      options: [
        { value: "on", label: "On" },
        { value: "off", label: "Off" },
      ],
    },
    { key: "capacity", label: "Capacity", kind: "number", min: 1, max: 6 },
    { key: "ttl", label: "TTL (requests)", kind: "number", min: 1, max: 50 },
    { key: "reads", label: "Keys read, in order", kind: "numbers", maxLen: 14, min: 1, max: 9 },
  ],
  defaultInput: { cache: "on", capacity: 3, ttl: 8, reads: [1, 2, 1, 3, 4, 1, 2, 1, 1, 4, 1] },
  randomize: (input) => ({
    ...input,
    reads: Array.from({ length: randInt(8, 14) }, () =>
      Math.random() < 0.6 ? randInt(1, 3) : randInt(4, 9),
    ),
  }),
  arch: () => cacheArch,
  trace({ cache, capacity, ttl, reads }) {
    const { frames, snap } = recorder(asideSource);
    const on = cache === "on";
    let slots: { key: number; expires: number }[] = []; // least recently used first
    const vars: Record<string, number> = { now: 0, hits: 0, db_reads: 0 };
    const view = (active?: number): ArrayState => {
      const values = Array.from({ length: capacity }, (_, i) =>
        slots[i] ? `k${slots[i].key}` : null,
      );
      const i = slots.findIndex((s) => s.key === active);
      return {
        values,
        labels: values.map((_, j) =>
          j === 0 ? "oldest" : j === capacity - 1 ? "newest" : "\u00a0",
        ),
        pointers: {},
        active: i < 0 ? [] : [i],
      };
    };
    const step = (snippet: string, note: string, arch: ArchState, key?: number) =>
      snap(snippet, key === undefined ? vars : { ...vars, key }, note, {
        arch,
        array: on ? view(key) : undefined,
      });

    step("def get", reads.length ? "The cache starts empty." : "Add some keys to read.", {
      status: { client: "active" },
    });
    reads.forEach((key, i) => {
      vars.now = i + 1;
      step(
        "def get",
        `Read key ${key}.`,
        { status: { app: "active" }, hop: ["client", "app"] },
        key,
      );
      if (!on) {
        vars.db_reads += 1;
        step(
          "return db.read",
          "No cache: every read reaches the database.",
          { status: { db: "active" }, hop: ["app", "db"] },
          key,
        );
        return;
      }
      const entry = slots.find((s) => s.key === key);
      step(
        "cache.get",
        "Ask the cache first.",
        { status: { cache: "active" }, hop: ["app", "cache"] },
        key,
      );
      if (entry && vars.now < entry.expires) {
        vars.hits += 1;
        slots = [...slots.filter((s) => s.key !== key), entry];
        step(
          "mark_recent",
          "Hit. Move the key to the newest end.",
          { status: { cache: "hit" } },
          key,
        );
        step(
          "return entry.value",
          "Served without touching the database.",
          { status: { cache: "hit" }, hop: ["app", "client"] },
          key,
        );
        return;
      }
      vars.db_reads += 1;
      step(
        "value = db.read",
        entry ? "The entry expired, so read the database again." : "Miss. Go to the database.",
        { status: { cache: "miss", db: "active" }, hop: ["app", "db"] },
        key,
      );
      if (!entry && slots.length === capacity) {
        const [old, ...rest] = slots;
        slots = rest;
        step(
          "evict_least_recent",
          `The cache is full: drop k${old.key}, unused the longest.`,
          { status: { cache: "miss" } },
          key,
        );
      }
      slots = [...slots.filter((s) => s.key !== key), { key, expires: vars.now + ttl }];
      step(
        "cache[key] = ",
        `Store it until request ${vars.now + ttl}.`,
        { status: { cache: "active" }, hop: ["app", "cache"] },
        key,
      );
      step(
        "return value",
        "Answer the client.",
        { status: { client: "active" }, hop: ["app", "client"] },
        key,
      );
    });
    const rate = reads.length ? Math.round((vars.hits / reads.length) * 100) : 0;
    step(
      "return value",
      `Hit rate ${rate}%: ${vars.db_reads} of ${reads.length} reads reached the database.`,
      {},
    );
    return frames;
  },
});

const writeSource = `def write(key, value):
    cache[key] = value
    if POLICY == "write_through":
        db.write(key, value)
    else:
        dirty.add(key)
    return "ok"

def flush():  # write-back only, runs later
    for key in dirty:
        db.write(key, cache[key])
    dirty.clear()

def on_cache_crash():
    cache.clear()
    dirty.clear()`;

export const writePolicies = defineAlgorithm<{
  policy: string;
  values: number[];
  flushEvery: number;
  crashAfter: number;
}>({
  id: "hld-write-policy",
  title: "Write-through vs write-back",
  blurb: "Write one key several times. Count database writes, and see what a cache crash costs.",
  source: writeSource,
  fields: [
    {
      key: "policy",
      label: "Policy",
      kind: "choice",
      options: [
        { value: "write_back", label: "Write-back" },
        { value: "write_through", label: "Write-through" },
      ],
    },
    { key: "values", label: "Values written", kind: "numbers", maxLen: 8, min: 0, max: 999 },
    { key: "flushEvery", label: "Flush every N writes", kind: "number", min: 1, max: 8 },
    { key: "crashAfter", label: "Crash after write (0 = never)", kind: "number", min: 0, max: 8 },
  ],
  defaultInput: {
    policy: "write_back",
    values: [10, 20, 30, 40, 50],
    flushEvery: 3,
    crashAfter: 5,
  },
  arch: () => cacheArch,
  trace({ policy, values, flushEvery, crashAfter }) {
    const { frames, snap } = recorder(writeSource);
    const through = policy === "write_through";
    let cached: number | null = null;
    let stored: number | null = null;
    let dirty = false;
    const vars: Record<string, number | null> = { db_writes: 0, lost_writes: 0 };
    let pending = 0; // acknowledged writes not yet in the database
    const step = (snippet: string, note: string, arch: ArchState) =>
      snap(snippet, vars, note, {
        arch: {
          ...arch,
          notes: {
            cache: `key = ${cached ?? "—"}${dirty ? " (dirty)" : ""}`,
            db: `key = ${stored ?? "—"}`,
          },
        },
      });

    step("def write", values.length ? "Nothing written yet." : "Add some values to write.", {});
    for (let i = 0; i < values.length; i++) {
      cached = values[i];
      step("cache[key] = value", `Write ${i + 1}: the cache takes the new value.`, {
        status: { cache: "active" },
        hop: ["app", "cache"],
      });
      if (through) {
        stored = cached;
        vars.db_writes! += 1;
        step(
          "        db.write(key, value)",
          "Write-through: the database is updated before we answer.",
          { status: { db: "active" }, hop: ["app", "db"] },
        );
      } else {
        dirty = true;
        pending += 1;
        step("dirty.add", "Write-back: just mark it. The database is now behind.", {
          status: { cache: "miss" },
        });
      }
      step('return "ok"', "The client is told the write succeeded.", {
        status: { client: "hit" },
        hop: ["app", "client"],
      });
      if (!through && (i + 1) % flushEvery === 0) {
        stored = cached;
        dirty = false;
        pending = 0;
        vars.db_writes! += 1;
        step(
          "db.write(key, cache[key])",
          "Flush: many cache writes collapse into one database write.",
          { status: { db: "active" }, hop: ["cache", "db"] },
        );
      }
      if (crashAfter === i + 1) {
        vars.lost_writes = pending;
        cached = null;
        dirty = false;
        step(
          "cache.clear()",
          pending
            ? `The cache dies with ${pending} acknowledged write(s) never saved.`
            : "The cache dies, but the database already has everything.",
          { status: { cache: "down" } },
        );
        break;
      }
    }
    step(
      "def flush",
      `${vars.db_writes} database write(s), ${vars.lost_writes} acknowledged write(s) lost.`,
      {},
    );
    return frames;
  },
});
