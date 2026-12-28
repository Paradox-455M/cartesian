import type { Difficulty } from "../content/problems";
import type { PracticeItem } from "../tracks/types";
import type { Solved } from "../hooks/useProgress";

interface Props {
  items: PracticeItem[];
  solved: Solved;
  onToggle(key: string): void;
  highlight?: string | null;
}

export function DifficultyTag({ d }: { d: Difficulty }) {
  return <span className={`diff diff-${d.toLowerCase()}`}>{d}</span>;
}

export function ProblemList({ items, solved, onToggle, highlight }: Props) {
  return (
    <ul className="problems">
      {items.map((p) => {
        const done = !!solved[p.key];
        return (
          <li
            key={`${p.chapter}-${p.key}`}
            id={`problem-${p.key}`}
            className={`${done ? "is-done" : ""}${highlight === p.key ? " is-highlight" : ""}`}
          >
            <label className="check">
              <input
                type="checkbox"
                checked={done}
                onChange={() => onToggle(p.key)}
                aria-label={`Mark ${p.title} as solved`}
              />
              <span aria-hidden>✓</span>
            </label>
            <a
              className="problem-title"
              href={p.href}
              {...(p.external ? { target: "_blank", rel: "noreferrer" } : {})}
            >
              <span className="pid">{p.num}.</span> {p.title}{" "}
              {p.external && (
                <span className="ext" aria-hidden>
                  ↗
                </span>
              )}
            </a>
            {p.solutionHref && (
              <a
                className="solution-link"
                href={p.solutionHref}
                aria-label={`Solution: ${p.title}`}
              >
                Solution
              </a>
            )}
            <DifficultyTag d={p.difficulty} />
          </li>
        );
      })}
    </ul>
  );
}

export function ProgressBar({
  done,
  total,
  label,
}: {
  done: number;
  total: number;
  label?: string;
}) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <span
      className="pbar"
      role="progressbar"
      aria-valuenow={done}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-label={label ?? `${done} of ${total} solved`}
    >
      <span className="pbar-fill" style={{ width: `${pct}%` }} />
    </span>
  );
}
