import type { Difficulty } from "../content/problems";

export interface DiagramNode {
  /** Letters only; used as the Mermaid node id. */
  id: string;
  title: string;
  /** Second line: the role or technology. */
  detail: string;
  shape?: "client" | "store" | "queue";
}

/** The short answer shown first: a few sentences, an architecture diagram and the request flow. */
export interface HldSolution {
  overview: string;
  groups: { title: string; nodes: DiagramNode[] }[];
  /** From node id, to node id, what passes between them. */
  edges: [string, string, string][];
  flow: string[];
}

/** One hard part of a design. */
export interface DeepDive {
  title: string;
  problem: string;
  /** The obvious answer and why it falls short. */
  naive: string;
  better: string;
  cost: string;
}

export interface QuestionDepth {
  dives: DeepDive[];
  /** What gives way first as traffic grows. */
  breaksFirst: string;
}

/** A design question with its worked solution. Text fields render `code` and **bold**. */
export interface HldQuestion {
  chapter: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  prompt: string;
  functional: string[];
  nonFunctional: string[];
  estimates: { label: string; value: string }[];
  api: string[];
  design: string[];
  tradeoffs: { choice: string; gain: string; cost: string }[];
  followUps: { q: string; a: string }[];
  sources: { title: string; url: string }[];
}
