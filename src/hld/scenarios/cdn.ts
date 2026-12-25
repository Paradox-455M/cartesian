import { defineAlgorithm, type ArchInput, type ArchState } from "../../engine/types";
import { recorder } from "./recorder";

export const EDGE_MS = 20;
export const ORIGIN_MS = 200;

const REGIONS = [
  { id: "eu", label: "Edge Europe", y: 8 },
  { id: "asia", label: "Edge Asia", y: 28 },
  { id: "us", label: "Edge US", y: 48 },
];

const edgeArch: ArchInput = {
  nodes: [
    { id: "user", label: "User", x: 11, y: 28, kind: "client" },
    ...REGIONS.map((r) => ({ id: r.id, label: r.label, x: 50, y: r.y, kind: "cache" as const })),
    { id: "origin", label: "Origin", x: 88, y: 28, kind: "store" },
  ],
  links: [
    ...REGIONS.flatMap((r): [string, string][] => [
      ["user", r.id],
      [r.id, "origin"],
    ]),
  ],
};

const edgeSource = `def fetch(url, user, now):
    if not CDN_ON:
        return origin.get(url)
    edge = nearest_edge(user)
    copy = edge.cache.get(url)
    if copy and now < copy.expires:
        return copy
    response = origin.get(url)
    edge.cache[url] = (response, now + TTL)
    return response`;

export const cdnEdge = defineAlgorithm<{ cdn: string; ttl: number; users: number[] }>({
  id: "hld-cdn-edge",
  title: "Serving from the edge",
  blurb:
    "Users in three regions ask for the same file. Each edge keeps its own copy, so each must miss once.",
  badges: [`edge ${EDGE_MS} ms, origin ${ORIGIN_MS} ms (assumed)`],
  source: edgeSource,
  fields: [
    {
      key: "cdn",
      label: "CDN",
      kind: "choice",
      options: [
        { value: "on", label: "On" },
        { value: "off", label: "Off" },
      ],
    },
    { key: "ttl", label: "TTL (requests)", kind: "number", min: 1, max: 30 },
    {
      key: "users",
      label: "Requests by region (1 EU, 2 Asia, 3 US)",
      kind: "numbers",
      maxLen: 12,
      min: 1,
      max: 3,
    },
  ],
  defaultInput: { cdn: "on", ttl: 10, users: [1, 1, 2, 1, 3, 2, 1, 3] },
  arch: () => edgeArch,
  trace({ cdn, ttl, users }) {
    const { frames, snap } = recorder(edgeSource);
    const expires: Record<string, number> = {};
    const vars = { now: 0, total_ms: 0, origin_requests: 0 };
    const step = (snippet: string, note: string, arch: ArchState = {}) => {
      const notes = Object.fromEntries(
        REGIONS.map((r) => [r.id, expires[r.id] > vars.now ? "has copy" : "empty"]),
      );
      snap(snippet, vars, note, { arch: { ...arch, notes: cdn === "on" ? notes : undefined } });
    };
    step(
      "def fetch",
      users.length
        ? "The file lives on one origin server, far from most users."
        : "Add some requests to begin.",
    );
    users.forEach((u, i) => {
      const region = REGIONS[u - 1];
      vars.now = i + 1;
      step("def fetch", `Request ${i + 1} comes from ${region.label.replace("Edge ", "")}.`, {
        status: { user: "active" },
      });
      if (cdn === "off") {
        vars.total_ms += ORIGIN_MS;
        vars.origin_requests += 1;
        step("return origin.get", `No CDN: the request travels all the way, ${ORIGIN_MS} ms.`, {
          status: { origin: "active" },
          hop: ["user", region.id],
        });
        return;
      }
      step("nearest_edge", "Routing sends the user to the closest edge.", {
        status: { [region.id]: "active" },
        hop: ["user", region.id],
      });
      const fresh = expires[region.id] > vars.now;
      step("edge.cache.get", "Does this edge hold a copy?", { status: { [region.id]: "active" } });
      if (fresh) {
        vars.total_ms += EDGE_MS;
        step("return copy", `Edge hit: ${EDGE_MS} ms, and the origin hears nothing.`, {
          status: { [region.id]: "hit" },
          hop: [region.id, "user"],
        });
        return;
      }
      vars.origin_requests += 1;
      step("response = origin.get", "Miss: this edge has no fresh copy yet.", {
        status: { [region.id]: "miss", origin: "active" },
        hop: [region.id, "origin"],
      });
      expires[region.id] = vars.now + ttl;
      vars.total_ms += EDGE_MS + ORIGIN_MS;
      step("edge.cache[url]", `Keep it until request ${vars.now + ttl}.`, {
        status: { [region.id]: "active" },
        hop: ["origin", region.id],
      });
      step("return response", `The first user in a region pays ${EDGE_MS + ORIGIN_MS} ms.`, {
        hop: [region.id, "user"],
      });
    });
    const avg = users.length ? Math.round(vars.total_ms / users.length) : 0;
    step(
      "return response",
      `Average ${avg} ms; ${vars.origin_requests} of ${users.length} requests reached the origin.`,
    );
    return frames;
  },
});

const deployArch: ArchInput = {
  nodes: [
    { id: "user", label: "User", x: 12, y: 24, kind: "client" },
    { id: "edge", label: "CDN edge", x: 50, y: 24, kind: "cache" },
    { id: "origin", label: "Origin", x: 88, y: 24, kind: "store" },
  ],
  links: [
    ["user", "edge"],
    ["edge", "origin"],
  ],
};

const deploySource = `def url_for(version):
    if STRATEGY == "versioned":
        return f"/app.{version}.js"
    return "/app.js"

def deploy(version):
    origin.put(url_for(version), version)
    if STRATEGY == "purge":
        edge.delete("/app.js")

def request():
    url = url_for(latest_version)
    copy = edge.get(url)
    if copy and not copy.expired:
        return copy
    return edge.fill(url, origin.get(url))`;

export const cdnDeploy = defineAlgorithm<{
  strategy: string;
  ttl: number;
  deployAt: number;
  requests: number;
}>({
  id: "hld-cdn-deploy",
  title: "Shipping a new version",
  blurb:
    "You deploy while edges still hold the old file. Compare waiting for the TTL, purging, and versioned file names.",
  source: deploySource,
  fields: [
    {
      key: "strategy",
      label: "Strategy",
      kind: "choice",
      options: [
        { value: "same", label: "Same URL, wait" },
        { value: "purge", label: "Same URL, purge" },
        { value: "versioned", label: "Versioned URL" },
      ],
    },
    { key: "ttl", label: "TTL (requests)", kind: "number", min: 1, max: 20 },
    { key: "deployAt", label: "Deploy before request", kind: "number", min: 1, max: 10 },
    { key: "requests", label: "Requests", kind: "number", min: 1, max: 12 },
  ],
  defaultInput: { strategy: "same", ttl: 6, deployAt: 3, requests: 8 },
  arch: () => deployArch,
  trace({ strategy, ttl, deployAt, requests }) {
    const { frames, snap } = recorder(deploySource);
    const cache: Record<string, { version: string; expires: number }> = {};
    let latest = "v1";
    const vars = { request: 0, latest, stale_responses: 0, origin_requests: 0 };
    const url = () => (strategy === "versioned" ? `/app.${latest}.js` : "/app.js");
    const step = (snippet: string, note: string, arch: ArchState = {}) => {
      const held = Object.values(cache)
        .map((c) => c.version)
        .join(", ");
      snap(snippet, vars, note, {
        arch: {
          ...arch,
          notes: { edge: held ? `holds ${held}` : "empty", origin: `latest ${latest}` },
        },
      });
    };
    step("def request", "The origin has v1 and the edge is empty.");
    for (let r = 1; r <= requests; r++) {
      vars.request = r;
      if (r === deployAt) {
        latest = "v2";
        vars.latest = latest;
        step("origin.put", `Deploy v2 to ${url()}.`, { status: { origin: "active" } });
        if (strategy === "purge") {
          delete cache["/app.js"];
          step("edge.delete", "Tell every edge to drop the old copy.", {
            status: { edge: "active" },
            hop: ["origin", "edge"],
          });
        }
      }
      step("url = url_for", `Request ${r} asks for ${url()}.`, {
        status: { user: "active" },
        hop: ["user", "edge"],
      });
      const copy = cache[url()];
      if (copy && r < copy.expires) {
        const stale = copy.version !== latest;
        if (stale) vars.stale_responses += 1;
        step(
          "return copy",
          stale
            ? "The edge serves the OLD file: its copy has not expired."
            : "Edge hit with the current file.",
          { status: { edge: stale ? "miss" : "hit" }, hop: ["edge", "user"] },
        );
        continue;
      }
      vars.origin_requests += 1;
      cache[url()] = { version: latest, expires: r + ttl };
      step("return edge.fill", "Not at the edge, or expired: fetch from the origin and keep it.", {
        status: { edge: "miss", origin: "active" },
        hop: ["edge", "origin"],
      });
    }
    return frames;
  },
});
