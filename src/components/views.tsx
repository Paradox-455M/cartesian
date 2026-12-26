import type { Coord, GridState, ListState, StacksState, TreeState } from "../engine/types";
import { show } from "../engine/helpers";

const has = (list: Coord[] | undefined, r: number, c: number) =>
  !!list?.some(([a, b]) => a === r && b === c);
const cls = (...xs: (string | false | undefined)[]) => xs.filter(Boolean).join(" ");

export function GridView({ state }: { state: GridState }) {
  const { cells, rowLabels, colLabels, active, found, marked, bad } = state;
  return (
    <table className="grid" aria-label="Grid state">
      {colLabels && (
        <thead>
          <tr>
            {rowLabels && <th />}
            {colLabels.map((l, c) => (
              <th key={c} scope="col">
                {l}
              </th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>
        {cells.map((row, r) => (
          <tr key={r}>
            {rowLabels && <th scope="row">{rowLabels[r]}</th>}
            {row.map((v, c) => (
              <td
                key={c}
                className={cls(
                  has(found, r, c) && "is-found",
                  !has(found, r, c) && has(bad, r, c) && "is-bad",
                  !has(found, r, c) && !has(bad, r, c) && has(active, r, c) && "is-active",
                  has(marked, r, c) && "is-marked",
                )}
              >
                {v ?? ""}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function TreeView({ state }: { state: TreeState }) {
  const { nodes, active = [], visited = [], found = [], boxes } = state;
  if (!nodes.length) return <p className="empty">The tree is empty.</p>;
  const depth = Math.max(...nodes.map((n) => n.y)) + 1;
  const H = 14 + depth * 15;
  const pos = new Map(nodes.map((n) => [n.id, { x: n.x, y: 8 + n.y * 15 }]));
  const r = nodes.length > 20 ? 3.4 : 4.2;
  return (
    <svg className="tree" viewBox={`0 0 100 ${H}`} role="img" aria-label="Tree state">
      {nodes.map((n) => {
        if (n.parent === null || !pos.has(n.parent)) return null;
        const a = pos.get(n.parent)!;
        const b = pos.get(n.id)!;
        return (
          <line
            key={`e${n.id}`}
            className={cls("t-edge", visited.includes(n.id) && "is-path")}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
          />
        );
      })}
      {nodes.map((n) => {
        const p = pos.get(n.id)!;
        return (
          <g
            key={n.id}
            className={cls(
              "t-node",
              visited.includes(n.id) && "is-visited",
              active.includes(n.id) && "is-active",
              found.includes(n.id) && "is-found",
            )}
          >
            {n.terminal && <circle cx={p.x} cy={p.y} r={r + 1.3} className="t-ring" />}
            {boxes ? (
              <rect
                x={p.x - (n.label.length + 3) * 0.8}
                y={p.y - 3.4}
                width={(n.label.length + 3) * 1.6}
                height={6.8}
                rx={1}
              />
            ) : (
              <circle cx={p.x} cy={p.y} r={r} />
            )}
            <text x={p.x} y={p.y + 1.25}>
              {n.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function ListView({ state }: { state: ListState }) {
  const { values, next, pointers } = state;
  const at: Record<number, string[]> = {};
  const nulls: string[] = [];
  for (const [k, v] of Object.entries(pointers)) (v === null ? nulls : (at[v] ??= [])).push(k);
  if (!values.length) return <p className="empty">The list is empty.</p>;
  return (
    <div className="llist" aria-label="Linked list state">
      {values.map((v, i) => (
        <div key={i} className="ll-item">
          {i > 0 && (
            <span className="ll-link" aria-hidden>
              {next[i - 1] === i ? "→" : next[i] === i - 1 ? "←" : ""}
            </span>
          )}
          <div className="ll-col">
            <div
              className={cls(
                "ll-node",
                at[i]?.includes("curr") && "is-active",
                at[i]?.includes("prev") && "is-prev",
              )}
            >
              <span className="ll-val">{v}</span>
              <span className="ll-next">
                {next[i] === null
                  ? "∅"
                  : next[i] === i + 1 || next[i] === i - 1
                    ? "•"
                    : `↩${next[i]}`}
              </span>
            </div>
            <span className="ptrs">
              {at[i]?.map((p) => (
                <span key={p} className={`ptr ptr-${p}`}>
                  ▲ {p}
                </span>
              ))}
            </span>
          </div>
        </div>
      ))}
      {nulls.length > 0 && <span className="ll-nulls">{nulls.join(", ")} = None</span>}
    </div>
  );
}

export function StacksView({ state }: { state: StacksState }) {
  const max = Math.max(
    1,
    ...state.stacks.flatMap((s) => s.items.map((v) => (typeof v === "number" ? v : 1))),
  );
  return (
    <div className={cls("stacks", state.discs && "is-discs")}>
      {state.stacks.map((s) => (
        <div key={s.label} className={cls("stack", state.active === s.label && "is-active")}>
          <div className="stack-body">
            {s.items.length === 0 && !state.discs && (
              <span className="muted stack-empty">empty</span>
            )}
            {[...s.items].reverse().map((v, k) =>
              state.discs ? (
                <span key={k} className="disc" style={{ width: `${28 + (Number(v) / max) * 72}%` }}>
                  {show(v)}
                </span>
              ) : (
                <span key={k} className={cls("stack-item", k === 0 && "is-top")}>
                  {show(v)}
                </span>
              ),
            )}
          </div>
          <span className="stack-label">{s.label}</span>
        </div>
      ))}
    </div>
  );
}
