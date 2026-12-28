import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { PageViews } from "./components/PageViews";
import { TableOfContents } from "./components/TableOfContents";
import { useLoaded } from "./hooks/useLoaded";
import { PracticePage } from "./pages/PracticePage";
import { DAILY_GOAL, useGame, xpOn } from "./hooks/useGame";
import { today, useProgress } from "./hooks/useProgress";
import { useReviews } from "./hooks/useReviews";
import { hrefFor, useRoute } from "./hooks/useRoute";
import { RoadmapPage } from "./pages/RoadmapPage";
import { useTrack } from "./tracks";
import { lessonLoaders } from "./tracks/lessons";
import { OPEN } from "./tracks/counts";
import { TRACK_IDS, uniqueItems } from "./tracks/types";

const loadChapterPage = () => import("./pages/ChapterPage").then((m) => m.ChapterPage);
const LldQuestionPage = lazy(() =>
  import("./pages/LldQuestionPage").then((m) => ({ default: m.LldQuestionPage })),
);
const DbQuestionPage = lazy(() =>
  import("./pages/DbQuestionPage").then((m) => ({ default: m.DbQuestionPage })),
);
const DsaQuestionPage = lazy(() =>
  import("./pages/DsaQuestionPage").then((m) => ({ default: m.DsaQuestionPage })),
);
const PlayPage = lazy(() => import("./pages/PlayPage").then((m) => ({ default: m.PlayPage })));
/** Carries the HLD questions, so it is downloaded with that track rather than up front. */
const QuestionPage = lazy(() =>
  import("./pages/QuestionPage").then((m) => ({ default: m.QuestionPage })),
);

const loading = (
  <p className="muted empty-state" role="status">
    Loading…
  </p>
);

/** A new issue naming the page it was opened from. */
const reportUrl = (page: string) =>
  "https://github.com/Paradox-455M/cartesian/issues/new?" +
  new URLSearchParams({ title: `Mistake on ${page || "the home page"}: ` });

export default function App() {
  const [route, go] = useRoute();
  const { solved, toggle, reset } = useProgress();
  const { reset: resetReviews } = useReviews();
  const { game, reset: resetGame } = useGame();
  const resetAll = useCallback(() => {
    reset();
    resetReviews();
    resetGame();
  }, [reset, resetReviews, resetGame]);
  const earned = xpOn(game, today());
  const [tocOpen, setTocOpen] = useState(false);
  const [highlight, setHighlight] = useState<string | null>(null);
  const closeToc = useCallback(() => setTocOpen(false), []);
  const id = route.track;
  const { track, failed } = useTrack(id);

  // Asked for together with the track, so that none of the three waits for another.
  const inChapter = route.page === "chapter";
  const chapterPage = useLoaded(inChapter ? loadChapterPage : null);
  const lessons = useLoaded(inChapter ? lessonLoaders[id] : null);
  const ChapterPage = chapterPage.value;
  const lessonFor = lessons.value;
  const ready = track && (!inChapter || (ChapterPage && lessonFor));

  const pageName =
    route.page === "chapter"
      ? track?.chapters[route.n - 1]?.title
      : route.page === "play"
        ? "Play"
        : route.page === "question"
          ? track?.items.find((p) => p.key === route.slug || p.key === `${id}:${route.slug}`)?.title
          : route.page === "practice"
            ? `${id.toUpperCase()} practice`
            : `${id.toUpperCase()} roadmap`;
  useEffect(() => {
    document.title = pageName ? `${pageName} · Algo Playback` : "Algo Playback";
  }, [pageName]);

  const pickRandom = () => {
    if (!track) return;
    const todo = uniqueItems(track).filter((p) => !solved[p.key]);
    if (!todo.length) return;
    setHighlight(todo[Math.floor(Math.random() * todo.length)].key);
    go({ track: id, page: "practice" });
  };

  const n = route.page === "chapter" ? route.n : null;
  const last = OPEN[id];

  return (
    <div className="app">
      <header className="top">
        <a className="brand" href={hrefFor({ track: id, page: "roadmap" })}>
          <span className="logo" aria-hidden>
            ⟲
          </span>
          <span>
            <span className="brand-name">Algo Playback</span>
            <span className="muted brand-sub">
              An interactive handbook of algorithms and software design
            </span>
          </span>
        </a>
        <nav className="main-nav" aria-label="Main">
          <span className="track-switch" role="group" aria-label="Track">
            {TRACK_IDS.map((t) => (
              <a
                key={t}
                href={hrefFor({ track: t, page: "roadmap" })}
                aria-current={t === id && route.page !== "play" ? "true" : undefined}
              >
                {t.toUpperCase()}
              </a>
            ))}
          </span>
          <a
            href={hrefFor({ track: id, page: "roadmap" })}
            aria-current={route.page === "roadmap" ? "page" : undefined}
          >
            Roadmap
          </a>
          <a
            href={hrefFor({ track: id, page: "practice" })}
            aria-current={route.page === "practice" ? "page" : undefined}
          >
            Practice
          </a>
          <a
            href={hrefFor({ track: "dsa", page: "play" })}
            aria-current={route.page === "play" ? "page" : undefined}
          >
            Play
            {earned > 0 && (
              <span className="xp-chip" title="XP earned today, out of the daily goal">
                {earned}/{DAILY_GOAL}
              </span>
            )}
          </a>
        </nav>
        <div className="top-tools">
          <button
            className="toc-trigger"
            aria-label="Contents"
            onClick={() => setTocOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={tocOpen}
          >
            ☰<span className="toc-label"> Contents</span>
          </button>
          {n !== null && (
            <span className="chapter-step">
              <a
                className={`ghost${n <= 1 ? " is-disabled" : ""}`}
                href={hrefFor({ track: id, page: "chapter", n: Math.max(1, n - 1) })}
                aria-label="Previous chapter"
                aria-disabled={n <= 1}
              >
                ←
              </a>
              <a
                className={`ghost${n >= last ? " is-disabled" : ""}`}
                href={hrefFor({ track: id, page: "chapter", n: Math.min(last, n + 1) })}
                aria-label="Next chapter"
                aria-disabled={n >= last}
              >
                →
              </a>
            </span>
          )}
        </div>
      </header>

      {!ready ? (
        failed || chapterPage.failed || lessons.failed ? (
          <p className="muted empty-state" role="alert">
            This section could not be downloaded.{" "}
            <button className="ghost" onClick={() => window.location.reload()}>
              Reload
            </button>
          </p>
        ) : (
          loading
        )
      ) : (
        <>
          <ErrorBoundary key={window.location.hash}>
            <Suspense fallback={loading}>
              {route.page === "roadmap" && (
                <RoadmapPage track={track} solved={solved} onRandom={pickRandom} />
              )}
              {route.page === "play" && <PlayPage puzzle={route.puzzle} solved={solved} />}
              {route.page === "practice" && (
                <PracticePage
                  key={id}
                  track={track}
                  solved={solved}
                  onToggle={toggle}
                  onReset={resetAll}
                  highlight={highlight}
                  onRandom={pickRandom}
                />
              )}
              {route.page === "chapter" && ChapterPage && lessonFor && (
                <ChapterPage
                  key={`${id}-${route.n}`}
                  track={track}
                  n={route.n}
                  lesson={lessonFor(route.n)!}
                  solved={solved}
                  onToggle={toggle}
                  onOpenContents={() => setTocOpen(true)}
                  keysEnabled={!tocOpen}
                />
              )}
              {route.page === "question" &&
                (route.track === "dsa" ? (
                  <DsaQuestionPage
                    key={route.slug}
                    slug={route.slug}
                    solved={solved}
                    onToggle={toggle}
                  />
                ) : route.track === "db" ? (
                  <DbQuestionPage
                    key={route.slug}
                    mock={route.mock}
                    slug={route.slug}
                    solved={solved}
                    onToggle={toggle}
                  />
                ) : route.track === "lld" ? (
                  <LldQuestionPage
                    key={route.slug}
                    mock={route.mock}
                    slug={route.slug}
                    solved={solved}
                    onToggle={toggle}
                  />
                ) : (
                  <QuestionPage
                    key={route.slug}
                    mock={route.mock}
                    slug={route.slug}
                    solved={solved}
                    onToggle={toggle}
                  />
                ))}
            </Suspense>
          </ErrorBoundary>

          <TableOfContents
            track={track}
            open={tocOpen}
            current={n}
            solved={solved}
            onSelect={(c) => go({ track: id, page: "chapter", n: c })}
            onClose={closeToc}
          />
        </>
      )}

      <footer className="site-footer muted">
        Found a mistake?{" "}
        <a href={reportUrl(window.location.hash)} target="_blank" rel="noreferrer">
          Report it on GitHub
        </a>
      </footer>
      <PageViews route={route} />
    </div>
  );
}
