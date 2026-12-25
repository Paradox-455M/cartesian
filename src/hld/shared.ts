import type { DiagramNode, HldSolution } from "./types";

export const PRIMER = {
  title: "The System Design Primer",
  url: "https://github.com/donnemartin/system-design-primer",
};

type NodeSpec = [id: string, title: string, detail: string, shape?: DiagramNode["shape"]];

/** A titled group of diagram boxes. */
export const group = (title: string, ...nodes: NodeSpec[]) => ({
  title,
  nodes: nodes.map(([id, t, detail, shape]): DiagramNode => ({ id, title: t, detail, shape })),
});

export const solution = (
  overview: string,
  groups: HldSolution["groups"],
  edges: HldSolution["edges"],
  flow: string[],
): HldSolution => ({ overview, groups, edges, flow });
