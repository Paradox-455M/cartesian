import { defineAlgorithm, type ArchInput, type ArchState } from "../../engine/types";
import { recorder } from "./recorder";

const summarySource = `def summarize(latencies):
    ordered = sorted(latencies)
    average = sum(ordered) / len(ordered)
    p50 = ordered[ceil(0.50 * len(ordered)) - 1]
    p90 = ordered[ceil(0.90 * len(ordered)) - 1]
    p99 = ordered[ceil(0.99 * len(ordered)) - 1]
    return average, p50, p90, p99`;

export const percentiles = defineAlgorithm<{ latencies: number[] }>({
  id: "hld-percentiles",
  title: "Averages and percentiles",
  blurb: "A few slow requests barely move the median, drag the average, and define the tail.",
  source: summarySource,
  fields: [
    {
      key: "latencies",
      label: "Request latencies (ms)",
      kind: "numbers",
      maxLen: 12,
      min: 1,
      max: 5000,
    },
  ],
  defaultInput: { latencies: [22, 25, 21, 30, 24, 26, 23, 28, 900, 27] },
  trace({ latencies }) {
    const { frames, snap } = recorder(summarySource);
    let values = [...latencies];
    const vars: Record<string, number> = {};
    const step = (snippet: string, note: string, active: number[] = []) =>
      snap(snippet, vars, note, { array: { values: [...values], pointers: {}, active } });

    step(
      "def summarize",
      values.length ? "Latencies in the order they happened." : "Add some latencies to begin.",
    );
    if (!values.length) return frames;
    values = [...values].sort((a, b) => a - b);
    step("ordered = sorted", "Percentiles are positions in the sorted list.");
    const average = values.reduce((a, b) => a + b, 0) / values.length;
    vars.average = Math.round(average);
    step(
      "average = sum",
      `The average is ${vars.average} ms. ${values.filter((v) => v < average).length} of ${values.length} requests were faster than that.`,
    );
    for (const p of [50, 90, 99]) {
      const i = Math.ceil((p / 100) * values.length) - 1;
      vars[`p${p}`] = values[i];
      step(`p${p} = ordered`, `${p}% of requests took ${values[i]} ms or less.`, [i]);
    }
    step("return average", `Median ${vars.p50} ms, but the slowest 1% see ${vars.p99} ms.`);
    return frames;
  },
});

const traceArch: ArchInput = {
  nodes: [
    { id: "gateway", label: "Gateway", x: 16, y: 26 },
    { id: "auth", label: "Auth", x: 82, y: 8 },
    { id: "profile", label: "Profile", x: 82, y: 26 },
    { id: "orders", label: "Orders", x: 82, y: 44 },
  ],
  links: [
    ["gateway", "auth"],
    ["gateway", "profile"],
    ["gateway", "orders"],
  ],
};

const traceSource = `def handle(request):
    with span("gateway"):
        with span("auth"):
            auth.check()
        if PARALLEL:
            gather(profile.get, orders.get)
        else:
            profile.get()
            orders.get()`;

export const tracing = defineAlgorithm<{ calls: string; slow: string }>({
  id: "hld-tracing",
  title: "Reading a trace",
  blurb: "Spans time each call, so you can see where a slow request actually spent its time.",
  badges: ["each call 20 ms unless slow"],
  source: traceSource,
  fields: [
    {
      key: "calls",
      label: "Profile and orders",
      kind: "choice",
      options: [
        { value: "serial", label: "One after another" },
        { value: "parallel", label: "In parallel" },
      ],
    },
    {
      key: "slow",
      label: "Slow service (200 ms)",
      kind: "choice",
      options: [
        { value: "orders", label: "Orders" },
        { value: "profile", label: "Profile" },
        { value: "auth", label: "Auth" },
        { value: "none", label: "None" },
      ],
    },
  ],
  defaultInput: { calls: "serial", slow: "orders" },
  arch: () => traceArch,
  trace({ calls, slow }) {
    const { frames, snap } = recorder(traceSource);
    const parallel = calls === "parallel";
    const ms = (id: string) => (slow === id ? 200 : 20);
    const spans: string[] = [];
    const vars = { elapsed_ms: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, { arch, aux: [{ label: "Spans", items: [...spans] }] });
    const record = (id: string, start: number) =>
      spans.push(`${id}: ${start}–${start + ms(id)} ms`);

    step('with span("gateway")', "One trace id follows the request everywhere.", {
      status: { gateway: "active" },
    });
    record("auth", 0);
    vars.elapsed_ms = ms("auth");
    step("auth.check", `Auth takes ${ms("auth")} ms, and everything waits for it.`, {
      status: { auth: slow === "auth" ? "miss" : "active" },
      hop: ["gateway", "auth"],
    });
    const start = vars.elapsed_ms;
    if (parallel) {
      record("profile", start);
      record("orders", start);
      vars.elapsed_ms = start + Math.max(ms("profile"), ms("orders"));
      step("gather(profile.get", "Both run together, so only the slower one counts.", {
        status: {
          profile: slow === "profile" ? "miss" : "active",
          orders: slow === "orders" ? "miss" : "active",
        },
        hop: ["gateway", "orders"],
      });
    } else {
      for (const id of ["profile", "orders"]) {
        record(id, vars.elapsed_ms);
        vars.elapsed_ms += ms(id);
        step(`            ${id}.get()`, `${id} takes ${ms(id)} ms.`, {
          status: { [id]: slow === id ? "miss" : "active" },
          hop: ["gateway", id],
        });
      }
    }
    step(
      'with span("gateway")',
      `Total ${vars.elapsed_ms} ms. ${slow === "none" ? "No single span stands out." : `The ${slow} span is where to look.`}`,
      { status: { gateway: "hit" } },
    );
    return frames;
  },
});
