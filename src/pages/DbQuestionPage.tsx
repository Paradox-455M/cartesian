import { Rich } from "../components/LessonView";
import { MissingQuestion, QuestionShell } from "../components/QuestionShell";
import { TablesView } from "../components/TablesView";
import { dbChapters } from "../db/chapters";
import { questions } from "../db/questions";
import type { DbQuestion } from "../db/types";
import type { Solved } from "../hooks/useProgress";

const sectionsFor = (q: DbQuestion) => [
  {
    title: "Approach",
    body: () => (
      <ol>
        {q.approach.map((step) => (
          <li key={step}>
            <Rich text={step} />
          </li>
        ))}
      </ol>
    ),
  },
  { title: "Solution", body: () => <pre className="diagram-source">{q.solution}</pre> },
  { title: "Result", body: () => <TablesView tables={[{ name: "Result", ...q.result }]} /> },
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
}

export function DbQuestionPage({ slug, solved, onToggle }: Props) {
  const q = questions.find((x) => x.slug === slug);
  if (!q) return <MissingQuestion track="db" />;
  return (
    <QuestionShell
      track="db"
      question={q}
      chapterTitle={dbChapters[q.chapter - 1].title}
      intro={<TablesView tables={q.tables} />}
      sections={sectionsFor(q)}
      solved={solved}
      onToggle={onToggle}
    />
  );
}
