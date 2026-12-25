import { deepDives1to5 } from "./deepDives1to5";
import { deepDives6to10 } from "./deepDives6to10";
import { deepDives11to15 } from "./deepDives11to15";
import { deepDives16to20 } from "./deepDives16to20";
import type { QuestionDepth } from "./types";

/** Keyed by question slug. Only the question page imports these. */
export const deepDives: Record<string, QuestionDepth> = {
  ...deepDives1to5,
  ...deepDives6to10,
  ...deepDives11to15,
  ...deepDives16to20,
};
