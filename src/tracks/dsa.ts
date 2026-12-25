import { chapters } from "../content/chapters";
import { lessonFor } from "../content/lessons";
import { leetcodeUrl, problemBySlug, problems } from "../content/problems";
import { algorithmById } from "../engine/registry";
import { OPEN } from "./counts";
import { uniqueItems, type Track } from "./types";

export const dsa: Track = {
  id: "dsa",
  chapters,
  openCount: OPEN.dsa,
  lessonFor,
  sessionById: algorithmById,
  problemFor: (slug) => {
    const p = problemBySlug(slug);
    return p && { ...p, href: leetcodeUrl(p.slug) };
  },
  items: problems.map((p) => ({
    chapter: p.chapter,
    key: p.slug,
    num: String(p.id),
    title: p.title,
    difficulty: p.difficulty,
    href: leetcodeUrl(p.slug),
    external: true,
  })),
  text: {
    roadmapIntro:
      "22 topics, ordered by what each one builds on. Every chapter has a lesson, two interactive sessions and a set of LeetCode problems. Bars show how many of a chapter's problems you've solved.",
    practiceIntro: "",
    practiceTitle: "Practice on LeetCode",
    practiceHint:
      "Ordered from easiest to hardest. Tick a problem once you've solved it; progress shows on the roadmap.",
    tocSubtitle: "lesson, two interactive sessions and LeetCode practice each",
    costsTitle: "Costs at a glance",
    costsColumns: ["Operation", "Cost"],
  },
};
dsa.text.practiceIntro = `${uniqueItems(dsa).length} LeetCode problems grouped by chapter. Tick a problem once you've solved it on LeetCode; your progress feeds the roadmap and the streak.`;
