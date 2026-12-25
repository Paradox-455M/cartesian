import type { ArchInput, ArchState } from "../engine/types";

const W = 20;
const H = 9;

/** Point where the line from `a` towards `b` leaves the box centred on `a`. */
function edgePoint(a: { x: number; y: number }, b: { x: number; y: number }, gap: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.min(
    (W / 2 + gap) / (Math.abs(dx) || 1e-6),
    (H / 2 + gap) / (Math.abs(dy) || 1e-6),
    0.5,
  );
  return { x: a.x + dx * t, y: a.y + dy * t };
}

export function ArchView({ input, state }: { input: ArchInput; state?: ArchState }) {
  const pos = Object.fromEntries(input.nodes.map((n) => [n.id, n]));
  const [from, to] = state?.hop ?? [];
  const height = Math.max(...input.nodes.map((n) => n.y)) + H / 2 + 6;
  const summary = input.nodes
    .map((n) => [n.label, state?.status?.[n.id], state?.notes?.[n.id]].filter(Boolean).join(" "))
    .join(", ");

  return (
    <svg
      className="arch"
      viewBox={`0 0 100 ${height}`}
      role="img"
      aria-label={`System diagram: ${summary}`}
    >
      <defs>
        <marker
          id="arch-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="4"
          markerHeight="4"
          orient="auto"
        >
          <path d="M0,0 L10,5 L0,10 z" className="arch-head" />
        </marker>
      </defs>
      {input.links.map(([a, b]) => {
        const p = edgePoint(pos[a], pos[b], 0);
        const q = edgePoint(pos[b], pos[a], 0);
        return <line key={`${a}-${b}`} className="arch-link" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
      })}
      {from &&
        to &&
        pos[from] &&
        pos[to] &&
        (() => {
          const p = edgePoint(pos[from], pos[to], 0.3);
          const q = edgePoint(pos[to], pos[from], 0.8);
          return (
            <line
              className="arch-hop"
              x1={p.x}
              y1={p.y}
              x2={q.x}
              y2={q.y}
              markerEnd="url(#arch-arrow)"
            />
          );
        })()}
      {input.nodes.map((n) => {
        const status = state?.status?.[n.id];
        return (
          <g
            key={n.id}
            className={`arch-node kind-${n.kind ?? "server"}${status ? ` is-${status}` : ""}`}
          >
            <rect
              x={n.x - W / 2}
              y={n.y - H / 2}
              width={W}
              height={H}
              rx={n.kind === "store" ? 4 : 1.6}
            />
            <text x={n.x} y={n.y + 0.9} className="arch-label">
              {n.label}
            </text>
            {(status === "down" ||
              (n.kind === "cache" && (status === "hit" || status === "miss"))) && (
              <text x={n.x} y={n.y - H / 2 - 1.2} className="arch-status">
                {status.toUpperCase()}
              </text>
            )}
            {state?.notes?.[n.id] && (
              <text x={n.x} y={n.y + H / 2 + 3} className="arch-note">
                {state.notes[n.id]}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
