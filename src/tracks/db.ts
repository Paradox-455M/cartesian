import { dbChapters, OPEN_CHAPTERS } from "../db/chapters";
import { questions } from "../db/questions";
import { sessionById } from "../db/sessions";
import { hrefFor } from "../hooks/useRoute";
import type { Track } from "./types";

const all = OPEN_CHAPTERS === dbChapters.length;

export const db: Track = {
  id: "db",
  chapters: dbChapters,
  openCount: OPEN_CHAPTERS,
  sessionById,
  items: questions.map((q) => ({
    chapter: q.chapter,
    key: `db:${q.slug}`,
    num: `${q.chapter}.${questions.filter((o) => o.chapter === q.chapter).indexOf(q) + 1}`,
    title: q.title,
    difficulty: q.difficulty,
    href: hrefFor({ track: "db", page: "question", slug: q.slug }),
    external: false,
  })),
  text: {
    roadmapIntro: `${dbChapters.length} database topics: SQL, schema design and how databases work inside. ${all ? "Each has" : `Chapters 1–${OPEN_CHAPTERS} are open, each with`} a lesson with interview questions, two interactive sessions and two problems with worked solutions.${all ? "" : " The rest are coming soon."}`,
    practiceIntro:
      "Database problems grouped by chapter. Write your query first, then reveal the worked solution section by section.",
    practiceTitle: "Database problems",
    practiceHint: "Write the query on paper or in your own database, then open the answer.",
    tocSubtitle: all
      ? "lesson, two interactive sessions and problems each"
      : `chapters 1–${OPEN_CHAPTERS} open, the rest coming soon`,
    costsTitle: "Clauses at a glance",
    costsColumns: ["Clause", "What it does"],
  },
};
