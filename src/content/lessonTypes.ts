/** Optional longer treatment, shown after the summary sections. */
export interface LessonDepth {
  /** The mechanism, step by step. */
  how: string[];
  example: { title: string; steps: string[] };
  compare: { columns: [string, string, string]; rows: [string, string, string][] };
  interview: { q: string; a: string }[];
}

export interface Lesson {
  n: number;
  /** One or two sentences that frame the chapter. Inline `code` and **bold** are rendered. */
  intro: string;
  sections: { heading: string; body: string[]; bullets?: string[] }[];
  costs: { op: string; cost: string; note?: string }[];
  pitfalls: string[];
  deepDive?: LessonDepth;
  /** Short concept questions with hidden answers. */
  interview?: { q: string; a: string }[];
  /** Prompt for what to watch for in this chapter's interactive session. */
  tryIt: string;
  sources: { title: string; url: string }[];
}

export const WIKI = (page: string, title = page.replace(/_/g, " ")) => ({
  title: `Wikipedia: ${title}`,
  url: `https://en.wikipedia.org/wiki/${page}`,
});
export const PY_COMPLEXITY = {
  title: "Python wiki: TimeComplexity",
  url: "https://wiki.python.org/moin/TimeComplexity",
};
export const MIT_6006 = {
  title: "MIT 6.006 Introduction to Algorithms (OCW)",
  url: "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/",
};
export const ODS = {
  title: "Open Data Structures (Pat Morin)",
  url: "https://opendatastructures.org/",
};
