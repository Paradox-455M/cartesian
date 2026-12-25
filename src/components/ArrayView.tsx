import type { ArrayState } from "../engine/types";

export function ArrayView({ state }: { state: ArrayState }) {
  const { values, labels, pointers, active = [], found = [], settled = [], dim = [] } = state;
  const byIndex: Record<number, string[]> = {};
  for (const [name, idx] of Object.entries(pointers)) (byIndex[idx] ??= []).push(name);

  if (values.length === 0)
    return <p className="empty">Nothing to show yet. Add some values below.</p>;

  return (
    <div className="array" role="list" aria-label="Array state">
      {values.map((v, i) => {
        const cls = [
          "cell",
          found.includes(i) && "is-found",
          !found.includes(i) && active.includes(i) && "is-active",
          settled.includes(i) && "is-settled",
          dim.includes(i) && "is-dim",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <div key={i} className="slot" role="listitem">
            <span className="idx">{labels?.[i] ?? i}</span>
            <span className={cls}>{v ?? "·"}</span>
            <span className="ptrs">
              {byIndex[i]?.map((p) => (
                <span key={p} className={`ptr ptr-${p}`}>
                  ▲ {p}
                </span>
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}
