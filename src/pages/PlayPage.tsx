import { useState } from "react";
import { CodePane } from "../components/CodePane";
import { ProgressBar } from "../components/ProblemList";
import { chapters } from "../content/chapters";
import { algorithms } from "../engine/registry";
import {
  DAILY_GOAL,
  gameDays,
  levelFor,
  recordBug,
  recordMiss,
  SCORED,
  totalXp,
  useGame,
  xpOn,
} from "../hooks/useGame";
import { streaks, today, type Solved } from "../hooks/useProgress";
import { useReviews } from "../hooks/useReviews";
import { hrefFor } from "../hooks/useRoute";
import { badges } from "../play/badges";
import { bugs, type Bug } from "../play/bugs";
import { breakSource, bugId, dailyBug } from "../play/puzzles";
import { MINUTES } from "../components/Interview";
import { pickQuestion } from "../play/interview";

const PLAY = hrefFor({ track: "dsa", page: "play" });
const puzzleHref = (b: Bug) => hrefFor({ track: "dsa", page: "play", puzzle: bugId(b) });
const algorithmOf = (b: Bug) => algorithms.find((a) => a.id === b.algorithm)!;

function Puzzle({ bug }: { bug: Bug }) {
  const { game } = useGame();
  const [wrong, setWrong] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const algo = algorithmOf(bug);
  const chapter = chapters.find((c) => c.algorithmIds.includes(algo.id))!;
  const id = bugId(bug);
  const daily = dailyBug(today()) === bug;
  const next = bugs.find((b) => b !== bug && !game.awards[`bug:${bugId(b)}`]);

  const choose = (line: number) => {
    if (shown) return;
    if (line === bug.line) {
      recordBug(id, daily);
      setShown(true);
    } else {
      recordMiss(id);
      setWrong([...wrong.filter((n) => n !== line), line]);
    }
  };
  const reveal = () => {
    recordMiss(id);
    setShown(true);
  };
  const found = shown && !!game.awards[`bug:${id}`];

  return (
    <div className="play-page">
      <header className="chapter-head">
        <a className="crumb" href={PLAY}>
          ← Play
        </a>
        <h1>Spot the bug: {algo.title}</h1>
        <p className="muted">
          {daily ? "Today's challenge. " : ""}One line is wrong. Click the line you think it is.
        </p>
      </header>

      <dl className="bug-io">
        <dt>Call</dt>
        <dd>
          <code>{bug.call}</code>
        </dd>
        <dt>Should return</dt>
        <dd>
          <code>{bug.expected}</code>
        </dd>
        <dt>But returns</dt>
        <dd>
          <code className="bad">{bug.actual}</code>
        </dd>
      </dl>

      <div className="panel">
        <CodePane
          source={breakSource(algo.source, bug)}
          frame={undefined}
          prevLine={undefined}
          onJumpToLine={choose}
          guessing={!shown}
        />
        <div className="bug-result" role="status">
          {shown ? (
            <p>
              <strong>{found ? "Found it." : "The bug was here."}</strong> Line {bug.line} should
              read <code>{algo.source.split("\n")[bug.line - 1].trim()}</code>
            </p>
          ) : wrong.length ? (
            <p>Line {wrong[wrong.length - 1]} is fine. Try another.</p>
          ) : (
            <p className="muted">
              Trace the call by hand and watch where it stops matching what you expect.
            </p>
          )}
        </div>
      </div>

      <div className="question-actions">
        {!shown && (
          <button className="ghost" onClick={reveal}>
            Show me
          </button>
        )}
        <a className="ghost" href={hrefFor({ track: "dsa", page: "chapter", n: chapter.n })}>
          Watch the correct version
        </a>
        {next && (
          <a className="ghost" href={puzzleHref(next)}>
            Next puzzle
          </a>
        )}
      </div>
    </div>
  );
}

/** The question lists are big, so they are fetched only when an interview starts. */
const questionLists: Record<"hld" | "lld" | "db", () => Promise<{ slug: string }[]>> = {
  hld: () => import("../hld/questions").then((m) => m.questions),
  lld: () => import("../lld/questions").then((m) => m.questions),
  // Only the design problems: a query is practice, not an interview.
  db: () => import("../db/questions").then((m) => m.questions.filter((q) => "ddl" in q)),
};

function Interviews() {
  const { game } = useGame();
  const [failed, setFailed] = useState(false);
  const startInterview = async (track: keyof typeof questionLists) => {
    try {
      const done = game.interviews
        .filter((i) => i.key.startsWith(`${track}:`))
        .map((i) => i.key.slice(track.length + 1));
      const { slug } = pickQuestion(await questionLists[track](), done);
      window.location.hash = hrefFor({ track, page: "question", slug, mock: true });
    } catch {
      setFailed(true);
    }
  };

  return (
    <section aria-labelledby="interview-title">
      <h2 id="interview-title">Mock interview</h2>
      <p className="muted">
        A random design question and {MINUTES} minutes. The answer stays hidden until you finish,
        then you score yourself.
      </p>
      <div className="question-actions">
        <button className="ghost" onClick={() => startInterview("hld")}>
          Start a system design interview
        </button>
        <button className="ghost" onClick={() => startInterview("lld")}>
          Start an object design interview
        </button>
        <button className="ghost" onClick={() => startInterview("db")}>
          Start a database design interview
        </button>
      </div>
      {failed && <p role="alert">Could not load the questions. Check your connection.</p>}
      {game.interviews.length > 0 && (
        <table className="costs">
          <thead>
            <tr>
              <th scope="col">Question</th>
              <th scope="col">Date</th>
              <th scope="col">Score</th>
            </tr>
          </thead>
          <tbody>
            {[...game.interviews]
              .reverse()
              .slice(0, 8)
              .map((i, n) => (
                <tr key={n}>
                  <td>
                    <a href={`#/${i.key.replace(":", "/question/")}`}>{i.title}</a>
                  </td>
                  <td>
                    {i.day} · {i.minutes} min
                  </td>
                  <td title={SCORED.map((s, j) => `${s} ${i.scores[j]}`).join(", ")}>
                    {i.scores.reduce((a, b) => a + b, 0)}/{SCORED.length * 2}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function Hub({ solved }: { solved: Solved }) {
  const { game } = useGame();
  const { days } = useReviews();
  const now = today();
  const xp = totalXp(game);
  const { level, from, to } = levelFor(xp);
  const earned = xpOn(game, now);
  const streak = streaks(solved, now, [...days, ...gameDays(game)]);
  const daily = dailyBug(now);
  const found = bugs.filter((b) => game.awards[`bug:${bugId(b)}`]).length;

  return (
    <div className="play-page">
      <header className="page-head">
        <h1>Play</h1>
        <p className="muted">
          Earn XP by predicting lines, finding bugs, passing reviews and mock interviews. Saved in
          this browser only.
        </p>
      </header>

      <div className="play-stats">
        <div>
          <span className="muted">Level</span>
          <strong>{level}</strong>
          <ProgressBar done={xp - from} total={to - from} label={`${xp} XP, next level at ${to}`} />
          <small className="muted">
            {xp} XP · {to - xp} to level {level + 1}
          </small>
        </div>
        <div>
          <span className="muted">Today</span>
          <strong>
            {earned} / {DAILY_GOAL} XP
          </strong>
          <ProgressBar
            done={Math.min(earned, DAILY_GOAL)}
            total={DAILY_GOAL}
            label={`${earned} of ${DAILY_GOAL} XP today`}
          />
          <small className="muted">{earned >= DAILY_GOAL ? "Goal reached." : "Daily goal"}</small>
        </div>
        <div>
          <span className="muted">Streak</span>
          <strong>
            {streak.current} day{streak.current === 1 ? "" : "s"}
          </strong>
          <small className="muted">best {streak.best}</small>
        </div>
      </div>

      <a className="daily-card" href={puzzleHref(daily)}>
        <span className="muted">Daily challenge</span>
        <strong>Spot the bug: {algorithmOf(daily).title}</strong>
        <span>{game.awards[`daily:${now}`] ? "✓ Done today" : "+20 bonus XP"}</span>
      </a>

      <Interviews />

      <section aria-labelledby="puzzles-title">
        <h2 id="puzzles-title">
          Spot the bug{" "}
          <span className="muted">
            {found}/{bugs.length}
          </span>
        </h2>
        <ul className="puzzle-list">
          {bugs.map((b, i) => {
            const got = !!game.awards[`bug:${bugId(b)}`];
            return (
              <li key={bugId(b)}>
                <a href={puzzleHref(b)} className={got ? "is-done" : undefined}>
                  <span className="muted">{i + 1}.</span> {algorithmOf(b).title}
                  {got && <span aria-label="solved"> ✓</span>}
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="badges-title">
        <h2 id="badges-title">Badges</h2>
        <ul className="badge-grid">
          {badges(game, solved, streak.best).map((b) => (
            <li key={b.name} className={b.got ? "is-got" : undefined}>
              <strong>
                {b.got ? "★" : "☆"} {b.name}
              </strong>
              <span className="muted">{b.how}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function PlayPage({ puzzle, solved }: { puzzle?: string; solved: Solved }) {
  const bug = bugs.find((b) => bugId(b) === puzzle);
  return bug ? <Puzzle key={puzzle} bug={bug} /> : <Hub solved={solved} />;
}
