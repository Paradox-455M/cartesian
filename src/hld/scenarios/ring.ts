import {
  defineAlgorithm,
  type ArchInput,
  type ArchState,
  type NodeStatus,
} from "../../engine/types";
import { recorder } from "./recorder";

/** Fixed ring positions in degrees, so adding a server leaves the others where they were. */
const POSITION: Record<string, number> = { A: 30, B: 150, C: 270, D: 90, E: 210 };
const ALL = ["A", "B", "C", "D", "E"];

function ringArch(ids: string[], label: (id: string) => string): ArchInput {
  const sorted = [...ids].sort((a, b) => POSITION[a] - POSITION[b]);
  return {
    nodes: sorted.map((id) => {
      const rad = (POSITION[id] * Math.PI) / 180;
      return { id, label: label(id), x: 50 + 30 * Math.sin(rad), y: 30 - 23 * Math.cos(rad) };
    }),
    links: sorted.map((id, i): [string, string] => [id, sorted[(i + 1) % sorted.length]]),
  };
}

const owner = (point: number, ids: string[]) => {
  const sorted = [...ids].sort((a, b) => POSITION[a] - POSITION[b]);
  return sorted.find((id) => POSITION[id] >= point) ?? sorted[0];
};

const members = (servers: number, change: string) => {
  const before = ALL.slice(0, servers);
  const changed = change === "add" ? ALL[servers] : before[servers - 1];
  const after = change === "add" ? [...before, changed] : before.slice(0, -1);
  return { before, after, changed };
};

const ringSource = `def owner(key):
    point = hash(key) % 360
    for node in ring:  # sorted by position
        if node.point >= point:
            return node
    return ring[0]  # wrap around

def change_membership(keys):
    before = {k: owner(k) for k in keys}
    ring.add_or_remove(server)
    moved = 0
    for key in keys:
        if owner(key) != before[key]:
            moved += 1
    return moved`;

export const hashRing = defineAlgorithm<{ servers: number; change: string; keys: number }>({
  id: "hld-ring",
  title: "Keys on a hash ring",
  blurb:
    "Each key belongs to the first server clockwise from it. Add or remove a server and count the keys that move.",
  source: ringSource,
  fields: [
    { key: "servers", label: "Servers before", kind: "number", min: 2, max: 4 },
    {
      key: "change",
      label: "Change",
      kind: "choice",
      options: [
        { value: "add", label: "Add one" },
        { value: "remove", label: "Remove one" },
      ],
    },
    { key: "keys", label: "Keys", kind: "number", min: 1, max: 14 },
  ],
  defaultInput: { servers: 3, change: "add", keys: 12 },
  arch: ({ servers, change }) => {
    const { before, after } = members(servers, change);
    return ringArch([...new Set([...before, ...after])], (id) => `${id} at ${POSITION[id]}°`);
  },
  trace({ servers, change, keys }) {
    const { frames, snap } = recorder(ringSource);
    const { before, after, changed } = members(servers, change);
    const ids = Array.from({ length: keys }, (_, i) => i + 1);
    const points = ids.map((k) => hashText(`key15-${k}`) % 360);
    const owners = points.map((p) => owner(p, before));
    const vars: Record<string, number> = { moved: 0 };
    let live = before;
    const step = (snippet: string, note: string, active: number[] = [], arch: ArchState = {}) => {
      const absent: Record<string, NodeStatus> =
        change === "add" && live === before
          ? { [changed]: "down" }
          : change === "remove" && live === after
            ? { [changed]: "down" }
            : {};
      snap(snippet, vars, note, {
        arch: {
          ...arch,
          status: { ...absent, ...arch.status },
          notes: Object.fromEntries(
            live.map((id) => [id, `${owners.filter((o) => o === id).length} keys`]),
          ),
        },
        array: { values: [...owners], labels: ids.map((k) => `k${k}`), pointers: {}, active },
      });
    };

    step("def owner", "The cells show which server holds each key.");
    ids.forEach((k, i) => {
      vars.point = points[i];
      step(
        "point = hash(key)",
        `k${k} hashes to ${points[i]}°; clockwise, the next server is ${owners[i]}.`,
        [i],
        { status: { [owners[i]]: "active" } },
      );
    });
    step("before = {k", "Remember where everything was.");
    live = after;
    step(
      "ring.add_or_remove",
      change === "add"
        ? `Server ${changed} joins at ${POSITION[changed]}°.`
        : `Server ${changed} leaves.`,
      [],
      { status: change === "add" ? { [changed]: "hit" } : {} },
    );
    ids.forEach((k, i) => {
      const next = owner(points[i], after);
      if (next === owners[i]) return;
      const from = owners[i];
      owners[i] = next;
      vars.moved += 1;
      step("moved += 1", `k${k} moves from ${from} to ${next}.`, [i], {
        status: { [next]: "active" },
      });
    });
    const hashes = ids.map((k) => hashText(`key15-${k}`));
    const modulo = hashes.filter((h) => h % before.length !== h % after.length).length;
    vars.mod_would_move = modulo;
    step(
      "return moved",
      `The ring moved ${vars.moved} of ${keys} keys. hash % N would have moved ${modulo}.`,
    );
    return frames;
  },
});

/** FNV-1a with a final mix, so "A#1" and "A#2" land far apart. */
function hashText(text: string) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Percentage of the ring owned by each server, given (position, server) points. */
export function shares(points: [number, string][], ids: string[]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  const total: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  sorted.forEach(([p, id], i) => {
    const prev = i ? sorted[i - 1][0] : sorted[sorted.length - 1][0] - 2 ** 32;
    total[id] += p - prev;
  });
  return ids.map((id) => (total[id] / 2 ** 32) * 100);
}

const vnodeSource = `def build_ring(servers, vnodes):
    for i in range(vnodes):
        for server in servers:
            ring.add(hash(f"{server}#{i}"), server)

def share(server):
    return sum(arc.length for arc in ring if arc.owner == server)`;

export const virtualNodes = defineAlgorithm<{ servers: number; vnodes: number }>({
  id: "hld-vnodes",
  title: "Virtual nodes",
  blurb:
    "One point per server leaves uneven arcs. Give each server many points and watch the shares even out.",
  source: vnodeSource,
  fields: [
    { key: "servers", label: "Servers", kind: "number", min: 2, max: 4 },
    { key: "vnodes", label: "Points per server", kind: "number", min: 1, max: 30 },
  ],
  defaultInput: { servers: 3, vnodes: 12 },
  arch: ({ servers }) => ringArch(ALL.slice(0, servers), (id) => `Server ${id}`),
  trace({ servers, vnodes }) {
    const { frames, snap } = recorder(vnodeSource);
    const ids = ALL.slice(0, servers);
    const points: [number, string][] = [];
    const vars: Record<string, number> = { points: 0, largest_pct: 0, smallest_pct: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) => {
      const share = points.length ? shares(points, ids) : ids.map(() => 0);
      if (points.length) {
        vars.largest_pct = Math.round(Math.max(...share));
        vars.smallest_pct = Math.round(Math.min(...share));
      }
      snap(snippet, vars, note, {
        arch,
        array: { values: share.map((s) => `${Math.round(s)}%`), labels: ids, pointers: {} },
      });
    };

    step("def build_ring", `A perfect split would be ${Math.round(100 / servers)}% each.`);
    for (let i = 0; i < vnodes; i++) {
      // Salted so the sample run is typical rather than an unlucky draw.
      for (const id of ids) points.push([hashText(`s349:${id}#${i}`), id]);
      vars.points = points.length;
      step("ring.add", `Point ${i + 1} of ${vnodes} placed for every server.`);
    }
    step(
      "return sum",
      `Largest share ${vars.largest_pct}%, smallest ${vars.smallest_pct}%. More points usually means a tighter spread.`,
    );
    return frames;
  },
});
