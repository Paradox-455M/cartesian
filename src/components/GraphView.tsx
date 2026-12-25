import type { GraphInput, GraphState } from "../engine/types";

interface Props {
  input: GraphInput;
  state: GraphState | undefined;
  weighted: boolean;
  directed?: boolean;
  onPickSource?(id: string): void;
}

const R = 4.2;
const same = (a: [string, string] | undefined, x: string, y: string) =>
  !!a && ((a[0] === x && a[1] === y) || (a[0] === y && a[1] === x));
const among = (list: [string, string][] | undefined, x: string, y: string) =>
  !!list?.some((e) => same(e, x, y));

export function GraphView({ input, state, weighted, directed = false, onPickSource }: Props) {
  const pos = Object.fromEntries(input.nodes.map((n) => [n.id, n]));
  const pick = onPickSource;

  return (
    <svg className="graph" viewBox="0 0 100 74" role="img" aria-label="Graph state">
      {directed && (
        <defs>
          <marker
            id="arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="4"
            markerHeight="4"
            orient="auto-start-reverse"
          >
            <path d="M0,0 L10,5 L0,10 z" className="arrow-head" />
          </marker>
        </defs>
      )}
      {input.edges.map((e) => {
        const a = pos[e.from];
        const b = pos[e.to];
        const cls = same(state?.activeEdge, e.from, e.to)
          ? "edge is-active"
          : among(state?.treeEdges, e.from, e.to)
            ? "edge is-tree"
            : among(state?.rejected, e.from, e.to)
              ? "edge is-rejected"
              : "edge";
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        return (
          <g key={`${e.from}-${e.to}`} className={cls}>
            {directed ? (
              (() => {
                // Stop the line at the target's rim so the arrowhead stays visible.
                const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
                const ex = b.x - ((b.x - a.x) / len) * (R + 0.8);
                const ey = b.y - ((b.y - a.y) / len) * (R + 0.8);
                return <line x1={a.x} y1={a.y} x2={ex} y2={ey} markerEnd="url(#arrow)" />;
              })()
            ) : (
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
            )}
            {weighted && (
              <>
                <rect x={mx - 2.6} y={my - 2.4} width={5.2} height={4.4} rx={1} className="w-bg" />
                <text x={mx} y={my + 1.1} className="w">
                  {e.w}
                </text>
              </>
            )}
          </g>
        );
      })}
      {input.nodes.map((n) => {
        const label = state?.labels[n.id];
        const cls = [
          "node",
          state?.visited.includes(n.id) && "is-visited",
          state?.current === n.id && "is-current",
          pick && input.source === n.id && "is-source",
          pick && "is-pickable",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <g
            key={n.id}
            className={cls}
            onClick={pick && (() => pick(n.id))}
            role={pick ? "button" : undefined}
            tabIndex={pick ? 0 : undefined}
            aria-label={`Vertex ${n.id}${label ? `, ${label}` : ""}${pick ? ". Click to make it the source." : ""}`}
            onKeyDown={pick && ((e) => (e.key === "Enter" || e.key === " ") && pick(n.id))}
          >
            <circle cx={n.x} cy={n.y} r={R} />
            <text x={n.x} y={n.y + 1.3} className="label">
              {n.id}
            </text>
            {label && (
              <text x={n.x} y={n.y - R - 1.4} className="dist">
                {label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
