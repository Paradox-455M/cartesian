import { useRef, useState } from "react";
import { runInWorker } from "../db/run/client";
import { judge, MAX_ROWS, type Outcome, type Verdict } from "../db/run/engine";
import type { QueryProblem } from "../db/types";
import { TablesView } from "./TablesView";

const VERDICTS: Record<Verdict, string> = {
  correct: "✓ Correct on these rows.",
  order: "The right rows, in the wrong order. Check ORDER BY.",
  wrong: "Not the expected result yet.",
};

/** Write a query and run it on the problem's sample rows, in the browser. */
export function SqlEditor({ question: q }: { question: QueryProblem }) {
  const [sql, setSql] = useState("");
  const [outcome, setOutcome] = useState<Outcome>();
  const [running, setRunning] = useState(false);
  const [slow, setSlow] = useState(false);
  // What is in the box now, so that a verdict never lands under a query it was not for.
  const latest = useRef(sql);

  const run = async () => {
    if (running || !sql.trim()) return;
    setRunning(true);
    const result = await runInWorker(q.tables, sql, () => setSlow(true));
    if (latest.current === sql) setOutcome(result);
    setSlow(false);
    setRunning(false);
  };

  return (
    <section className="lesson sql-editor">
      <h3>Try it</h3>
      <p className="muted">
        Return the columns {q.result.columns.join(", ")}. Your query runs in SQLite, in this
        browser.
      </p>
      <textarea
        aria-label="Your SQL"
        value={sql}
        rows={8}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        placeholder="SELECT ..."
        onChange={(e) => {
          latest.current = e.target.value;
          setSql(e.target.value);
          setOutcome(undefined);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            void run();
          }
        }}
      />
      <div className="question-actions">
        <button className="ghost" onClick={() => void run()} disabled={running || !sql.trim()}>
          {running ? "Running…" : "Run query"}
        </button>
        <span className="muted">Ctrl or ⌘ + Enter</span>
      </div>
      <div aria-live="polite">
        {slow && (
          <p className="muted">
            SQLite is still downloading on a slow connection. If nothing happens, reload the page.
          </p>
        )}
        {outcome &&
          ("error" in outcome ? (
            <p className="sql-error">{outcome.error}</p>
          ) : (
            <>
              <p className="sql-verdict">
                {VERDICTS[outcome.truncated ? "wrong" : judge(outcome.rows, q.result.rows)]}
                {outcome.truncated && ` Showing the first ${MAX_ROWS} rows.`}
              </p>
              <TablesView
                tables={[{ name: "Your result", columns: outcome.columns, rows: outcome.rows }]}
              />
            </>
          ))}
      </div>
    </section>
  );
}
