import type { Difficulty } from "../content/problems";
import type { PracticeItem } from "../tracks/types";
import { streaks, today, type Solved } from "../hooks/useProgress";
import { gameDays, useGame } from "../hooks/useGame";
import { useReviews } from "../hooks/useReviews";

const LEVELS: Difficulty[] = ["Easy", "Medium", "Hard"];

/** `items` must already be unique by key. */
export function StatsPanel({
  items,
  solved,
  onRandom,
}: {
  items: PracticeItem[];
  solved: Solved;
  onRandom?(): void;
}) {
  const total = items.length;
  const done = items.filter((p) => solved[p.key]).length;
  const per = LEVELS.map((d) => {
    const all = items.filter((p) => p.difficulty === d);
    return { d, total: all.length, done: all.filter((p) => solved[p.key]).length };
  });
  const { days } = useReviews();
  const { game } = useGame();
  // A day spent reviewing or playing keeps the streak going too.
  const { current, best } = streaks(solved, today(), [...days, ...gameDays(game)]);

  // Three arcs on one ring, each sized by that difficulty's share of all problems and filled by progress.
  const R = 42;
  const C = 2 * Math.PI * R;
  const GAP = 4;
  let offset = 0;
  const arcs = per.map(({ d, total: t, done: dn }) => {
    const len = t ? (t / total) * C - GAP : 0;
    const arc = { d, start: offset, len, fill: t ? (dn / t) * len : 0 };
    offset += t ? len + GAP : 0;
    return arc;
  });

  return (
    <aside className="stats" aria-label="Progress">
      <div className="stats-top">
        <dl className="stats-levels">
          {per.map(({ d, done: dn, total: t }) => (
            <div key={d}>
              <dt className={`diff-text-${d.toLowerCase()}`}>{d}</dt>
              <dd>
                {dn}
                <span className="muted">/{t}</span>
              </dd>
            </div>
          ))}
        </dl>
        <svg
          className="ring"
          viewBox="0 0 100 100"
          role="img"
          aria-label={`${done} of ${total} problems solved`}
        >
          {arcs.map((a) => (
            <g key={a.d} transform="rotate(-90 50 50)">
              <circle
                cx="50"
                cy="50"
                r={R}
                className={`ring-track ring-${a.d.toLowerCase()}`}
                strokeDasharray={`${a.len} ${C}`}
                strokeDashoffset={-a.start}
              />
              <circle
                cx="50"
                cy="50"
                r={R}
                className={`ring-fill ring-${a.d.toLowerCase()}`}
                strokeDasharray={`${a.fill} ${C}`}
                strokeDashoffset={-a.start}
              />
            </g>
          ))}
          <text x="50" y="49" className="ring-num">
            {done}
          </text>
          <text x="50" y="62" className="ring-sub">
            of {total} solved
          </text>
        </svg>
      </div>
      <div className="streaks">
        <div>
          <span className="muted">Current streak</span>
          <strong>
            {current} day{current === 1 ? "" : "s"}
          </strong>
        </div>
        <div>
          <span className="muted">Best streak</span>
          <strong>
            {best} day{best === 1 ? "" : "s"}
          </strong>
        </div>
      </div>
      {onRandom && done < total && (
        <button className="ghost wide" onClick={onRandom}>
          ⤨ Pick a random unsolved one
        </button>
      )}
      <p className="muted tiny">Progress is saved in this browser only.</p>
    </aside>
  );
}
