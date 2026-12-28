import { chapters1to6 } from "./chapters1to6";
import { chapters7to12 } from "./chapters7to12";
import { chapters13to17 } from "./chapters13to17";
import { chapters18to22 } from "./chapters18to22";
import type { DsaSolution } from "./types";

/** Long, and only the question page needs it: do not import this from shared code. */
export const solutions: DsaSolution[] = [
  ...chapters1to6,
  ...chapters7to12,
  ...chapters13to17,
  ...chapters18to22,
];
