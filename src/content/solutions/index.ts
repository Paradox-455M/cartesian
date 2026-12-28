import { chapters1to6 } from "./chapters1to6";
import { chapters7to12 } from "./chapters7to12";
import type { DsaSolution } from "./types";

/** Long, and only the question page needs it: do not import this from shared code. */
export const solutions: DsaSolution[] = [...chapters1to6, ...chapters7to12];
