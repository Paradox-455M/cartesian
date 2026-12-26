import type { Lesson } from "../content/lessonTypes";
import type { TrackId } from "./types";

export type LessonFor = (n: number) => Lesson | undefined;

/** Lesson text is large and only chapter pages need it, so each track's is a separate download. */
export const lessonLoaders: Record<TrackId, () => Promise<LessonFor>> = {
  dsa: () => import("../content/lessons").then((m) => m.lessonFor),
  hld: () => import("../hld/lessons").then((m) => m.hldLessonFor),
  lld: () => import("../lld/lessons").then((m) => m.lldLessonFor),
  db: () => import("../db/lessons").then((m) => m.dbLessonFor),
};
