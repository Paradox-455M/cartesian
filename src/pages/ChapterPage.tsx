import { useState } from "react";
import { LessonView, Rich, SourcesView } from "../components/LessonView";
import { ProblemList, ProgressBar } from "../components/ProblemList";
import { Session } from "../components/Session";
import type { Solved } from "../hooks/useProgress";
import { hrefFor } from "../hooks/useRoute";
import type { Lesson } from "../content/lessonTypes";
import { itemsFor, type Track } from "../tracks/types";

interface Props {
  track: Track;
  n: number;
  lesson: Lesson;
  solved: Solved;
  onToggle(slug: string): void;
  onOpenContents(): void;
  keysEnabled: boolean;
}

export function ChapterPage({
  track,
  n,
  lesson,
  solved,
  onToggle,
  onOpenContents,
  keysEnabled,
}: Props) {
  const { chapters } = track;
  const chapter = chapters[n - 1];
  const [picked, setPicked] = useState<string | null>(null);
  const activeId =
    picked && chapter.algorithmIds.includes(picked) ? picked : chapter.algorithmIds[0];
  const algo = track.sessionById(activeId)!;
  const list = itemsFor(track, n);
  const done = list.filter((p) => solved[p.key]).length;
  const prevCh = chapters[n - 2];
  const nextCh = n < track.openCount ? chapters[n] : undefined;

  return (
    <>
      <header className="chapter-head">
        <button className="crumb" onClick={onOpenContents}>
          Chapter {chapter.n} of {chapters.length}
        </button>
        <h1>{chapter.title}</h1>
        {chapter.requires.length > 0 && (
          <p className="muted builds-on">
            Builds on{" "}
            {chapter.requires.map((r, k) => (
              <span key={r}>
                {k > 0 && ", "}
                <a href={hrefFor({ track: track.id, page: "chapter", n: r })}>
                  {chapters[r - 1].title}
                </a>
              </span>
            ))}
          </p>
        )}
      </header>

      <LessonView
        lesson={lesson}
        costsTitle={track.text.costsTitle}
        costsColumns={track.text.costsColumns}
      />

      <section className="try" aria-labelledby="try-title">
        <div className="try-head">
          <h2 id="try-title">Interactive sessions</h2>
          <p>
            <Rich text={lesson.tryIt} />
          </p>
          <div className="tabs session-tabs" role="tablist" aria-label="Sessions in this chapter">
            {chapter.algorithmIds.map((id, k) => (
              <button
                key={id}
                role="tab"
                className="tab"
                aria-selected={id === activeId}
                onClick={() => setPicked(id)}
              >
                <span className="tab-n">{k + 1}</span> {track.sessionById(id)?.title}
              </button>
            ))}
          </div>
        </div>
        <Session
          key={algo.id}
          algo={algo}
          problemFor={track.problemFor}
          keysEnabled={keysEnabled}
        />
      </section>

      <section className="lesson after chapter-problems" aria-labelledby="lc-title">
        <div className="problems-head">
          <h3 id="lc-title">{track.text.practiceTitle}</h3>
          <span className="group-progress">
            <ProgressBar done={done} total={list.length} />
            <span className="muted">
              {done}/{list.length} solved
            </span>
          </span>
        </div>
        <p className="muted">{track.text.practiceHint}</p>
        <ProblemList items={list} solved={solved} onToggle={onToggle} />
      </section>

      <SourcesView lesson={lesson} />

      <nav className="pager" aria-label="Chapter pager">
        {prevCh ? (
          <a className="pager-btn" href={hrefFor({ track: track.id, page: "chapter", n: n - 1 })}>
            <span className="muted">← Previous</span>
            <span>
              {prevCh.n}. {prevCh.title}
            </span>
          </a>
        ) : (
          <span />
        )}
        {nextCh && (
          <a
            className="pager-btn next"
            href={hrefFor({ track: track.id, page: "chapter", n: n + 1 })}
          >
            <span className="muted">Next →</span>
            <span>
              {nextCh.n}. {nextCh.title}
            </span>
          </a>
        )}
      </nav>
    </>
  );
}
