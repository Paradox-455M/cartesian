import { defineAlgorithm, type ArchInput, type ArchState } from "../../engine/types";
import { recorder } from "./recorder";

const replicaArch: ArchInput = {
  nodes: [
    { id: "app", label: "App server", x: 13, y: 26, kind: "client" },
    { id: "primary", label: "Primary", x: 72, y: 9, kind: "store" },
    { id: "replica", label: "Replica", x: 72, y: 43, kind: "store" },
  ],
  links: [
    ["app", "primary"],
    ["app", "replica"],
    ["primary", "replica"],
  ],
};

const lagSource = `def write(value):
    primary.apply(value)
    if MODE == "sync":
        replica.apply(value)
    return "ok"

def replicate():  # async: runs a little later
    replica.apply(primary.log)

def read():
    node = primary if READ_FROM == "primary" else replica
    return node.value`;

export const replicationLag = defineAlgorithm<{
  mode: string;
  readFrom: string;
  lag: number;
  reads: number;
}>({
  id: "hld-lag",
  title: "Replication lag",
  blurb:
    "Write a value, then read it straight back. A replica that is behind still answers with the old one.",
  source: lagSource,
  fields: [
    {
      key: "mode",
      label: "Replication",
      kind: "choice",
      options: [
        { value: "async", label: "Asynchronous" },
        { value: "sync", label: "Synchronous" },
      ],
    },
    {
      key: "readFrom",
      label: "Read from",
      kind: "choice",
      options: [
        { value: "replica", label: "Replica" },
        { value: "primary", label: "Primary" },
      ],
    },
    { key: "lag", label: "Lag (reads)", kind: "number", min: 0, max: 8 },
    { key: "reads", label: "Reads after the write", kind: "number", min: 1, max: 8 },
  ],
  defaultInput: { mode: "async", readFrom: "replica", lag: 2, reads: 4 },
  arch: () => replicaArch,
  trace({ mode, readFrom, lag, reads }) {
    const { frames, snap } = recorder(lagSource);
    const sync = mode === "sync";
    let primary = "old";
    let replica = "old";
    const vars = { read: 0, stale_reads: 0, result: "-" };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, {
        arch: { ...arch, notes: { primary: primary, replica: replica } },
      });

    step("def write", "Both copies start with the old value.");
    primary = "new";
    step("primary.apply", "The primary takes the write.", {
      status: { primary: "active" },
      hop: ["app", "primary"],
    });
    if (sync) {
      replica = "new";
      step("        replica.apply(value)", "Synchronous: wait for the replica before answering.", {
        status: { replica: "active" },
        hop: ["primary", "replica"],
      });
    }
    step('return "ok"', "The client is told the write succeeded.", { status: { app: "hit" } });
    for (let r = 1; r <= reads; r++) {
      vars.read = r;
      if (replica !== primary && r > lag) {
        replica = primary;
        step("replica.apply(primary.log)", "The change finally reaches the replica.", {
          status: { replica: "active" },
          hop: ["primary", "replica"],
        });
      }
      const node = readFrom === "primary" ? "primary" : "replica";
      step("node = primary if", `Read ${r} goes to the ${node}.`, {
        status: { [node]: "active" },
        hop: ["app", node],
      });
      const value = node === "primary" ? primary : replica;
      vars.result = value;
      if (value !== primary) vars.stale_reads += 1;
      step(
        "return node.value",
        value === primary ? "Up to date." : "Stale: the user does not see their own write.",
        { status: { [node]: value === primary ? "hit" : "miss" }, hop: [node, "app"] },
      );
    }
    return frames;
  },
});

const failoverSource = `def write(value):
    primary.log.append(value)
    if MODE == "sync":
        replica.log.append(value)
    acknowledge(value)

def ship_log():  # async: trails behind by LAG writes
    replica.log = primary.log[:len(primary.log) - LAG]

def failover():
    replica.promote()`;

export const failover = defineAlgorithm<{ mode: string; writes: number; lag: number }>({
  id: "hld-failover",
  title: "Failing over to a replica",
  blurb: "The primary dies. Whatever the replica had not received is missing from the new primary.",
  source: failoverSource,
  fields: [
    {
      key: "mode",
      label: "Replication",
      kind: "choice",
      options: [
        { value: "async", label: "Asynchronous" },
        { value: "sync", label: "Synchronous" },
      ],
    },
    { key: "writes", label: "Writes before the crash", kind: "number", min: 1, max: 8 },
    { key: "lag", label: "Replica trails by", kind: "number", min: 0, max: 5 },
  ],
  defaultInput: { mode: "async", writes: 5, lag: 2 },
  arch: () => replicaArch,
  trace({ mode, writes, lag }) {
    const { frames, snap } = recorder(failoverSource);
    const sync = mode === "sync";
    let onPrimary = 0;
    let onReplica = 0;
    const vars = { acknowledged: 0, lost: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, {
        arch: { ...arch, notes: { primary: `${onPrimary} rows`, replica: `${onReplica} rows` } },
      });

    step("def write", "Each write is one row.");
    for (let w = 1; w <= writes; w++) {
      onPrimary = w;
      step("primary.log.append", `Write ${w} lands on the primary.`, {
        status: { primary: "active" },
        hop: ["app", "primary"],
      });
      if (sync) {
        onReplica = w;
        step("replica.log.append", "The replica stores it before the client hears back.", {
          status: { replica: "active" },
          hop: ["primary", "replica"],
        });
      }
      vars.acknowledged = w;
      step("acknowledge(value)", `The client is told write ${w} is safe.`, {
        status: { app: "hit" },
        hop: ["primary", "app"],
      });
      if (!sync && w - lag > onReplica) {
        onReplica = w - lag;
        step("replica.log = primary.log", `The log ships: the replica now has ${onReplica}.`, {
          status: { replica: "active" },
          hop: ["primary", "replica"],
        });
      }
    }
    vars.lost = vars.acknowledged - onReplica;
    step("def failover", "The primary's machine dies.", { status: { primary: "down" } });
    step(
      "replica.promote",
      vars.lost
        ? `The replica takes over without ${vars.lost} acknowledged write(s).`
        : "The replica takes over with every acknowledged write.",
      { status: { primary: "down", replica: vars.lost ? "miss" : "hit" }, hop: ["app", "replica"] },
    );
    return frames;
  },
});
