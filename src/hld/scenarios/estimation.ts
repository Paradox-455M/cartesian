import { defineAlgorithm, type ArchInput, type ArchState } from "../../engine/types";
import { bytes, compact, recorder } from "./recorder";

export const PER_SERVER_QPS = 1000;

const trafficArch: ArchInput = {
  nodes: [
    { id: "users", label: "Users", x: 12, y: 20, kind: "client" },
    { id: "app", label: "App servers", x: 50, y: 20 },
    { id: "db", label: "Database", x: 88, y: 20, kind: "store" },
  ],
  links: [
    ["users", "app"],
    ["app", "db"],
  ],
};

const trafficSource = `def traffic(dau, writes_each, reads_per_write, peak):
    writes_per_day = dau * writes_each
    write_qps = writes_per_day / 86_400
    read_qps = write_qps * reads_per_write
    peak_qps = (write_qps + read_qps) * peak
    servers = ceil(peak_qps / ${PER_SERVER_QPS})
    return servers`;

export const trafficEstimate = defineAlgorithm<{
  dauM: number;
  writes: number;
  ratio: number;
  peak: number;
}>({
  id: "hld-traffic",
  title: "Traffic to servers",
  blurb: "Turn daily active users into requests per second, then into a server count.",
  badges: [`assumes ${compact(PER_SERVER_QPS)} req/s per server`],
  source: trafficSource,
  fields: [
    { key: "dauM", label: "Daily users (millions)", kind: "number", min: 1, max: 1000 },
    { key: "writes", label: "Writes per user per day", kind: "number", min: 1, max: 100 },
    { key: "ratio", label: "Reads per write", kind: "number", min: 1, max: 1000 },
    { key: "peak", label: "Peak factor", kind: "number", min: 1, max: 10 },
  ],
  defaultInput: { dauM: 20, writes: 2, ratio: 50, peak: 3 },
  arch: () => trafficArch,
  trace({ dauM, writes, ratio, peak }) {
    const { frames, snap } = recorder(trafficSource);
    const dau = dauM * 1e6;
    const vars: Record<string, string | number> = {
      dau: compact(dau),
      writes_each: writes,
      reads_per_write: ratio,
      peak,
    };
    const show = (arch: ArchState) => ({ arch });
    snap(
      "def traffic",
      vars,
      "Start from the people, not the machines.",
      show({ status: { users: "active" } }),
    );
    const perDay = dau * writes;
    vars.writes_per_day = compact(perDay);
    snap(
      "writes_per_day =",
      vars,
      `${compact(dau)} users × ${writes} writes each.`,
      show({ status: { users: "active" }, hop: ["users", "app"] }),
    );
    const w = perDay / 86_400;
    vars.write_qps = compact(w);
    snap(
      "write_qps =",
      vars,
      "A day has 86,400 seconds. Rounding it to 100,000 is fine on a whiteboard.",
      show({ status: { app: "active" }, notes: { app: `${compact(w)} writes/s` } }),
    );
    const r = w * ratio;
    vars.read_qps = compact(r);
    snap(
      "read_qps =",
      vars,
      "Reads usually dominate, so size them separately.",
      show({
        status: { app: "active" },
        hop: ["app", "db"],
        notes: { app: `${compact(w)} w + ${compact(r)} r` },
      }),
    );
    const p = (w + r) * peak;
    vars.peak_qps = compact(p);
    snap(
      "peak_qps =",
      vars,
      "Provision for the busiest moment, not the daily average.",
      show({ status: { app: "miss" }, notes: { app: `peak ${compact(p)}/s` } }),
    );
    const servers = Math.ceil(p / PER_SERVER_QPS);
    vars.servers = servers;
    snap(
      "servers =",
      vars,
      `At ${compact(PER_SERVER_QPS)} requests/s each, you need ${servers} server(s) before adding spares.`,
      show({ status: { app: "active" }, notes: { app: `× ${servers}` } }),
    );
    snap(
      "return servers",
      vars,
      "State the assumption out loud; it matters more than the exact number.",
      show({ status: { app: "hit" }, notes: { app: `× ${servers}` } }),
    );
    return frames;
  },
});

const storageSource = `def storage(writes_per_day, item_kb, years, copies):
    daily = writes_per_day * item_kb * 1000
    total = 0
    for year in range(1, years + 1):
        total += daily * 365
    replicated = total * copies
    provisioned = replicated / 0.7
    return provisioned`;

export const storageEstimate = defineAlgorithm<{
  writesK: number;
  itemKb: number;
  years: number;
  copies: number;
}>({
  id: "hld-storage",
  title: "Storage growth",
  blurb: "Add up what you keep, year by year, then pay for replicas and headroom.",
  badges: ["disks filled to 70%"],
  source: storageSource,
  fields: [
    { key: "writesK", label: "Writes per day (thousands)", kind: "number", min: 1, max: 1_000_000 },
    { key: "itemKb", label: "Item size (KB)", kind: "number", min: 1, max: 10_000 },
    { key: "years", label: "Years kept", kind: "number", min: 1, max: 10 },
    { key: "copies", label: "Copies", kind: "number", min: 1, max: 5 },
  ],
  defaultInput: { writesK: 1000, itemKb: 10, years: 5, copies: 3 },
  trace({ writesK, itemKb, years, copies }) {
    const { frames, snap } = recorder(storageSource);
    const perDay = writesK * 1000;
    const vars: Record<string, string | number> = {
      writes_per_day: compact(perDay),
      item_kb: itemKb,
      years,
      copies,
    };
    const cells: (string | null)[] = Array.from({ length: years }, () => null);
    const labels = cells.map((_, i) => `y${i + 1}`);
    const view = (active: number[] = []) => ({
      array: { values: [...cells], labels, pointers: {}, active },
    });
    snap(
      "def storage",
      vars,
      "Each cell below will hold the data kept by the end of that year.",
      view(),
    );
    const daily = perDay * itemKb * 1000;
    vars.daily = bytes(daily);
    snap("daily =", vars, "One day of new data.", view());
    let total = 0;
    vars.total = bytes(total);
    snap("total = 0", vars, "Nothing stored yet.", view());
    for (let year = 1; year <= years; year++) {
      vars.year = year;
      snap("for year", vars, `Year ${year} begins.`, view([year - 1]));
      total += daily * 365;
      vars.total = bytes(total);
      cells[year - 1] = bytes(total);
      snap(
        "total += daily",
        vars,
        `After year ${year}: ${bytes(total)} of unique data.`,
        view([year - 1]),
      );
    }
    vars.replicated = bytes(total * copies);
    snap("replicated =", vars, `${copies} copies, so losing a disk does not lose data.`, view());
    vars.provisioned = bytes((total * copies) / 0.7);
    snap(
      "provisioned =",
      vars,
      "Keep about 30% free for growth spikes, compaction and rebuilds.",
      view(),
    );
    snap("return provisioned", vars, `Buy or rent about ${vars.provisioned}.`, view());
    return frames;
  },
});
