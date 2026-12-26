import { hrefFor } from "../hooks/useRoute";
import { lldChapters, OPEN_CHAPTERS } from "../lld/chapters";
import { questions } from "../lld/questions";
import { sessionById } from "../lld/sessions";
import type { Track } from "./types";

const all = OPEN_CHAPTERS === lldChapters.length;

export const lld: Track = {
  id: "lld",
  chapters: lldChapters,
  openCount: OPEN_CHAPTERS,
  sessionById,
  items: questions.map((q) => ({
    chapter: q.chapter,
    key: `lld:${q.slug}`,
    num: `${q.chapter}.${questions.filter((o) => o.chapter === q.chapter).indexOf(q) + 1}`,
    title: q.title,
    difficulty: q.difficulty,
    href: hrefFor({ track: "lld", page: "question", slug: q.slug }),
    external: false,
  })),
  text: {
    roadmapIntro: `${lldChapters.length} low level design topics for interviews. ${all ? "Each has" : `Chapters 1–${OPEN_CHAPTERS} are open, each with`} a lesson, two interactive sessions and two design questions with worked solutions.${all ? "" : " The rest are coming soon."}`,
    practiceIntro:
      "Object design questions grouped by chapter. Sketch your classes first, then reveal the worked solution section by section.",
    practiceTitle: "Design questions",
    practiceHint:
      "Draw the classes on paper first, then open the question to compare with the worked solution.",
    tocSubtitle: all
      ? "lesson, two interactive sessions and design questions each"
      : `chapters 1–${OPEN_CHAPTERS} open, the rest coming soon`,
    costsTitle: "Principles at a glance",
    costsColumns: ["Idea", "In short"],
  },
};
