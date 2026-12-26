import type { TrackId } from "./types";

/**
 * Highest chapter with content in each track. Kept apart from the chapter data so routing
 * can use it without downloading either track; a test checks it against that data.
 */
export const OPEN: Record<TrackId, number> = { dsa: 22, hld: 20, lld: 10, db: 12 };
