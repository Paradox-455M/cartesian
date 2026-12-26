import { useEffect } from "react";
import { Rich } from "../components/LessonView";
import { MermaidView, warmDiagram } from "../components/MermaidView";
import { MissingQuestion, QuestionShell } from "../components/QuestionShell";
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

const schemaParts = (q: SchemaProblem) => [
  { title: "Requirements", body: () => <ul>{bullets(q.requirements)}</ul> },
  {
    title: "Solution",
    body: () => <MermaidView source={q.diagram} label={`Table diagram: ${q.title}`} />,
  },
  { title: "SQL", body: () => <pre className="diagram-source">{q.ddl}</pre> },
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
}

export function DbQuestionPage({ slug, solved, onToggle }: Props) {
  const q = questions.find((x) => x.slug === slug);
  useEffect(() => (q && "diagram" in q ? warmDiagram(q.diagram) : undefined), [q]);
  if (!q) return <MissingQuestion track="db" />;
  return (
    <QuestionShell
      track="db"
      question={q}
      chapterTitle={dbChapters[q.chapter - 1].title}
      intro={"tables" in q ? <TablesView tables={q.tables} /> : undefined}
      sections={"ddl" in q ? schemaParts(q) : queryParts(q)}
      solved={solved}
      onToggle={onToggle}
    />
  );
}
