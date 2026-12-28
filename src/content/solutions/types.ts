export interface Approach {
  name: string;
  /** Why it works, in a few sentences. */
  idea: string;
  /** A Python function named `call`, complete enough to run as shown. */
  code: string;
  time: string;
  space: string;
}

/** A worked LeetCode problem. Title, number and difficulty come from `content/problems.ts`. */
export interface DsaSolution {
  chapter: number;
  slug: string;
  /** The task in our own words, not LeetCode's text. */
  prompt: string;
  constraints: string[];
  /** The Python function every approach defines, and its parameter names. */
  call: string;
  params: string[];
  /** Shown as examples, and run against every approach by `solutions.test.ts`. */
  cases: { args: unknown[]; want: unknown; note?: string }[];
  /** Clues in the question that point to the pattern. */
  spot: string[];
  /** From the obvious answer to the best one. */
  approaches: Approach[];
  edgeCases: string[];
  followUps: { q: string; a: string }[];
}
