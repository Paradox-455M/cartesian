import type { Chapter } from "../content/chapters";
import type { Difficulty } from "../content/problems";
import type { Algorithm } from "../engine/types";

export type TrackId = "dsa" | "hld" | "lld" | "db";

export const TRACK_IDS: TrackId[] = ["dsa", "hld", "lld", "db"];

/** Something to practise and tick off: a LeetCode problem or a design question. */
export interface PracticeItem {
  chapter: number;
  /** Progress-storage key; unique across tracks. */
  key: string;
  num: string;
  title: string;
  difficulty: Difficulty;
  href: string;
  external: boolean;
  /** Our own worked solution, for an external problem that has one. */
  solutionHref?: string;
}

export interface Track {
  id: TrackId;
  chapters: Chapter[];
  /** Chapters 1..openCount have content; the rest are announced only. */
  openCount: number;
  sessionById(id: string): Algorithm | undefined;
  items: PracticeItem[];
  /** The external problem a session's algorithm solves, if the track has them. */
  problemFor?(
    slug: string,
  ): { id: number; title: string; difficulty: Difficulty; href: string } | undefined;
  text: {
    roadmapIntro: string;
    practiceIntro: string;
    practiceTitle: string;
    practiceHint: string;
    tocSubtitle: string;
    costsTitle: string;
    costsColumns: [string, string];
  };
}

export const itemsFor = (track: Track, n: number) => track.items.filter((p) => p.chapter === n);

/** A few items appear in two chapters but count once toward progress. */
export const uniqueItems = (track: Track) => [
  ...new Map(track.items.map((p) => [p.key, p])).values(),
];
