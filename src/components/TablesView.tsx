import type { Cell, TableView } from "../engine/types";

const show = (v: Cell) =>
  v === null ? (
    <span className="null">NULL</span>
  ) : typeof v === "number" ? (
    Math.round(v * 100) / 100
  ) : (
    v
  );

export function TablesView({ tables }: { tables: TableView[] }) {
  return (
    <div className="tables">
      {tables.map((t) => (
        <figure key={t.name}>
          <figcaption>{t.name}</figcaption>
          <table className="data-table">
            <thead>
              <tr>
                {t.columns.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.rows.map((row, i) => (
                <tr
                  key={i}
                  className={[
                    t.active?.includes(i) && "is-active",
                    t.found?.includes(i) && "is-found",
                    t.dim?.includes(i) && "is-dim",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {row.map((v, j) => (
                    <td key={j}>{show(v)}</td>
                  ))}
                </tr>
              ))}
              {!t.rows.length && (
                <tr>
                  <td className="empty" colSpan={t.columns.length}>
                    no rows
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </figure>
      ))}
    </div>
  );
}
