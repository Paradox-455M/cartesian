import {
  defineAlgorithm,
  type ArchInput,
  type ArchState,
  type NodeStatus,
} from "../../engine/types";
import { recorder } from "./recorder";

/** Five fixed positions; a smaller cluster uses the first ones. */
const PLACES = [
  [50, 8],
  [80, 24],
  [68, 48],
  [32, 48],
  [20, 24],
];

function clusterArch(size: number): ArchInput {
  const nodes = PLACES.slice(0, size).map(([x, y], i) => ({
    id: `n${i}`,
    label: `Node ${i + 1}`,
    x,
    y,
  }));
  return {
    nodes,
    links: nodes.flatMap((a, i) => nodes.slice(i + 1).map((b): [string, string] => [a.id, b.id])),
  };
}

const electionSource = `def on_election_timeout(node):
    node.term += 1
    votes = 1  # votes for itself
    for peer in peers:
        if peer.alive and peer.grants_vote(node.term):
            votes += 1
    if votes > len(cluster) // 2:
        node.role = "leader"
    else:
        node.role = "follower"  # no majority`;

export const election = defineAlgorithm<{ size: number; down: number }>({
  id: "hld-election",
  title: "Electing a leader",
  blurb:
    "The leader, node 1, has died. Node 2 stands for election and needs a majority of the whole cluster.",
  source: electionSource,
  fields: [
    { key: "size", label: "Cluster size", kind: "number", min: 3, max: 5 },
    { key: "down", label: "Nodes down", kind: "number", min: 1, max: 4 },
  ],
  defaultInput: { size: 5, down: 2 },
  arch: ({ size }) => clusterArch(size),
  trace({ size, down }) {
    const { frames, snap } = recorder(electionSource);
    const dead = Math.min(down, size - 1); // node 2 stays up to stand
    const deadIds = ["n0", ...Array.from({ length: dead - 1 }, (_, i) => `n${size - 1 - i}`)];
    const vars: Record<string, number | string> = {
      term: 1,
      votes: 0,
      majority: Math.floor(size / 2) + 1,
      role: "follower",
    };
    const step = (
      snippet: string,
      note: string,
      status: Record<string, NodeStatus> = {},
      hop?: [string, string],
    ) =>
      snap(snippet, vars, note, {
        arch: {
          status: { ...Object.fromEntries(deadIds.map((id) => [id, "down" as const])), ...status },
          hop,
        },
      });

    step("def on_election_timeout", "Node 2 has heard nothing from the leader for too long.", {
      n1: "active",
    });
    vars.term = 2;
    vars.role = "candidate";
    step("node.term += 1", "Start a new term, so old messages can be recognised.", {
      n1: "active",
    });
    vars.votes = 1;
    step("votes = 1", "It votes for itself.", { n1: "hit" });
    for (let i = 0; i < size; i++) {
      const id = `n${i}`;
      if (i === 1) continue;
      if (deadIds.includes(id)) {
        step("if peer.alive", `Node ${i + 1} does not answer.`, {}, ["n1", id]);
      } else {
        vars.votes = (vars.votes as number) + 1;
        step("votes += 1", `Node ${i + 1} grants its vote.`, { [id]: "hit" }, [id, "n1"]);
      }
    }
    if ((vars.votes as number) > size / 2) {
      vars.role = "leader";
      step(
        'node.role = "leader"',
        `${vars.votes} of ${size} votes: a majority. Only one candidate per term can get this.`,
        { n1: "hit" },
      );
    } else {
      vars.role = "follower";
      step(
        "# no majority",
        `Only ${vars.votes} of ${size}. No leader, so no writes are accepted until more nodes return.`,
        { n1: "miss" },
      );
    }
    return frames;
  },
});

const lockArch: ArchInput = {
  nodes: [
    { id: "a", label: "Worker A", x: 14, y: 9 },
    { id: "b", label: "Worker B", x: 14, y: 45 },
    { id: "lock", label: "Lock service", x: 50, y: 27 },
    { id: "store", label: "Storage", x: 86, y: 27, kind: "store" },
  ],
  links: [
    ["a", "lock"],
    ["b", "lock"],
    ["a", "store"],
    ["b", "store"],
  ],
};

const lockSource = `def worker(name):
    token = lock.acquire(lease=10)
    do_slow_work()
    storage.write(data, token)

def write(data, token):
    if FENCING and token < highest_token:
        raise StaleHolder
    highest_token = token
    save(data)`;

export const fencing = defineAlgorithm<{ pause: string; fencing: string }>({
  id: "hld-fencing",
  title: "Leases and fencing tokens",
  blurb:
    "A worker pauses for longer than its lease. Someone else takes the lock, then the first worker wakes up.",
  source: lockSource,
  fields: [
    {
      key: "pause",
      label: "Worker A",
      kind: "choice",
      options: [
        { value: "long", label: "Pauses past its lease" },
        { value: "none", label: "Finishes in time" },
      ],
    },
    {
      key: "fencing",
      label: "Fencing tokens",
      kind: "choice",
      options: [
        { value: "off", label: "Not checked" },
        { value: "on", label: "Checked" },
      ],
    },
  ],
  defaultInput: { pause: "long", fencing: "off" },
  arch: () => lockArch,
  trace({ pause, fencing }) {
    const { frames, snap } = recorder(lockSource);
    let holder = "nobody";
    let written = "empty";
    const vars = { highest_token: 0, stale_writes: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, {
        arch: { ...arch, notes: { lock: `held by ${holder}`, store: written } },
      });
    const acquire = (id: "a" | "b", token: number) => {
      holder = id.toUpperCase();
      step("lock.acquire", `${holder} gets the lock with token ${token}.`, {
        status: { [id]: "active" },
        hop: [id, "lock"],
      });
    };
    const write = (id: "a" | "b", token: number) => {
      const name = id.toUpperCase();
      step("storage.write", `${name} writes with token ${token}.`, {
        status: { [id]: "active" },
        hop: [id, "store"],
      });
      if (fencing === "on" && token < vars.highest_token) {
        step("raise StaleHolder", `Storage has already seen token ${vars.highest_token}: reject.`, {
          status: { store: "hit", [id]: "miss" },
        });
        return;
      }
      if (token < vars.highest_token) vars.stale_writes += 1;
      vars.highest_token = Math.max(vars.highest_token, token);
      written = `written by ${name}`;
      step(
        "save(data)",
        vars.stale_writes ? `${name}'s old work overwrites newer data.` : "Saved.",
        { status: { store: vars.stale_writes ? "miss" : "hit" } },
      );
    };

    step("def worker", "Only the lock holder is supposed to write.");
    acquire("a", 33);
    if (pause === "long") {
      holder = "nobody";
      step("do_slow_work", "A freezes. Its 10 second lease expires without it knowing.", {
        status: { a: "down" },
      });
      acquire("b", 34);
      write("b", 34);
      step("do_slow_work", "A wakes up, still believing it holds the lock.", {
        status: { a: "active" },
      });
      write("a", 33);
    } else {
      step("do_slow_work", "A finishes well inside its lease.", { status: { a: "active" } });
      write("a", 33);
      acquire("b", 34);
      write("b", 34);
    }
    step(
      "def worker",
      vars.stale_writes ? "A lock with a lease was not enough." : "No stale write got through.",
      { status: { store: vars.stale_writes ? "miss" : "hit" } },
    );
    return frames;
  },
});
