import { hldChapters, OPEN_CHAPTERS } from "../hld/chapters";
import { hldLessonFor } from "../hld/lessons";
import { questions } from "../hld/questions";
import { scenarioById } from "../hld/scenarios";
import { hrefFor } from "../hooks/useRoute";
import type { Track } from "./types";

const all = OPEN_CHAPTERS === hldChapters.length;
const openText = all ? "Each has" : `Chapters 1–${OPEN_CHAPTERS} are open, each with`;

export const hld: Track = {
  id: "hld",
  chapters: hldChapters,
  openCount: OPEN_CHAPTERS,
  lessonFor: hldLessonFor,
  sessionById: scenarioById,
  items: questions.map((q) => ({
    chapter: q.chapter,
    key: `hld:${q.slug}`,
    num: `${q.chapter}.${questions.filter((o) => o.chapter === q.chapter).indexOf(q) + 1}`,
    title: q.title,
    difficulty: q.difficulty,
    href: hrefFor({ track: "hld", page: "question", slug: q.slug }),
    external: false,
  })),
  text: {
    roadmapIntro: `${hldChapters.length} system design topics, ordered by what each one builds on. ${openText} a lesson, two interactive sessions and two design questions with worked solutions.${all ? "" : " The rest are coming soon."}`,
    practiceIntro:
      "Design questions grouped by chapter. Try each one yourself, reveal the worked solution section by section, then mark it solved.",
    practiceTitle: "Design questions",
    practiceHint:
      "Answer on paper first, then open the question to compare with the worked solution.",
    tocSubtitle: all
      ? "lesson, two interactive sessions and design questions each"
      : `chapters 1–${OPEN_CHAPTERS} open, the rest coming soon`,
    costsTitle: "Numbers to know",
    costsColumns: ["Quantity", "Rough value"],
  },
};
