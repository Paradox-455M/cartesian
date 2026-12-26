import { useEffect, type ReactNode } from "react";
import { Rich } from "../components/LessonView";
import { MermaidView, warmDiagram } from "../components/MermaidView";
import { MissingQuestion, QuestionShell } from "../components/QuestionShell";
import { toMermaid } from "../hld/mermaid";
import { hldChapters } from "../hld/chapters";
import { questions } from "../hld/questions";
import { deepDives } from "../hld/deepDives";
import { solutions } from "../hld/solutions";
import type { HldQuestion } from "../hld/types";
import type { Solved } from "../hooks/useProgress";

const Bullets = ({ items }: { items: string[] }) => (
  <ul>
    {items.map((t, i) => (
      <li key={i}>
        <Rich text={t} />
      </li>
    ))}
  </ul>
);

const parts: { title: string; body(q: HldQuestion): ReactNode }[] = [
  {
    title: "Requirements",
    body: (q) => (
      <>
        <h4>Functional</h4>
        <Bullets items={q.functional} />
        <h4>Non-functional</h4>
        <Bullets items={q.nonFunctional} />
      </>
    ),
  },
  {
    title: "Estimates",
    body: (q) => (
      <table className="costs">
        <tbody>
          {q.estimates.map((e) => (
            <tr key={e.label}>
              <td>{e.label}</td>
              <td>
                <Rich text={e.value} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    ),
  },
  { title: "API", body: (q) => <Bullets items={q.api} /> },
  { title: "Design notes", body: (q) => <Bullets items={q.design} /> },
  {
    title: "Trade-offs",
    body: (q) => (
      <table className="costs">
        <thead>
          <tr>
            <th scope="col">Choice</th>
            <th scope="col">You gain</th>
            <th scope="col">You pay</th>
          </tr>
        </thead>
        <tbody>
          {q.tradeoffs.map((t) => (
            <tr key={t.choice}>
              <td>
                <Rich text={t.choice} />
              </td>
              <td>
                <Rich text={t.gain} />
              </td>
              <td>
                <Rich text={t.cost} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    ),
  },
  {
    title: "Follow-ups",
    body: (q) => (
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

/** The brief solution comes first; the other sections are the detail behind it. */
function sectionsFor(q: HldQuestion) {
  const solution = solutions[q.slug];
  const depth = deepDives[q.slug];
  const deep = depth && {
    title: "Deep dives",
    body: () => (
      <>
        {depth.dives.map((d) => (
          <div key={d.title} className="dive">
            <h4>{d.title}</h4>
            <p>
              <Rich text={d.problem} />
            </p>
            <p>
              <strong>The obvious answer:</strong> <Rich text={d.naive} />
            </p>
            <p>
              <strong>Better:</strong> <Rich text={d.better} />
            </p>
            <p>
              <strong>What it costs:</strong> <Rich text={d.cost} />
            </p>
          </div>
        ))}
        <h4>What breaks first as traffic grows</h4>
        <p>
          <Rich text={depth.breaksFirst} />
        </p>
      </>
    ),
  };
  const written = parts.map((p) => ({ title: p.title, body: () => p.body(q) }));
  const design = parts.findIndex((p) => p.title === "Design notes") + 1;
  return [
    {
      title: "Solution",
      body: () => (
        <>
          <p>
            <Rich text={solution.overview} />
          </p>
          <MermaidView
            source={toMermaid(solution)}
            darkSource={toMermaid(solution, true)}
            label={`Architecture diagram: ${q.title}`}
          />
          <h4>How a request flows</h4>
          <ol className="flow">
            {solution.flow.map((step) => (
              <li key={step}>
                <Rich text={step} />
              </li>
            ))}
          </ol>
        </>
      ),
    },
    ...written.slice(0, design),
    ...(deep ? [deep] : []),
    ...written.slice(design),
  ];
}

interface Props {
  slug: string;
  solved: Solved;
  onToggle(key: string): void;
  mock?: boolean;
}

export function QuestionPage({ slug, solved, onToggle, mock }: Props) {
  const q = questions.find((x) => x.slug === slug);
  useEffect(() => {
    const solution = q && solutions[q.slug];
    return solution ? warmDiagram(toMermaid(solution), toMermaid(solution, true)) : undefined;
  }, [q]);
  if (!q) return <MissingQuestion track="hld" />;
  const chapter = hldChapters[q.chapter - 1];
  return (
    <QuestionShell
      track="hld"
      question={q}
      chapterTitle={chapter.title}
      sections={sectionsFor(q)}
      solved={solved}
      onToggle={onToggle}
      mock={mock}
    />
  );
}
