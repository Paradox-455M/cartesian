import {
  defineAlgorithm,
  type ArchInput,
  type ArchState,
  type NodeStatus,
} from "../../engine/types";
import { recorder } from "./recorder";

const IDS = ["A", "B", "C", "D"];

/** Client → balancer → `count` servers stacked on the right. */
function poolArch(count: number): ArchInput {
  const servers = IDS.slice(0, count).map((id, i) => ({
    id,
    label: `Server ${id}`,
    x: 86,
    y: 8 + i * 17,
  }));
  const mid = 8 + ((count - 1) * 17) / 2;
  return {
    nodes: [
      { id: "client", label: "Clients", x: 11, y: mid, kind: "client" },
      { id: "lb", label: "Load balancer", x: 46, y: mid },
      ...servers,
    ],
    links: [["client", "lb"], ...servers.map((s): [string, string] => ["lb", s.id])],
  };
}

const balanceSource = `def route(request, servers, strategy):
    release_finished(servers)
    if strategy == "round_robin":
        target = servers[next_index % len(servers)]
        next_index += 1
    else:
        target = min(servers, key=open_connections)
    target.open_connections += 1
    return target`;

export const balancing = defineAlgorithm<{
  strategy: string;
  servers: number;
  durations: number[];
}>({
  id: "hld-balancing",
  title: "Round robin vs least connections",
  blurb:
    "One request arrives per tick and stays open for its duration. Compare how evenly each strategy spreads the load.",
  source: balanceSource,
  fields: [
    {
      key: "strategy",
      label: "Strategy",
      kind: "choice",
      options: [
        { value: "round_robin", label: "Round robin" },
        { value: "least", label: "Least connections" },
      ],
    },
    { key: "servers", label: "Servers", kind: "number", min: 2, max: 4 },
    {
      key: "durations",
      label: "Request durations (ticks)",
      kind: "numbers",
      maxLen: 12,
      min: 1,
      max: 20,
    },
  ],
  defaultInput: { strategy: "round_robin", servers: 3, durations: [9, 1, 1, 9, 1, 1, 9, 1, 1] },
  arch: (input) => poolArch(input.servers),
  trace({ strategy, servers, durations }) {
    const { frames, snap } = recorder(balanceSource);
    const ids = IDS.slice(0, servers);
    let open = ids.map(() => [] as number[]); // finishing tick of each open request
    let next = 0;
    const vars = { request: 0, peak_open: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, {
        arch: {
          ...arch,
          notes: Object.fromEntries(ids.map((id, i) => [id, `${open[i].length} open`])),
        },
      });

    step(
      "def route",
      durations.length
        ? "Watch the open-connection count under each server."
        : "Add some request durations to begin.",
    );
    durations.forEach((duration, tick) => {
      vars.request = tick + 1;
      open = open.map((list) => list.filter((end) => end > tick));
      step("release_finished", `Request ${tick + 1} arrives and needs ${duration} tick(s).`, {
        hop: ["client", "lb"],
        status: { lb: "active" },
      });
      let t: number;
      if (strategy === "round_robin") {
        t = next % servers;
        next += 1;
        step("servers[next_index", `Take turns: it is ${ids[t]}'s turn, however busy it is.`, {
          status: { [ids[t]]: "active" },
        });
      } else {
        t = open.reduce((best, list, i) => (list.length < open[best].length ? i : best), 0);
        step("min(servers", `${ids[t]} has the fewest open connections.`, {
          status: { [ids[t]]: "active" },
        });
      }
      open[t].push(tick + duration);
      vars.peak_open = Math.max(vars.peak_open, open[t].length);
      step("open_connections += 1", `${ids[t]} now holds ${open[t].length}.`, {
        hop: ["lb", ids[t]],
        status: { [ids[t]]: "active" },
      });
    });
    step("return target", `The busiest server peaked at ${vars.peak_open} open request(s).`);
    return frames;
  },
});

const healthSource = `def health_check(server):
    if server.ping():
        server.failures = 0
    else:
        server.failures += 1
    if server.failures >= THRESHOLD:
        pool.remove(server)

def handle(request):
    server = pool.next()
    if not server.alive:
        return 502
    return server.serve(request)`;

export const healthChecks = defineAlgorithm<{
  crashAt: number;
  interval: number;
  threshold: number;
  requests: number;
}>({
  id: "hld-health",
  title: "Server failure and health checks",
  blurb: "Server B crashes. Until the balancer notices, some users get errors.",
  source: healthSource,
  fields: [
    { key: "crashAt", label: "B crashes before request", kind: "number", min: 1, max: 12 },
    { key: "interval", label: "Check every N requests", kind: "number", min: 1, max: 6 },
    { key: "threshold", label: "Failures to remove", kind: "number", min: 1, max: 4 },
    { key: "requests", label: "Requests", kind: "number", min: 1, max: 16 },
  ],
  defaultInput: { crashAt: 3, interval: 2, threshold: 2, requests: 12 },
  arch: () => poolArch(3),
  trace({ crashAt, interval, threshold, requests }) {
    const { frames, snap } = recorder(healthSource);
    let pool = ["A", "B", "C"];
    let alive = true;
    let next = 0;
    const vars = { request: 0, failures: 0, errors: 0 };
    const step = (
      snippet: string,
      note: string,
      status: Record<string, NodeStatus> = {},
      hop?: [string, string],
    ) => {
      const down: Record<string, NodeStatus> = alive ? {} : { B: "down" };
      snap(snippet, vars, note, {
        arch: {
          status: { ...down, ...status },
          hop,
          notes: { B: pool.includes("B") ? "in pool" : "removed" },
        },
      });
    };

    step("def handle", "Three servers, all healthy.");
    for (let r = 1; r <= requests; r++) {
      vars.request = r;
      if (r === crashAt) alive = false;
      if (r % interval === 0 && pool.includes("B")) {
        step("if server.ping()", `Health check on B: ${alive ? "it answers." : "no answer."}`, {}, [
          "lb",
          "B",
        ]);
        if (alive) {
          vars.failures = 0;
          step("failures = 0", "Healthy, so reset the count.");
        } else {
          vars.failures += 1;
          step("failures += 1", `${vars.failures} failed check(s); ${threshold} are needed.`);
          if (vars.failures >= threshold) {
            pool = pool.filter((id) => id !== "B");
            step(
              "pool.remove",
              "B is taken out of rotation. A higher threshold avoids removing a server over one blip, but reacts later.",
            );
          }
        }
      }
      const target = pool[next % pool.length];
      next += 1;
      step("pool.next()", `Request ${r} is assigned to ${target}.`, {}, ["lb", target]);
      if (target === "B" && !alive) {
        vars.errors += 1;
        step("return 502", "B is dead but still in the pool: this user sees an error.", {}, [
          "lb",
          "client",
        ]);
      } else {
        step("server.serve", `${target} answers.`, { [target]: "hit" }, ["lb", target]);
      }
    }
    return frames;
  },
});
