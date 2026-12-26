import { useState, type ReactNode } from "react";
import type { Difficulty } from "../content/problems";
import type { Solved } from "../hooks/useProgress";
import { hrefFor } from "../hooks/useRoute";
import { Rich } from "./LessonView";
import { DifficultyTag } from "./ProblemList";

type QuestionTrack = "hld" | "lld";

export function MissingQuestion({ track }: { track: QuestionTrack }) {
  return (
    <p className="muted empty-state">
      No such question. <a href={hrefFor({ track, page: "practice" })}>See all questions</a>.
    </p>
  );
}

interface Props {
  track: QuestionTrack;
  question: {
    chapter: number;
    slug: string;
    title: string;
    difficulty: Difficulty;
    prompt: string;
    sources: { title: string; url: string }[];
  };
  chapterTitle: string;
  /** Revealed one at a time; the one titled "Solution" gets its own button wording. */
  sections: { title: string; body(): ReactNode }[];
  solved: Solved;
  onToggle(key: string): void;
}

/** A design question: the prompt, then its worked answer behind reveal buttons. */
export function QuestionShell({
  track,
  question: q,
  chapterTitle,
  sections,
  solved,
  onToggle,
}: Props) {
  const [shown, setShown] = useState<string[]>([]);
  const key = `${track}:${q.slug}`;
  const done = !!solved[key];
  const all = shown.length === sections.length;

  return (
    <div className="question-page">
      <header className="chapter-head">
        <a className="crumb" href={hrefFor({ track, page: "chapter", n: q.chapter })}>
          Chapter {q.chapter} · {chapterTitle}
        </a>
        <h1>{q.title}</h1>
        <DifficultyTag d={q.difficulty} />
      </header>

      <article className="lesson">
        <p className="lede">
          <Rich text={q.prompt} />
        </p>
        <p className="muted">Work through each part yourself before revealing it.</p>
      </article>

      <div className="question-actions">
        <button className="ghost" onClick={() => setShown(all ? [] : sections.map((p) => p.title))}>
          {all ? "Hide all" : "Reveal all"}
        </button>
        <button className="ghost" aria-pressed={done} onClick={() => onToggle(key)}>
          {done ? "✓ Solved" : "Mark solved"}
        </button>
        <a className="ghost" href={hrefFor({ track, page: "practice" })}>
          All questions
        </a>
      </div>

      {sections.map((p) => {
        const open = shown.includes(p.title);
        return (
          <section key={p.title} className="lesson reveal">
            <button
              className="reveal-head"
              aria-expanded={open}
              onClick={() =>
                setShown(open ? shown.filter((t) => t !== p.title) : [...shown, p.title])
              }
            >
              <h3>{p.title}</h3>
              <span className="muted">
                {open ? "Hide" : p.title === "Solution" ? "Reveal solution" : "Reveal"}
              </span>
            </button>
            {open && p.body()}
          </section>
        );
      })}

      <section className="lesson after">
        <h3>Further reading</h3>
        <ul className="sources">
          {q.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
