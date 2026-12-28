import type { Chapter } from "../content/chapters";
import { itemsFor, uniqueItems, type Track } from "../tracks/types";
import type { Solved } from "../hooks/useProgress";
import { hrefFor } from "../hooks/useRoute";
import { StatsPanel } from "../components/StatsPanel";

const NODE_W = 136;
const NODE_H = 54;
const COL = 152;
const ROW = 104;

/** Layer = longest prerequisite chain; nodes in a layer are spread evenly. */
export function layout(chapters: Chapter[]) {
  const layer: Record<number, number> = {};
  const depth = (n: number): number =>
    (layer[n] ??= Math.max(0, ...chapters[n - 1].requires.map((r) => depth(r) + 1)));
  chapters.forEach((c) => depth(c.n));
  const rows: number[][] = [];
  for (const c of chapters) (rows[layer[c.n]] ??= []).push(c.n);
  // Wide enough that the busiest row never overlaps; other rows spread across the same width.
  const width = Math.max(...rows.map((row) => row.length)) * COL;
  const pos: Record<number, { x: number; y: number }> = {};
  rows.forEach((row, r) =>
    row.forEach((n, k) => {
      pos[n] = { x: ((k + 0.5) / row.length) * width, y: 34 + r * ROW };
    }),
  );
  return { pos, width, height: 34 + rows.length * ROW - 30 };
}

export function RoadmapPage({
  track,
  solved,
  onRandom,
}: {
  track: Track;
  solved: Solved;
  onRandom(): void;
}) {
  const { chapters } = track;
  const { pos, width, height } = layout(chapters);
  return (
    <div className="roadmap-page">
      <header className="page-head">
        <h1>Roadmap</h1>
        <p className="muted">{track.text.roadmapIntro}</p>
      </header>
      <div className="roadmap-layout">
        {/* A phone gets a list: the graph is far wider than the screen. CSS shows one of the two. */}
        <ol className="roadmap-list" aria-label="Chapters">
          {chapters.map((c) => {
            const list = itemsFor(track, c.n);
            const done = list.filter((q) => solved[q.key]).length;
            const body = (
              <>
                <span className="rl-n">{String(c.n).padStart(2, "0")}</span>
                <span className="rl-title">{c.title}</span>
                <span className="rl-n">
                  {c.n <= track.openCount ? `${done}/${list.length}` : "soon"}
                </span>
                <progress value={done} max={list.length || 1} aria-hidden />
              </>
            );
            return (
              <li key={c.n}>
                {c.n <= track.openCount ? (
                  <a href={hrefFor({ track: track.id, page: "chapter", n: c.n })}>{body}</a>
                ) : (
                  <span>{body}</span>
                )}
              </li>
            );
          })}
        </ol>
        <div className="roadmap-scroll">
          <svg
            className="roadmap"
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="Topic roadmap"
          >
            {chapters.flatMap((c) =>
              c.requires.map((r) => {
                const a = pos[r];
                const b = pos[c.n];
                const y1 = a.y + NODE_H / 2;
                const y2 = b.y - NODE_H / 2;
                const my = (y1 + y2) / 2;
                return (
                  <path
                    key={`${r}-${c.n}`}
                    className="rm-edge"
                    d={`M${a.x},${y1} C${a.x},${my} ${b.x},${my} ${b.x},${y2}`}
                  />
                );
              }),
            )}
            {chapters.map((c) => {
              const p = pos[c.n];
              const list = itemsFor(track, c.n);
              const done = list.filter((q) => solved[q.key]).length;
              const frac = list.length ? done / list.length : 0;
              const open = c.n <= track.openCount;
              const body = (
                <>
                  <rect
                    x={p.x - NODE_W / 2}
                    y={p.y - NODE_H / 2}
                    width={NODE_W}
                    height={NODE_H}
                    rx={10}
                  />
                  <text x={p.x - NODE_W / 2 + 10} y={p.y - NODE_H / 2 + 13} className="rm-n">
                    {String(c.n).padStart(2, "0")}
                  </text>
                  <text
                    x={p.x - NODE_W / 2 + NODE_W - 10}
                    y={p.y - NODE_H / 2 + 13}
                    className="rm-n rm-count"
                  >
                    {open ? `${done}/${list.length}` : "soon"}
                  </text>
                  <text x={p.x} y={p.y + 5} className="rm-title">
                    {c.short ?? c.title}
                  </text>
                  <rect
                    x={p.x - NODE_W / 2 + 12}
                    y={p.y + 14}
                    width={NODE_W - 24}
                    height={4}
                    rx={2}
                    className="rm-track"
                  />
                  <rect
                    x={p.x - NODE_W / 2 + 12}
                    y={p.y + 14}
                    width={(NODE_W - 24) * frac}
                    height={4}
                    rx={2}
                    className="rm-fill"
                  />
                </>
              );
              return open ? (
                <a
                  key={c.n}
                  href={hrefFor({ track: track.id, page: "chapter", n: c.n })}
                  className={`rm-node${frac === 1 ? " is-complete" : ""}`}
                  aria-label={`${c.n}. ${c.title}: ${done} of ${list.length} solved`}
                >
                  {body}
                </a>
              ) : (
                <g
                  key={c.n}
                  className="rm-node is-soon"
                  aria-label={`${c.n}. ${c.title}: coming soon`}
                >
                  {body}
                </g>
              );
            })}
          </svg>
        </div>
        <StatsPanel items={uniqueItems(track)} solved={solved} onRandom={onRandom} />
      </div>
    </div>
  );
}
