import { Rich } from "../components/LessonView";
import { MissingQuestion, QuestionShell } from "../components/QuestionShell";
import { chapters } from "../content/chapters";
import { leetcodeUrl, problems } from "../content/problems";
import { solutions } from "../content/solutions";
import type { DsaSolution } from "../content/solutions/types";
import type { Solved } from "../hooks/useProgress";

const Bullets = ({ items }: { items: string[] }) => (
  <ul>
    {items.map((t) => (
      <li key={t}>
        <Rich text={t} />
      </li>
    ))}
  </ul>
);

const sectionsFor = (q: DsaSolution) => [
  { title: "How to spot it", body: () => <Bullets items={q.spot} /> },
  ...q.approaches.map((a, i) => ({
    title: `${i + 1}. ${a.name}`,
    body: () => (
      <>
        <p>
          <Rich text={a.idea} />
        </p>
        <pre className="diagram-source">{a.code}</pre>
        <p className="muted">
          Time {a.time} · Extra space {a.space}
        </p>
      </>
    ),
  })),
  { title: "Edge cases", body: () => <Bullets items={q.edgeCases} /> },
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

const Task = ({ q }: { q: DsaSolution }) => (
  <section className="lesson">
    <h3>Examples</h3>
    <ul>
      {q.cases.map((c, i) => (
        <li key={i}>
          <code>{q.params.map((p, j) => `${p} = ${JSON.stringify(c.args[j])}`).join(", ")}</code>
          {" → "}
          <code>{JSON.stringify(c.want)}</code>
          {c.note && (
            <span className="muted">
              {" "}
              <Rich text={c.note} />
            </span>
          )}
        </li>
      ))}
    </ul>
    <h3>Constraints</h3>
    <Bullets items={q.constraints} />
  </section>
);

interface Props {
  slug: string;
  solved: Solved;
  onToggle(key: string): void;
}

export function DsaQuestionPage({ slug, solved, onToggle }: Props) {
  const q = solutions.find((x) => x.slug === slug);
  const problem = q && problems.find((p) => p.slug === slug && p.chapter === q.chapter);
  if (!q || !problem) return <MissingQuestion track="dsa" />;
  return (
    <QuestionShell
      track="dsa"
      progressKey={slug}
      question={{
        chapter: q.chapter,
        slug,
        title: problem.title,
        difficulty: problem.difficulty,
        prompt: q.prompt,
        sources: [
          {
            title: `Solve it on LeetCode (${problem.id}) and submit (its function names may differ)`,
            url: leetcodeUrl(slug),
          },
        ],
      }}
      chapterTitle={chapters[q.chapter - 1].title}
      intro={<Task q={q} />}
      sections={sectionsFor(q)}
      solved={solved}
      onToggle={onToggle}
    />
  );
}
