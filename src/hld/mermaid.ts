import type { HldSolution } from "./types";

/** Fill and border per group, in order; repeats if a diagram has more groups. */
const LIGHT = [
  ["#dbeafe", "#3b82f6"],
  ["#dcfce7", "#16a34a"],
  ["#fef3c7", "#d97706"],
  ["#fce7f3", "#db2777"],
  ["#ede9fe", "#7c3aed"],
];
const DARK = [
  ["#1e2f4d", "#6d95ff"],
  ["#15362a", "#3ccf96"],
  ["#3a2d14", "#e0a43c"],
  ["#3b1d30", "#f07ab4"],
  ["#2b2350", "#a78bfa"],
];

/** Labels are quoted markdown strings, so the characters that would end one are removed. */
const clean = (s: string) => s.replace(/["`]/g, "'");

const SHAPES = {
  box: ["[", "]"],
  client: ["([", "])"],
  store: ["[(", ")]"],
  queue: ["[[", "]]"],
} as const;

/** The solution's diagram as Mermaid flowchart source. */
export function toMermaid({ groups, edges }: HldSolution, dark = false) {
  const colours = dark ? DARK : LIGHT;
  const ink = dark ? "#e8e9ec" : "#1d1f24";
  const lines = ["flowchart TD"];

  groups.forEach((g, i) => {
    lines.push(`  subgraph g${i}["${clean(g.title)}"]`);
    for (const n of g.nodes) {
      const [open, close] = SHAPES[n.shape ?? "box"];
      lines.push(
        `    ${n.id}${open}"\`**${clean(n.title)}**\n${clean(n.detail)}\`"${close}:::c${i % colours.length}`,
      );
    }
    lines.push("  end");
  });
  for (const [from, to, label] of edges) lines.push(`  ${from} -->|"${clean(label)}"| ${to}`);
  colours.forEach(([fill, stroke], i) =>
    lines.push(`  classDef c${i} fill:${fill},stroke:${stroke},color:${ink}`),
  );
  groups.forEach((_, i) => {
    const stroke = colours[i % colours.length][1];
    lines.push(`  style g${i} fill:none,stroke:${stroke},stroke-dasharray:4 4,color:${ink}`);
  });
  return lines.join("\n");
}

/** A mermaid.live editor link. The diagram sits after `#`, which browsers do not send to the server. */
export function mermaidLiveUrl(code: string) {
  const state = JSON.stringify({ code, mermaid: JSON.stringify({ theme: "default" }) });
  const binary = String.fromCharCode(...new TextEncoder().encode(state));
  return `https://mermaid.live/edit#base64:${btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}
