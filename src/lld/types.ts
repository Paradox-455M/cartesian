import type { Difficulty } from "../content/problems";

/** A design question with its worked solution. Text fields render `code` and **bold**. */
export interface LldQuestion {
  chapter: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  prompt: string;
  requirements: string[];
  classes: { name: string; role: string }[];
  /** Mermaid classDiagram source. */
  diagram: string;
  patterns: { name: string; why: string }[];
  /** Runnable Python ending in asserts, which the tests execute. */
  code: string;
  followUps: { q: string; a: string }[];
  sources: { title: string; url: string }[];
}
