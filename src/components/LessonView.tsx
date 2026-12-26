import type { ReactNode } from "react";
import type { Lesson, LessonDepth } from "../content/lessonTypes";

/** Renders inline `code` and **bold** markers; everything else is plain text. */
export function Rich({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(
      m[1] !== undefined ? <code key={k++}>{m[1]}</code> : <strong key={k++}>{m[2]}</strong>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

/** Questions whose answers stay folded away until asked for. */
function Answers({ items }: { items: { q: string; a: string }[] }) {
  return (
    <>
      {items.map((x) => (
        <details key={x.q} className="qa">
          <summary>
            <Rich text={x.q} />
          </summary>
          <p>
            <Rich text={x.a} />
          </p>
        </details>
      ))}
    </>
  );
}

function Depth({ depth: { how, example, compare, interview } }: { depth: LessonDepth }) {
  return (
    <>
      <section>
        <h3>How it works</h3>
        <ol>
          {how.map((s) => (
            <li key={s}>
              <Rich text={s} />
            </li>
          ))}
        </ol>
      </section>
      <section className="example">
        <h3>Worked example: {example.title}</h3>
        <ol>
          {example.steps.map((s) => (
            <li key={s}>
              <Rich text={s} />
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h3>When to use what</h3>
        <div className="scroll-x">
          <table className="compare">
            <thead>
              <tr>
                {compare.columns.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {compare.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, i) => (
                    <td key={i}>
                      <Rich text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h3>In the interview</h3>
        <Answers items={interview} />
      </section>
    </>
  );
}

export function LessonView({
  lesson,
  costsTitle,
  costsColumns,
}: {
  lesson: Lesson;
  costsTitle: string;
  costsColumns: [string, string];
}) {
  return (
    <article className="lesson">
      <p className="lede">
        <Rich text={lesson.intro} />
      </p>

      {lesson.sections.map((s) => (
        <section key={s.heading}>
          <h3>{s.heading}</h3>
          {s.body.map((p, i) => (
            <p key={i}>
              <Rich text={p} />
            </p>
          ))}
          {s.bullets && (
            <ul>
              {s.bullets.map((b, i) => (
                <li key={i}>
                  <Rich text={b} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {lesson.deepDive && <Depth depth={lesson.deepDive} />}

      {lesson.interview && (
        <section>
          <h3>Interview questions</h3>
          <Answers items={lesson.interview} />
        </section>
      )}

      <div className="lesson-grid">
        <section>
          <h3>{costsTitle}</h3>
          <table className="costs">
            <thead>
              <tr>
                <th scope="col">{costsColumns[0]}</th>
                <th scope="col">{costsColumns[1]}</th>
              </tr>
            </thead>
            <tbody>
              {lesson.costs.map((c) => (
                <tr key={c.op}>
                  <td>
                    <Rich text={c.op} />
                    {c.note && <span className="muted"> · {c.note}</span>}
                  </td>
                  <td>
                    <code>{c.cost}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="pitfalls">
          <h3>Common pitfalls</h3>
          <ul>
            {lesson.pitfalls.map((p, i) => (
              <li key={i}>
                <Rich text={p} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}

export function SourcesView({ lesson }: { lesson: Lesson }) {
  return (
    <section className="lesson after">
      <h3>Sources and further reading</h3>
      <ul className="sources">
        {lesson.sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noreferrer">
              {s.title}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
