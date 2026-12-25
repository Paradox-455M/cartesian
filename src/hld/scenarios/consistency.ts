import {
  defineAlgorithm,
  type ArchInput,
  type ArchState,
  type NodeStatus,
} from "../../engine/types";
import { recorder } from "./recorder";

const pairArch: ArchInput = {
  nodes: [
    { id: "ca", label: "Client A", x: 11, y: 10, kind: "client" },
    { id: "n1", label: "Node 1", x: 38, y: 30, kind: "store" },
    { id: "n2", label: "Node 2", x: 68, y: 30, kind: "store" },
    { id: "cb", label: "Client B", x: 89, y: 10, kind: "client" },
  ],
  links: [
    ["ca", "n1"],
    ["n1", "n2"],
    ["cb", "n2"],
  ],
};

const partitionSource = `def write(node, value):
    if node.can_reach(peer):
        node.value = peer.value = value
        return "ok"
    if MODE == "CP":
        return "unavailable"  # refuse write
    node.value = value
    return "ok, this side only"

def read(node):
    if MODE == "CP" and not node.can_reach(peer):
        return "unavailable"  # refuse read
    return node.value

def heal():
    a.value = b.value = latest(a, b)  # last write wins`;

export const partition = defineAlgorithm<{ mode: string; network: string }>({
  id: "hld-partition",
  title: "A network partition",
  blurb:
    "Two copies lose contact. Refuse requests to stay consistent, or answer anyway and reconcile later.",
  source: partitionSource,
  fields: [
    {
      key: "mode",
      label: "When partitioned",
      kind: "choice",
      options: [
        { value: "AP", label: "Stay available (AP)" },
        { value: "CP", label: "Stay consistent (CP)" },
      ],
    },
    {
      key: "network",
      label: "Network",
      kind: "choice",
      options: [
        { value: "split", label: "Split" },
        { value: "ok", label: "Healthy" },
      ],
    },
  ],
  defaultInput: { mode: "AP", network: "split" },
  // The cut link is left out, so a split is visible in the diagram.
  arch: ({ network }) =>
    network === "split"
      ? { ...pairArch, links: pairArch.links.filter(([from]) => from !== "n1") }
      : pairArch,
  trace({ mode, network }) {
    const { frames, snap } = recorder(partitionSource);
    const split = network === "split";
    const cp = mode === "CP";
    const value = { n1: "v0", n2: "v0" };
    const vars = { rejected: 0, stale_reads: 0, lost_writes: 0 };
    let newest = "v0";
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, { arch: { ...arch, notes: { n1: value.n1, n2: value.n2 } } });

    const write = (node: "n1" | "n2", client: "ca" | "cb", v: string) => {
      step(
        "if node.can_reach(peer)",
        `${client === "ca" ? "A" : "B"} writes ${v} to ${node === "n1" ? "node 1" : "node 2"}.`,
        { status: { [client]: "active" }, hop: [client, node] },
      );
      if (!split) {
        value.n1 = value.n2 = newest = v;
        step("peer.value = value", "Both copies are updated together.", {
          status: { n1: "active", n2: "active" },
          hop: node === "n1" ? ["n1", "n2"] : ["n2", "n1"],
        });
        return;
      }
      if (cp) {
        vars.rejected += 1;
        step("# refuse write", "It cannot reach its peer, so it refuses. Nothing diverges.", {
          status: { [node]: "miss" },
          hop: [node, client],
        });
        return;
      }
      if (value.n1 !== value.n2) vars.lost_writes += 1;
      value[node] = newest = v;
      step('return "ok, this side only"', "Accept it locally. The copies now disagree.", {
        status: { [node]: "miss" },
        hop: [node, client],
      });
    };
    const read = (node: "n1" | "n2", client: "ca" | "cb") => {
      step(
        "def read",
        `${client === "ca" ? "A" : "B"} reads from ${node === "n1" ? "node 1" : "node 2"}.`,
        { status: { [client]: "active" }, hop: [client, node] },
      );
      if (cp && split) {
        vars.rejected += 1;
        step("# refuse read", "Cannot confirm it is current, so it refuses.", {
          status: { [node]: "miss" },
          hop: [node, client],
        });
        return;
      }
      const stale = value[node] !== newest;
      if (stale) vars.stale_reads += 1;
      step(
        "    return node.value",
        stale
          ? `Answers ${value[node]}, although ${newest} has been written.`
          : `Answers ${value[node]}.`,
        { status: { [node]: stale ? "miss" : "hit" }, hop: [node, client] },
      );
    };

    step(
      "def write",
      split
        ? "The link between the nodes is cut. Both still reach their own clients."
        : "The nodes can talk to each other.",
    );
    write("n1", "ca", "v1");
    read("n2", "cb");
    write("n2", "cb", "v2");
    read("n1", "ca");
    if (split) {
      value.n1 = value.n2 = newest;
      step(
        "latest(a, b)",
        vars.lost_writes
          ? `The link returns. ${newest} wins and A's write is silently discarded.`
          : "The link returns and the copies are still identical.",
        { status: { n1: "hit", n2: "hit" }, hop: ["n1", "n2"] },
      );
    }
    return frames;
  },
});

const IDS = ["r1", "r2", "r3", "r4", "r5"];

function quorumArch(n: number): ArchInput {
  const replicas = IDS.slice(0, n).map((id, i) => ({
    id,
    label: `Replica ${i + 1}`,
    x: 82,
    y: 7 + i * 15,
    kind: "store" as const,
  }));
  return {
    nodes: [
      { id: "client", label: "Client", x: 18, y: 7 + ((n - 1) * 15) / 2, kind: "client" },
      ...replicas,
    ],
    links: replicas.map((r): [string, string] => ["client", r.id]),
  };
}

const quorumSource = `def write(value):
    if len(alive) < W:
        return "write failed"
    for replica in alive[:W]:
        replica.store(value)
    return "ok"

def read():
    if len(alive) < R:
        return "read failed"
    answers = [r.fetch() for r in alive[-R:]]
    return newest(answers)`;

export const quorum = defineAlgorithm<{ n: number; w: number; r: number; down: number }>({
  id: "hld-quorum",
  title: "Read and write quorums",
  blurb:
    "A write is stored on W replicas and a read asks R. This trace picks them as far apart as it can.",
  source: quorumSource,
  fields: [
    { key: "n", label: "Replicas (N)", kind: "number", min: 3, max: 5 },
    { key: "w", label: "Write acks (W)", kind: "number", min: 1, max: 5 },
    { key: "r", label: "Read asks (R)", kind: "number", min: 1, max: 5 },
    { key: "down", label: "Replicas down", kind: "number", min: 0, max: 4 },
  ],
  defaultInput: { n: 3, w: 1, r: 1, down: 0 },
  arch: ({ n }) => quorumArch(n),
  trace({ n, w, r, down }) {
    const { frames, snap } = recorder(quorumSource);
    const W = Math.min(w, n);
    const R = Math.min(r, n);
    const ids = IDS.slice(0, n);
    const alive = ids.slice(0, Math.max(0, n - down));
    const held: Record<string, string> = Object.fromEntries(ids.map((id) => [id, "v1"]));
    const vars: Record<string, number | string> = { N: n, W, R, alive: alive.length, result: "-" };
    const step = (
      snippet: string,
      note: string,
      status: Record<string, NodeStatus> = {},
      hop?: [string, string],
    ) => {
      const off = Object.fromEntries(
        ids.filter((id) => !alive.includes(id)).map((id): [string, NodeStatus] => [id, "down"]),
      );
      snap(snippet, vars, note, {
        arch: { status: { ...off, ...status }, hop, notes: { ...held } },
      });
    };

    step("def write", `Every replica holds v1. W + R = ${W + R}, N = ${n}.`);
    if (alive.length < W) {
      vars.result = "write failed";
      step('return "write failed"', `Only ${alive.length} replica(s) are up; ${W} are needed.`, {
        client: "miss",
      });
      return frames;
    }
    for (const id of alive.slice(0, W)) {
      held[id] = "v2";
      step("replica.store", `${id.replace("r", "Replica ")} stores v2.`, { [id]: "active" }, [
        "client",
        id,
      ]);
    }
    step('return "ok"', "Enough acknowledgements: the write succeeds.", { client: "hit" });
    if (alive.length < R) {
      vars.result = "read failed";
      step('return "read failed"', `Only ${alive.length} replica(s) are up; ${R} are needed.`, {
        client: "miss",
      });
      return frames;
    }
    const asked = alive.slice(-R);
    for (const id of asked)
      step(
        "answers = [",
        `${id.replace("r", "Replica ")} answers ${held[id]}.`,
        { [id]: held[id] === "v2" ? "hit" : "miss" },
        [id, "client"],
      );
    const result = asked.some((id) => held[id] === "v2") ? "v2" : "v1";
    vars.result = result;
    const why =
      result === "v1"
        ? "Stale: no replica asked had seen the write."
        : W + R > n
          ? "Current, and guaranteed: the two sets must overlap."
          : "Current this time, but not guaranteed.";
    step("return newest", why, { client: result === "v2" ? "hit" : "miss" });
    return frames;
  },
});
