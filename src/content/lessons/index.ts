import { depth1to6 } from "../lessonDepth1to6";
import { depth7to12 } from "../lessonDepth7to12";
import { depth13to17 } from "../lessonDepth13to17";
import { depth18to22 } from "../lessonDepth18to22";
import type { Lesson, LessonDepth } from "../lessonTypes";
import { part1 } from "./part1";
import { part2 } from "./part2";
import { part3 } from "./part3";
import { part4 } from "./part4";

const depth: Record<number, LessonDepth> = {
  ...depth1to6,
  ...depth7to12,
  ...depth13to17,
  ...depth18to22,
};

export const lessons: Lesson[] = [...part1, ...part2, ...part3, ...part4].map((l) => ({
  ...l,
  deepDive: depth[l.n],
}));
export const lessonFor = (n: number) => lessons.find((l) => l.n === n);
