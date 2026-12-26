import { useEffect } from "react";
import { Rich } from "../components/LessonView";
import { MermaidView, warmDiagram } from "../components/MermaidView";
import { MissingQuestion, QuestionShell } from "../components/QuestionShell";
import { SqlEditor } from "../components/SqlEditor";
import { TablesView } from "../components/TablesView";
import { dbChapters } from "../db/chapters";
import { questions } from "../db/questions";
import type { DbQuestion, QueryProblem, SchemaProblem } from "../db/types";
import type { Solved } from "../hooks/useProgress";

const bullets = (items: string[]) =>
  items.map((item) => (
    <li key={item}>
      <Rich text={item} />
    </li>
  ));

const followUps = (q: DbQuestion) => ({
  title: "Follow-ups",
  body: () => (
    <dl className="followups">
      {q.followUps.map((f) => (
        <div key={f.q}>
          <dt>
            <Rich text={f.q} />
          </dt>
          <dd>
            <Rich text={f.a} />
          </dd>
        </div>
      ))}
    </dl>
  ),
});

const queryParts = (q: QueryProblem) => [
  { title: "Approach", body: () => <ol>{bullets(q.approach)}</ol> },
  { title: "Solution", body: () => <pre className="diagram-source">{q.solution}</pre> },
  { title: "Result", body: () => <TablesView tables={[{ name: "Result", ...q.result }]} /> },
  followUps(q),
];

const Code = ({ text }: { text: string }) => <pre className="diagram-source">{text}</pre>;

const Plans = ({ plans }: { plans: NonNullable<SchemaProblem["plans"]> }) => (
  <>
    {plans.map((p) => (
      <div key={p.sql}>
        <Code text={p.sql} />
        <p className="muted">
          {p.uses ? (
            <>
              SQLite uses the index <code>{p.uses}</code>.
            </>
          ) : (
            "SQLite has to read every row."
          )}
        </p>
      </div>
    ))}
  </>
);

const Runs = ({ q }: { q: SchemaProblem }) => (
  <p className="muted">
    {q.sqliteOnly
      ? "Written for SQLite: parts of this need different syntax elsewhere."
      : "Checked on SQLite and PostgreSQL. Not on MySQL, which needs changes for some of this syntax."}
  </p>
);

/** With a diagram, it is the solution and the SQL follows; without one, the SQL is the answer. */
const schemaParts = (q: SchemaProblem) => [
  { title: "Requirements", body: () => <ul>{bullets(q.requirements)}</ul> },
  ...(q.diagram
    ? [
        {
          title: "Solution",
          body: () => <MermaidView source={q.diagram!} label={`Table diagram: ${q.title}`} />,
        },
        {
          title: "SQL",
          body: () => (
            <>
              <Runs q={q} />
              <Code text={q.ddl} />
            </>
          ),
        },
      ]
    : [
        {
          title: "Solution",
          body: () => (
            <>
              <Runs q={q} />
              <Code text={q.ddl} />
            </>
          ),
        },
      ]),
  ...(q.plans ? [{ title: "Query plans", body: () => <Plans plans={q.plans!} /> }] : []),
  {
    title: "Trade-offs",
    body: () => (
      <dl className="followups">
        {q.tradeoffs.map((t) => (
          <div key={t.choice}>
            <dt>
              <Rich text={t.choice} />
            </dt>
            <dd>
              <Rich text={t.why} />
            </dd>
          </div>
        ))}
      </dl>
    ),
  },
  followUps(q),
];

interface Props {
  slug: string;
  solved: Solved;
  onToggle(key: string): void;
  mock?: boolean;
}

export function DbQuestionPage({ slug, solved, onToggle, mock }: Props) {
  const q = questions.find((x) => x.slug === slug);
  useEffect(() => (q && "diagram" in q && q.diagram ? warmDiagram(q.diagram) : undefined), [q]);
  if (!q) return <MissingQuestion track="db" />;
  return (
    <QuestionShell
      track="db"
      question={q}
      chapterTitle={dbChapters[q.chapter - 1].title}
      intro={
        "tables" in q ? (
          <>
            <div className="lesson">
              <TablesView tables={q.tables} />
            </div>
            <SqlEditor key={q.slug} question={q} />
          </>
        ) : undefined
      }
      sections={"ddl" in q ? schemaParts(q) : queryParts(q)}
      solved={solved}
      onToggle={onToggle}
      mock={mock}
    />
  );
}
