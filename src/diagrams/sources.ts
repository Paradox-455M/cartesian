/** Every diagram the app can show. Only `scripts/diagrams.mjs` and the tests import this. */
import { questions as dbQuestions } from "../db/questions";
import { toMermaid } from "../hld/mermaid";
import { solutions } from "../hld/solutions";
import { questions as lldQuestions } from "../lld/questions";

interface Source {
  source: string;
  dark: boolean;
}

const themed = (light: string, dark = light): Source[] => [
  { source: light, dark: false },
  { source: dark, dark: true },
];

export const diagramSources: Source[] = [
  ...Object.values(solutions).flatMap((s) => themed(toMermaid(s), toMermaid(s, true))),
  ...lldQuestions.flatMap((q) => themed(q.diagram)),
  ...dbQuestions.flatMap((q) => ("diagram" in q && q.diagram ? themed(q.diagram) : [])),
];
