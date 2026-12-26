import { Rich } from "../components/LessonView";
import { useEffect } from "react";
import { MermaidView, warmDiagram } from "../components/MermaidView";
import { MissingQuestion, QuestionShell } from "../components/QuestionShell";
import type { Solved } from "../hooks/useProgress";
import { lldChapters } from "../lld/chapters";
import { questions } from "../lld/questions";
import type { LldQuestion } from "../lld/types";

const Bullets = ({ items }: { items: string[] }) => (
  <ul>
    {items.map((t) => (
      <li key={t}>
        <Rich text={t} />
      </li>
    ))}
  </ul>
);

const Pairs = ({ columns, rows }: { columns: [string, string]; rows: [string, string][] }) => (
  <table className="costs">
    <thead>
      <tr>
        <th scope="col">{columns[0]}</th>
        <th scope="col">{columns[1]}</th>
      </tr>
    </thead>
    <tbody>
      {rows.map(([a, b]) => (
        <tr key={a}>
          <td>
            <Rich text={a} />
          </td>
          <td>
            <Rich text={b} />
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

const sectionsFor = (q: LldQuestion) => [
  { title: "Requirements", body: () => <Bullets items={q.requirements} /> },
  {
    title: "Classes and responsibilities",
    body: () => (
      <Pairs
        columns={["Class", "Responsible for"]}
        rows={q.classes.map((c) => [`\`${c.name}\``, c.role])}
      />
    ),
  },
  {
    title: "Solution",
    body: () => <MermaidView source={q.diagram} label={`Class diagram: ${q.title}`} />,
  },
  {
    title: "Patterns and principles",
    body: () => <Pairs columns={["Used", "Why"]} rows={q.patterns.map((p) => [p.name, p.why])} />,
  },
  {
    title: "Python skeleton",
    body: () => <pre className="diagram-source">{q.code}</pre>,
  },
  {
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
  },
];

interface Props {
  slug: string;
  solved: Solved;
  onToggle(key: string): void;
  mock?: boolean;
}

export function LldQuestionPage({ slug, solved, onToggle, mock }: Props) {
  const q = questions.find((x) => x.slug === slug);
  useEffect(() => (q ? warmDiagram(q.diagram) : undefined), [q]);
  if (!q) return <MissingQuestion track="lld" />;
  return (
    <QuestionShell
      track="lld"
      question={q}
      chapterTitle={lldChapters[q.chapter - 1].title}
      sections={sectionsFor(q)}
      solved={solved}
      onToggle={onToggle}
      mock={mock}
    />
  );
}
