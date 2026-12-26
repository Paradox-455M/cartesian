import { describe, expect, it } from "vitest";
import type { Algorithm, Field, Frame } from "../engine/types";
import { parseHash, hrefFor } from "../hooks/useRoute";
import { dsa } from "../tracks/dsa";
import { hld } from "../tracks/hld";
import { OPEN } from "../tracks/counts";
import { itemsFor, uniqueItems } from "../tracks/types";
import { hldChapters, OPEN_CHAPTERS } from "./chapters";
import { hldLessons } from "./lessons";
import { mermaidLiveUrl, toMermaid } from "./mermaid";
import { deepDives } from "./deepDives";
import { questions } from "./questions";
import { solutions } from "./solutions";
import { scenarioById, scenarios } from "./scenarios";

/** Boundary values for a field: every option, or the extremes of its range. */
function extremes(f: Field): unknown[] {
  if (f.kind === "choice") return f.options.map((o) => o.value);
  if (f.kind === "number") return [f.min, f.max];
  if (f.kind === "numbers") return [[], [f.min], Array(f.maxLen).fill(f.max)];
  return [""];
}

function check(s: Algorithm, input: any) {
  const frames: Frame[] = s.trace(input);
  const lines = s.source.split("\n").length;
  const arch = s.arch?.(input);
  const ids = new Set(arch?.nodes.map((n) => n.id));
  expect(frames.length).toBeGreaterThan(0);
  for (const f of frames) {
    expect(f.line).toBeGreaterThanOrEqual(1);
    expect(f.line).toBeLessThanOrEqual(lines);
    expect(f.note.length).toBeGreaterThan(0);
    for (const id of [
      ...Object.keys(f.arch?.status ?? {}),
      ...Object.keys(f.arch?.notes ?? {}),
      ...(f.arch?.hop ?? []),
    ])
      expect(ids, `${s.id}: ${id}`).toContain(id);
  }
  return frames;
}

const last = (id: string, input: object) => {
  const s = scenarioById(id)!;
  const frames = check(s, { ...s.defaultInput, ...input });
  return frames[frames.length - 1];
};

describe("scenarios", () => {
  for (const s of scenarios) {
    it(`${s.id}: traces its default and every boundary input`, () => {
      check(s, s.defaultInput);
      // Every combination, since choices and limits interact.
      const inputs = s.fields.reduce<any[]>(
        (acc, f) => acc.flatMap((input) => extremes(f).map((v) => ({ ...input, [f.key]: v }))),
        [s.defaultInput],
      );
      for (const input of inputs) check(s, input);
    });
  }

  it("LRU evicts the key unused the longest", () => {
    const s = scenarioById("hld-cache-aside")!;
    const frames = s.trace({ cache: "on", capacity: 2, ttl: 50, reads: [1, 2, 1, 3] });
    expect(frames[frames.length - 1].array!.values).toEqual(["k1", "k3"]);
    expect(frames[frames.length - 1].vars).toMatchObject({ hits: 1, db_reads: 3 });
  });

  it("an expired entry is read again, and no cache means every read hits the database", () => {
    expect(last("hld-cache-aside", { ttl: 1, reads: [1, 1, 1] }).vars).toMatchObject({
      hits: 0,
      db_reads: 3,
    });
    expect(last("hld-cache-aside", { cache: "off", reads: [1, 1, 1] }).vars).toMatchObject({
      db_reads: 3,
    });
  });

  it("write-back loses unflushed writes; write-through loses none", () => {
    expect(last("hld-write-policy", {}).vars).toEqual({ db_writes: 1, lost_writes: 2 });
    expect(last("hld-write-policy", { policy: "write_through" }).vars).toEqual({
      db_writes: 5,
      lost_writes: 0,
    });
  });

  it("least connections peaks lower than round robin on uneven requests", () => {
    expect(last("hld-balancing", { strategy: "least" }).vars.peak_open).toBeLessThan(
      last("hld-balancing", {}).vars.peak_open as number,
    );
  });

  it("slower detection means more errors", () => {
    const fast = last("hld-health", { interval: 1, threshold: 1 }).vars.errors as number;
    const slow = last("hld-health", { interval: 4, threshold: 2 }).vars.errors as number;
    expect(fast).toBe(0);
    expect(slow).toBeGreaterThan(fast);
  });

  it("a retry charges twice only without an idempotency key", () => {
    expect(last("hld-retry", {}).vars.charges).toBe(1);
    expect(last("hld-retry", { key: "off" }).vars.charges).toBe(2);
  });

  it("only versioned URLs or a purge avoid stale files after a deploy", () => {
    expect(last("hld-cdn-deploy", {}).vars.stale_responses).toBe(4);
    for (const strategy of ["purge", "versioned"])
      expect(last("hld-cdn-deploy", { strategy }).vars.stale_responses).toBe(0);
  });

  it("each edge misses once while its copy is fresh", () => {
    expect(last("hld-cdn-edge", {}).vars).toMatchObject({ origin_requests: 3, total_ms: 760 });
    expect(last("hld-cdn-edge", { cdn: "off" }).vars).toMatchObject({
      origin_requests: 8,
      total_ms: 1600,
    });
  });

  it("an index finds the same answer while examining fewer rows", () => {
    expect(last("hld-index", {}).vars.rows_examined).toBe(12);
    expect(last("hld-index", { index: "on" }).vars.rows_examined as number).toBeLessThanOrEqual(4);
    const s = scenarioById("hld-index")!;
    for (let target = 1; target <= 99; target++) {
      for (const index of ["on", "off"]) {
        const frames = s.trace({ ...s.defaultInput, index, target });
        const found = frames.some((f) => f.array?.found?.length);
        expect(found, `${index} ${target}`).toBe(s.defaultInput.ids.includes(target));
      }
    }
  });

  it("only unprotected read-then-write loses a deposit", () => {
    expect(last("hld-lost-update", {}).vars.balance).toBe(130);
    for (const mode of ["lock", "atomic"])
      expect(last("hld-lost-update", { mode }).vars.balance).toBe(180);
  });

  it("highlights the code path of the chosen protection", () => {
    const s = scenarioById("hld-lost-update")!;
    const lines = s.source.split("\n");
    for (const [mode, fn] of [
      ["none", "def deposit("],
      ["lock", "def deposit_locked("],
      ["atomic", "def deposit_atomic("],
    ]) {
      const start = lines.findIndex((l) => l.startsWith(fn)) + 1;
      const next = lines.findIndex((l, i) => i >= start && l.startsWith("def "));
      const end = next < 0 ? lines.length : next;
      for (const f of s.trace({ ...s.defaultInput, mode })) {
        expect(f.line, `${mode}: ${f.note}`).toBeGreaterThanOrEqual(start);
        expect(f.line, `${mode}: ${f.note}`).toBeLessThanOrEqual(end);
      }
    }
  });

  it("stale reads come only from a lagging asynchronous replica", () => {
    expect(last("hld-lag", {}).vars.stale_reads).toBe(2);
    expect(last("hld-lag", { readFrom: "primary" }).vars.stale_reads).toBe(0);
    expect(last("hld-lag", { mode: "sync" }).vars.stale_reads).toBe(0);
  });

  it("failover loses exactly what the replica had not received", () => {
    expect(last("hld-failover", {}).vars).toEqual({ acknowledged: 5, lost: 2 });
    expect(last("hld-failover", { writes: 1, lag: 5 }).vars).toEqual({ acknowledged: 1, lost: 1 });
    expect(last("hld-failover", { mode: "sync" }).vars.lost).toBe(0);
  });

  it("range sharding piles up sequential keys and hashing spreads them", () => {
    expect(last("hld-shard-route", {}).vars.busiest).toBe(12);
    expect(last("hld-shard-route", { strategy: "hash" }).vars.busiest as number).toBeLessThan(6);
  });

  it("modulo resharding moves most keys, and none when the count is unchanged", () => {
    expect(last("hld-reshard", {}).vars.moved).toBe(16);
    expect(last("hld-reshard", { next: 4 }).vars.moved).toBe(0);
  });

  it("the ring moves only the keys the changed server owns, fewer than modulo", () => {
    for (const change of ["add", "remove"])
      for (const servers of [2, 3, 4]) {
        const v = last("hld-ring", { change, servers }).vars as Record<string, number>;
        expect(v.moved).toBeGreaterThan(0);
        expect(v.moved).toBeLessThan(v.mod_would_move);
      }
  });

  it("virtual nodes narrow the spread between servers", () => {
    for (const servers of [2, 3, 4]) {
      const s = (vnodes: number) => {
        const v = last("hld-vnodes", { servers, vnodes }).vars as Record<string, number>;
        return v.largest_pct - v.smallest_pct;
      };
      expect(s(30)).toBeLessThan(s(4));
      expect(s(4)).toBeLessThan(s(1));
    }
  });

  it("AP loses a write across a partition; CP rejects instead", () => {
    expect(last("hld-partition", {}).vars).toEqual({ rejected: 0, stale_reads: 2, lost_writes: 1 });
    expect(last("hld-partition", { mode: "CP" }).vars).toEqual({
      rejected: 4,
      stale_reads: 0,
      lost_writes: 0,
    });
    expect(last("hld-partition", { network: "ok" }).vars).toEqual({
      rejected: 0,
      stale_reads: 0,
      lost_writes: 0,
    });
  });

  it("overlapping quorums never read a stale value", () => {
    const s = scenarioById("hld-quorum")!;
    for (let n = 3; n <= 5; n++)
      for (let w = 1; w <= n; w++)
        for (let r = 1; r <= n; r++)
          for (let down = 0; down < 5; down++) {
            const frames = s.trace({ n, w, r, down });
            if (w + r > n) expect(frames[frames.length - 1].vars.result).not.toBe("v1");
          }
    expect(last("hld-quorum", {}).vars.result).toBe("v1");
  });

  it("a queue processes or rejects every message", () => {
    const v = last("hld-burst", {}).vars as Record<string, number>;
    expect(v.done + v.rejected).toBe(15);
    expect(v.depth).toBe(0);
    expect(v.rejected).toBeGreaterThan(0);
  });

  it("ack order decides between duplicates and loss", () => {
    expect(last("hld-delivery", {}).vars).toEqual({ charges: 4, duplicates: 1, lost: 0 });
    expect(last("hld-delivery", { dedupe: "on" }).vars).toEqual({
      charges: 3,
      duplicates: 0,
      lost: 0,
    });
    expect(last("hld-delivery", { ack: "before" }).vars).toEqual({
      charges: 2,
      duplicates: 0,
      lost: 1,
    });
  });

  it("the token bucket never allows more than its size plus refills", () => {
    const v = last("hld-token-bucket", {}).vars as Record<string, number>;
    expect(v.allowed).toBe(13);
    expect(v.rejected).toBe(4);
  });

  it("only the fixed window exceeds the limit around a boundary", () => {
    expect(last("hld-window", {}).vars).toMatchObject({ allowed: 6, most_in_10s: 6 });
    expect(last("hld-window", { method: "sliding" }).vars).toMatchObject({
      allowed: 3,
      most_in_10s: 3,
    });
  });

  it("ids are unique and increasing, and the generator refuses a clock that goes back", () => {
    const s = scenarioById("hld-snowflake")!;
    const frames = s.trace({ ...s.defaultInput, perMs: 2, requests: [6, 6] });
    const ids = frames[frames.length - 1]
      .aux![0].items.map((id) => id.split("-").map(Number))
      .map(([t, , n]) => t * 10 + n);
    expect(ids).toHaveLength(12);
    ids.slice(1).forEach((id, i) => expect(id).toBeGreaterThan(ids[i]));
    expect(last("hld-snowflake", { clock: "back" }).note).toContain("refuse");
  });

  it("id blocks never repeat, even after a crash", () => {
    const s = scenarioById("hld-id-blocks")!;
    const frames = s.trace(s.defaultInput);
    const ids = frames[frames.length - 1].aux![0].items;
    expect(new Set(ids).size).toBe(ids.length);
    expect(frames[frames.length - 1].vars.wasted as number).toBeGreaterThan(0);
  });

  it("parts resend less than a single upload, and both schemes lose data past their limit", () => {
    expect(last("hld-multipart", {}).vars).toMatchObject({ sent_mb: 110, wasted_mb: 10 });
    expect(last("hld-multipart", { mode: "single" }).vars).toMatchObject({
      sent_mb: 190,
      wasted_mb: 90,
    });
    expect(last("hld-durability", {}).note).toContain("rebuild");
    expect(last("hld-durability", { failed: 3 }).note).toContain("lost");
    expect(last("hld-durability", { scheme: "copies" }).note).toContain("enough");
    expect(last("hld-durability", { scheme: "copies", failed: 3 }).note).toContain("lost");
  });

  it("search intersects words and drops a shard that is too slow", () => {
    expect(last("hld-inverted", {}).array!.found).toEqual([0, 1]);
    expect(last("hld-inverted", { query: "red hat" }).vars.matches).toBe(0);
    expect(last("hld-scatter", {}).vars).toEqual({ answered: 2, waited_ms: 200 });
    expect(last("hld-scatter", { slowMs: 100 }).vars).toEqual({ answered: 3, waited_ms: 100 });
  });

  it("pushing needs fewer requests than polling and waits less", () => {
    expect(last("hld-polling", {}).vars).toMatchObject({ requests: 6, empty: 4, total_delay_s: 6 });
    for (const method of ["long", "ws"])
      expect(last("hld-polling", { method }).vars).toMatchObject({ empty: 0, total_delay_s: 0 });
    for (const bob of ["away", "online"])
      expect(last("hld-gateways", { bob }).vars).toEqual({ delivered: 2, waiting: 0 });
  });

  it("elects a leader only with a majority", () => {
    for (let size = 3; size <= 5; size++)
      for (let down = 1; down < size; down++) {
        const role = last("hld-election", { size, down }).vars.role;
        expect(role, `${size}/${down}`).toBe(size - down > size / 2 ? "leader" : "follower");
      }
  });

  it("only an unfenced, paused holder writes stale data", () => {
    expect(last("hld-fencing", {}).vars.stale_writes).toBe(1);
    expect(last("hld-fencing", { fencing: "on" }).vars.stale_writes).toBe(0);
    expect(last("hld-fencing", { pause: "none" }).vars.stale_writes).toBe(0);
  });

  it("a saga undoes exactly the completed steps, and the outbox never drops an event", () => {
    expect(last("hld-saga", {}).vars).toEqual({ completed: 2, undone: 2 });
    expect(last("hld-saga", { fail: "none" }).vars).toEqual({ completed: 4, undone: 0 });
    expect(last("hld-outbox", {}).vars.events).toBe(0);
    expect(last("hld-outbox", { method: "outbox" }).vars.events).toBe(1);
    expect(last("hld-outbox", { method: "outbox", crash: "after-send" }).vars.events).toBe(2);
  });

  it("the breaker fails fast, and only jitter breaks up a retry storm", () => {
    expect(last("hld-breaker", {}).vars).toMatchObject({ state: "closed" });
    expect(last("hld-breaker", {}).vars.failed_fast as number).toBeGreaterThan(0);
    const requests = (strategy: string) =>
      last("hld-backoff", { strategy }).vars.requests as number;
    // Without jitter the clients stay in step: the same requests, only later.
    expect(requests("backoff")).toBe(requests("immediate"));
    expect(last("hld-backoff", { strategy: "backoff" }).vars.tick as number).toBeGreaterThan(
      last("hld-backoff", {}).vars.tick as number,
    );
    expect(requests("jitter")).toBeLessThan(requests("immediate"));
  });

  it("computes percentiles and trace totals", () => {
    expect(last("hld-percentiles", {}).vars).toEqual({ average: 113, p50: 25, p90: 30, p99: 900 });
    expect(last("hld-tracing", {}).vars.elapsed_ms).toBe(240);
    expect(last("hld-tracing", { calls: "parallel" }).vars.elapsed_ms).toBe(220);
  });

  it("does the estimate and latency arithmetic", () => {
    expect(last("hld-traffic", {}).vars).toMatchObject({ writes_per_day: "40M", servers: 71 });
    expect(last("hld-storage", {}).vars).toMatchObject({ total: "18.3 TB", replicated: "54.8 TB" });
    expect(last("hld-request", {}).vars.elapsed_ms).toBe(332);
    expect(last("hld-request", { connection: "reused" }).vars.elapsed_ms).toBe(92);
  });
});

describe("content", () => {
  it("gives every open chapter a lesson, two sessions and at least two questions", () => {
    expect(hldChapters.map((c) => c.n)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(hldLessons.map((l) => l.n)).toEqual(
      Array.from({ length: OPEN_CHAPTERS }, (_, i) => i + 1),
    );
    for (const c of hldChapters) {
      const open = c.n <= OPEN_CHAPTERS;
      expect(c.algorithmIds, c.title).toHaveLength(open ? 2 : 0);
      if (open) expect(itemsFor(hld, c.n).length, c.title).toBeGreaterThanOrEqual(2);
      else expect(itemsFor(hld, c.n), c.title).toHaveLength(0);
      for (const id of c.algorithmIds) expect(scenarioById(id), id).toBeDefined();
      for (const r of c.requires) expect(r).toBeLessThan(c.n);
    }
    expect(hldChapters.flatMap((c) => c.algorithmIds).sort()).toEqual(
      scenarios.map((s) => s.id).sort(),
    );
  });

  it("has complete lessons", () => {
    for (const l of hldLessons) {
      expect(l.sections.length).toBeGreaterThanOrEqual(3);
      expect(l.costs.length).toBeGreaterThanOrEqual(2);
      expect(l.pitfalls.length).toBeGreaterThanOrEqual(2);
      expect(l.sources.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("has complete questions with https sources", () => {
    expect(new Set(questions.map((q) => q.slug)).size).toBe(questions.length);
    for (const q of questions) {
      for (const part of [
        q.functional,
        q.nonFunctional,
        q.estimates,
        q.api,
        q.design,
        q.tradeoffs,
        q.followUps,
        q.sources,
      ])
        expect(part.length, q.slug).toBeGreaterThan(0);
      for (const s of q.sources) expect(s.url).toMatch(/^https:\/\//);
    }
    for (const l of hldLessons) for (const s of l.sources) expect(s.url).toMatch(/^https:\/\//);
  });

  it("has route limits that match the chapter data", () => {
    expect(OPEN.dsa).toBe(dsa.chapters.length);
    expect(OPEN.hld).toBe(hld.chapters.length);
  });

  it("has brief solutions whose diagrams only connect boxes that exist", () => {
    expect(Object.keys(solutions).sort()).toEqual(questions.map((q) => q.slug).sort());
    for (const [slug, s] of Object.entries(solutions)) {
      // Mermaid reads these characters as markdown inside a label.
      for (const text of [
        ...s.groups.flatMap((g) => g.nodes.flatMap((n) => [n.title, n.detail])),
        ...s.edges.map((e) => e[2]),
      ])
        expect(text, slug).toMatch(/^[^*_`"]+$/);
      const ids = s.groups.flatMap((g) => g.nodes.map((n) => n.id));
      expect(new Set(ids).size, slug).toBe(ids.length);
      for (const id of ids)
        expect(id, slug).toMatch(
          /^(?!(end|graph|flowchart|subgraph|class|classDef|click|style|linkStyle|default|direction)$)[a-z]+$/,
        );
      for (const [from, to] of s.edges)
        expect(ids, `${slug}: ${from} > ${to}`).toEqual(expect.arrayContaining([from, to]));
      for (const id of ids)
        expect(
          s.edges.some((e) => e[0] === id || e[1] === id),
          `${slug}: ${id} is unconnected`,
        ).toBe(true);
      expect(s.groups.length, slug).toBeGreaterThanOrEqual(2);
      expect(s.flow.length, slug).toBeGreaterThanOrEqual(4);
      expect(s.overview, slug).not.toBe("");
    }
  });

  it("puts the diagram source in the Mermaid link", () => {
    const code = toMermaid(solutions["news-feed"]);
    const state = mermaidLiveUrl(code).split("#base64:")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(state), (c) => c.charCodeAt(0));
    expect(JSON.parse(new TextDecoder().decode(bytes)).code).toBe(code);
  });

  it("has depth for every lesson and question up to the chapter reached so far", () => {
    const DEPTH_DONE = 20;
    for (const l of hldLessons.filter((x) => x.n <= DEPTH_DONE)) {
      const d = l.deepDive!;
      expect(d.how.length, `lesson ${l.n}`).toBeGreaterThanOrEqual(4);
      expect(d.compare.rows.length).toBeGreaterThanOrEqual(3);
      expect(d.interview.length).toBeGreaterThanOrEqual(3);
    }
    for (const q of questions.filter((x) => x.chapter <= DEPTH_DONE))
      expect(deepDives[q.slug]?.dives.length, q.slug).toBeGreaterThanOrEqual(2);
    for (const slug of Object.keys(deepDives)) expect(questions.map((q) => q.slug)).toContain(slug);
  });

  it("keeps progress keys separate between tracks", () => {
    const dsaKeys = new Set(uniqueItems(dsa).map((p) => p.key));
    for (const p of uniqueItems(hld)) expect(dsaKeys.has(p.key)).toBe(false);
  });
});

describe("routes", () => {
  it("round-trip both tracks", () => {
    for (const hash of [
      "#/",
      "#/practice",
      "#/chapter/22",
      "#/hld",
      "#/hld/practice",
      "#/hld/chapter/20",
      "#/hld/question/news-feed",
    ]) {
      expect(hrefFor(parseHash(hash))).toBe(hash);
    }
  });

  it("sends HLD chapters that do not exist to the roadmap", () => {
    expect(parseHash("#/hld/chapter/21")).toEqual({ track: "hld", page: "roadmap" });
  });
});
