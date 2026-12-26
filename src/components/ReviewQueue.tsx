import { recordReview } from "../hooks/useGame";
import { today, type Solved } from "../hooks/useProgress";
import { dueDate, useReviews } from "../hooks/useReviews";
import type { PracticeItem } from "../tracks/types";

/** Solved items that are due for another look. `items` must be unique by key. */
export function ReviewQueue({ items, solved }: { items: PracticeItem[]; solved: Solved }) {
  const { reviews, review } = useReviews();
  const now = today();
  const scheduled = items.flatMap((item) => {
    const due = solved[item.key] ? dueDate(reviews, item.key, solved[item.key]) : undefined;
    return due ? [{ item, due }] : [];
  });
  if (!scheduled.length) return null;
  const due = scheduled.filter((s) => s.due <= now).sort((a, b) => a.due.localeCompare(b.due));
  const next = scheduled.map((s) => s.due).sort()[0];

  return (
    <section className="review" aria-labelledby="review-title">
      <h2 id="review-title">Due for review{due.length > 0 && ` (${due.length})`}</h2>
      {due.length === 0 ? (
        <p className="muted">Nothing due today. The next one is due on {next}.</p>
      ) : (
        <ul>
          {due.map(({ item }) => (
            <li key={item.key}>
              <a
                href={item.href}
                {...(item.external ? { target: "_blank", rel: "noreferrer" } : {})}
              >
                {item.title}
              </a>
              <button
                className="ghost"
                onClick={() => {
                  review(item.key, solved, true);
                  recordReview(item.key);
                }}
              >
                Remembered
              </button>
              <button className="ghost" onClick={() => review(item.key, solved, false)}>
                Forgot
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
