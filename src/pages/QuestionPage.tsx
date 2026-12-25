import { useState, type ReactNode } from "react";
import { Rich } from "../components/LessonView";
import { MermaidView } from "../components/MermaidView";
import { DifficultyTag } from "../components/ProblemList";
import { hldChapters } from "../hld/chapters";
import { questions } from "../hld/questions";
import { deepDives } from "../hld/deepDives";
import { solutions } from "../hld/solutions";
import type { HldQuestion } from "../hld/types";
import type { Solved } from "../hooks/useProgress";
import { hrefFor } from "../hooks/useRoute";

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
  const design = parts.findIndex((p) => p.title === "Design notes") + 1;
  return [
    {
      title: "Solution",
      body: () => (
        <>
          <p>
            <Rich text={solution.overview} />
          </p>
          <MermaidView solution={solution} title={q.title} />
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
    ...parts.slice(0, design),
    ...(deep ? [deep] : []),
    ...parts.slice(design),
  ];
}

interface Props {
  slug: string;
  solved: Solved;
  onToggle(key: string): void;
}

export function QuestionPage({ slug, solved, onToggle }: Props) {
  const [shown, setShown] = useState<string[]>([]);
  const q = questions.find((x) => x.slug === slug);
  const practice = hrefFor({ track: "hld", page: "practice" });

  if (!q) {
    return (
      <p className="muted empty-state">
        No such question. <a href={practice}>See all questions</a>.
      </p>
    );
  }

  const sections = sectionsFor(q);
  const chapter = hldChapters[q.chapter - 1];
  const done = !!solved[`hld:${q.slug}`];
  const all = shown.length === sections.length;

  return (
    <div className="question-page">
      <header className="chapter-head">
        <a className="crumb" href={hrefFor({ track: "hld", page: "chapter", n: q.chapter })}>
          Chapter {q.chapter} · {chapter.title}
        </a>
        <h1>{q.title}</h1>
        <DifficultyTag d={q.difficulty} />
      </header>

      <article className="lesson">
        <p className="lede">
          <Rich text={q.prompt} />
        </p>
        <p className="muted">Work through each part yourself before revealing it.</p>
      </article>

      <div className="question-actions">
        <button className="ghost" onClick={() => setShown(all ? [] : sections.map((p) => p.title))}>
          {all ? "Hide all" : "Reveal all"}
        </button>
        <button className="ghost" aria-pressed={done} onClick={() => onToggle(`hld:${q.slug}`)}>
          {done ? "✓ Solved" : "Mark solved"}
        </button>
        <a className="ghost" href={practice}>
          All questions
        </a>
      </div>

      {sections.map((p) => {
        const open = shown.includes(p.title);
        return (
          <section key={p.title} className="lesson reveal">
            <button
              className="reveal-head"
              aria-expanded={open}
              onClick={() =>
                setShown(open ? shown.filter((t) => t !== p.title) : [...shown, p.title])
              }
            >
              <h3>{p.title}</h3>
              <span className="muted">
                {open ? "Hide" : p.title === "Solution" ? "Reveal solution" : "Reveal"}
              </span>
            </button>
            {open && p.body(q)}
          </section>
        );
      })}

      <section className="lesson after">
        <h3>Further reading</h3>
        <ul className="sources">
          {q.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
