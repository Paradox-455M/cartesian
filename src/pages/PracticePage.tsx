import { useEffect, useMemo, useState } from "react";
import { DifficultyTag, ProblemList, ProgressBar } from "../components/ProblemList";
import { ReviewQueue } from "../components/ReviewQueue";
import { StatsPanel } from "../components/StatsPanel";
import type { Difficulty } from "../content/problems";
import type { Solved } from "../hooks/useProgress";
import { hrefFor } from "../hooks/useRoute";
import { itemsFor, uniqueItems, type Track } from "../tracks/types";

type Status = "all" | "todo" | "done";
const LEVELS: Difficulty[] = ["Easy", "Medium", "Hard"];

interface Props {
  track: Track;
  solved: Solved;
  onToggle(slug: string): void;
  onReset(): void;
  highlight: string | null;
  onRandom(): void;
}

export function PracticePage({ track, solved, onToggle, onReset, highlight, onRandom }: Props) {
  const [levels, setLevels] = useState<Difficulty[]>(LEVELS);
  const [status, setStatus] = useState<Status>("all");
  const [query, setQuery] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (highlight)
      document
        .getElementById(`problem-${highlight}`)
        ?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [highlight]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return track.items.filter(
      (p) =>
        levels.includes(p.difficulty) &&
        (status === "all" || (status === "done") === !!solved[p.key]) &&
        (!q || p.title.toLowerCase().includes(q) || p.num === q),
    );
  }, [track, levels, status, query, solved]);

  const toggleLevel = (d: Difficulty) =>
    setLevels((cur) =>
      cur.includes(d) ? (cur.length > 1 ? cur.filter((x) => x !== d) : cur) : [...cur, d],
    );

  return (
    <div className="practice-page">
      <header className="page-head">
        <h1>Practice</h1>
        <p className="muted">{track.text.practiceIntro}</p>
      </header>
      <div className="practice-layout">
        <div>
          <ReviewQueue items={uniqueItems(track)} solved={solved} />
          <div className="filters" role="group" aria-label="Filters">
            <input
              className="search"
              placeholder="Search by title or number"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search problems"
            />
            <div className="chips">
              {LEVELS.map((d) => (
                <button
                  key={d}
                  className={`chip-btn${levels.includes(d) ? " is-on" : ""}`}
                  aria-pressed={levels.includes(d)}
                  onClick={() => toggleLevel(d)}
                >
                  <DifficultyTag d={d} />
                </button>
              ))}
            </div>
            <div className="seg" role="radiogroup" aria-label="Status">
              {(["all", "todo", "done"] as Status[]).map((s) => (
                <button
                  key={s}
                  role="radio"
                  aria-checked={status === s}
                  className={status === s ? "is-on" : undefined}
                  onClick={() => setStatus(s)}
                >
                  {s === "all" ? "All" : s === "todo" ? "To do" : "Solved"}
                </button>
              ))}
            </div>
          </div>

          {track.chapters.map((c) => {
            const all = itemsFor(track, c.n);
            const rows = visible.filter((p) => p.chapter === c.n);
            if (!rows.length) return null;
            const done = all.filter((p) => solved[p.key]).length;
            return (
              <section key={c.n} className="practice-group">
                <header>
                  <a href={hrefFor({ track: track.id, page: "chapter", n: c.n })}>
                    <span className="muted">{c.n}.</span> {c.title}
                  </a>
                  <span className="group-progress">
                    <ProgressBar done={done} total={all.length} />
                    <span className="muted">
                      {done}/{all.length}
                    </span>
                  </span>
                </header>
                <ProblemList
                  items={rows}
                  solved={solved}
                  onToggle={onToggle}
                  highlight={highlight}
                />
              </section>
            );
          })}
          {!visible.length && <p className="muted empty-state">No problems match these filters.</p>}
        </div>
        <div className="practice-side">
          <StatsPanel items={uniqueItems(track)} solved={solved} onRandom={onRandom} />
          <button
            className={`ghost wide${confirmReset ? " danger" : ""}`}
            onClick={() =>
              confirmReset ? (onReset(), setConfirmReset(false)) : setConfirmReset(true)
            }
            onBlur={() => setConfirmReset(false)}
          >
            {confirmReset ? "Click again to erase all progress and points" : "Reset progress"}
          </button>
        </div>
      </div>
    </div>
  );
}
