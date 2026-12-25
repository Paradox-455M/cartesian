import { defineAlgorithm, type ArchInput, type ArchState } from "../../engine/types";
import { recorder } from "./recorder";

const queueArch: ArchInput = {
  nodes: [
    { id: "producer", label: "Producers", x: 13, y: 24, kind: "client" },
    { id: "queue", label: "Queue", x: 50, y: 24, kind: "queue" },
    { id: "workers", label: "Workers", x: 87, y: 24 },
  ],
  links: [
    ["producer", "queue"],
    ["queue", "workers"],
  ],
};

const bufferSource = `def tick(arrivals):
    for message in arrivals:
        if len(queue) == LIMIT:
            reject(message)
        else:
            queue.append(message)
    for worker in workers:
        if queue:
            worker.process(queue.popleft())`;

export const burstBuffer = defineAlgorithm<{ arrivals: number[]; workers: number; limit: number }>({
  id: "hld-burst",
  title: "Absorbing a burst",
  blurb:
    "Messages arrive unevenly and each worker handles one per tick. The queue holds the difference.",
  source: bufferSource,
  fields: [
    { key: "arrivals", label: "Arrivals per tick", kind: "numbers", maxLen: 8, min: 0, max: 9 },
    { key: "workers", label: "Workers", kind: "number", min: 1, max: 4 },
    { key: "limit", label: "Queue limit", kind: "number", min: 1, max: 20 },
  ],
  defaultInput: { arrivals: [1, 7, 6, 0, 0, 1], workers: 2, limit: 8 },
  arch: () => queueArch,
  trace({ arrivals, workers, limit }) {
    const { frames, snap } = recorder(bufferSource);
    let depth = 0;
    const vars = { tick: 0, depth: 0, peak_depth: 0, done: 0, rejected: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, {
        arch: { ...arch, notes: { queue: `${depth} / ${limit}`, workers: `× ${workers}` } },
      });

    step("def tick", arrivals.length ? "The queue starts empty." : "Add some arrivals to begin.");
    for (let t = 0; t < arrivals.length || depth > 0; t++) {
      vars.tick = t + 1;
      const n = arrivals[t] ?? 0;
      const accepted = Math.min(n, limit - depth);
      if (accepted > 0) {
        depth += accepted;
        vars.depth = depth;
        vars.peak_depth = Math.max(vars.peak_depth, depth);
        step("queue.append", `Tick ${t + 1}: ${accepted} message(s) join the queue.`, {
          status: { queue: "active" },
          hop: ["producer", "queue"],
        });
      }
      if (n > accepted) {
        vars.rejected += n - accepted;
        step(
          "reject(message)",
          `The queue is full: ${n - accepted} rejected, so producers know to slow down.`,
          { status: { queue: "miss" }, hop: ["queue", "producer"] },
        );
      }
      const taken = Math.min(workers, depth);
      if (taken > 0) {
        depth -= taken;
        vars.depth = depth;
        vars.done += taken;
        step("worker.process", `Tick ${t + 1}: workers finish ${taken}; ${depth} still waiting.`, {
          status: { workers: "active" },
          hop: ["queue", "workers"],
        });
      }
    }
    step(
      "for worker in workers",
      `Processed ${vars.done}, rejected ${vars.rejected}, deepest backlog ${vars.peak_depth}.`,
    );
    return frames;
  },
});

const deliveryArch: ArchInput = {
  nodes: [
    { id: "queue", label: "Queue", x: 13, y: 24, kind: "queue" },
    { id: "worker", label: "Consumer", x: 50, y: 24 },
    { id: "db", label: "Charges DB", x: 87, y: 24, kind: "store" },
  ],
  links: [
    ["queue", "worker"],
    ["worker", "db"],
  ],
};

const deliverySource = `def consume(message):
    if ACK == "before":
        queue.ack(message)  # early
    if DEDUPE and message.id in done:
        queue.ack(message)  # duplicate
        return
    charge(message)
    done.add(message.id)  # same transaction as the charge
    if ACK == "after":
        queue.ack(message)  # late`;

export const delivery = defineAlgorithm<{
  ack: string;
  dedupe: string;
  messages: number;
  crashOn: number;
}>({
  id: "hld-delivery",
  title: "Acks, crashes and duplicates",
  blurb:
    "The consumer crashes once while handling a message. When it acknowledges decides what goes wrong.",
  source: deliverySource,
  fields: [
    {
      key: "ack",
      label: "Acknowledge",
      kind: "choice",
      options: [
        { value: "after", label: "After the work" },
        { value: "before", label: "Before the work" },
      ],
    },
    {
      key: "dedupe",
      label: "Deduplicate",
      kind: "choice",
      options: [
        { value: "off", label: "No" },
        { value: "on", label: "Yes" },
      ],
    },
    { key: "messages", label: "Messages", kind: "number", min: 1, max: 5 },
    { key: "crashOn", label: "Crash on message (0 = never)", kind: "number", min: 0, max: 5 },
  ],
  defaultInput: { ack: "after", dedupe: "off", messages: 3, crashOn: 2 },
  arch: () => deliveryArch,
  trace({ ack, dedupe, messages, crashOn }) {
    const { frames, snap } = recorder(deliverySource);
    const pending = Array.from({ length: messages }, (_, i) => i + 1);
    const done = new Set<number>();
    const vars = { charges: 0, duplicates: 0, lost: 0 };
    let crashed = false;
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, {
        arch: {
          ...arch,
          notes: { queue: `${pending.length} unacked`, db: `${vars.charges} charge(s)` },
        },
      });
    const remove = (id: number) => pending.splice(pending.indexOf(id), 1);

    step("def consume", "A message stays in the queue until it is acknowledged.");
    while (pending.length) {
      const id = pending[0];
      const crashNow = !crashed && id === crashOn;
      step("def consume", `Message ${id} is delivered.`, {
        status: { worker: "active" },
        hop: ["queue", "worker"],
      });
      if (ack === "before") {
        remove(id);
        step("# early", "Acknowledge at once: the queue forgets the message.", {
          status: { queue: "active" },
          hop: ["worker", "queue"],
        });
        if (crashNow) {
          crashed = true;
          vars.lost += 1;
          step("charge(message)", `Crash before the work. Message ${id} is gone for good.`, {
            status: { worker: "down" },
          });
          continue;
        }
      }
      if (dedupe === "on" && done.has(id)) {
        remove(id);
        step("# duplicate", `Already done: acknowledge and skip.`, {
          status: { worker: "hit" },
          hop: ["worker", "queue"],
        });
        continue;
      }
      if (done.has(id)) vars.duplicates += 1;
      vars.charges += 1;
      step(
        "charge(message)",
        done.has(id) ? `Message ${id} is charged a second time.` : `Charge for message ${id}.`,
        { status: { db: done.has(id) ? "miss" : "active" }, hop: ["worker", "db"] },
      );
      done.add(id);
      step("done.add", "Record the id together with the charge.", { status: { db: "active" } });
      if (ack === "after") {
        if (crashNow) {
          crashed = true;
          step("# late", "Crash before the ack. The queue will deliver it again.", {
            status: { worker: "down" },
          });
          continue;
        }
        remove(id);
        step("# late", "Acknowledge: the queue can delete it.", {
          status: { queue: "active" },
          hop: ["worker", "queue"],
        });
      }
    }
    step(
      "def consume",
      `${vars.charges} charge(s) for ${messages} message(s): ${vars.duplicates} duplicate(s), ${vars.lost} lost.`,
    );
    return frames;
  },
});
