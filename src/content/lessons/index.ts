import type { Lesson } from "../lessonTypes";
import { part1 } from "./part1";
import { part2 } from "./part2";
import { part3 } from "./part3";
import { part4 } from "./part4";

export const lessons: Lesson[] = [...part1, ...part2, ...part3, ...part4];
export const lessonFor = (n: number) => lessons.find((l) => l.n === n);
