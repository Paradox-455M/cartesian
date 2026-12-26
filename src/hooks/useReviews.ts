import { useCallback } from "react";
import { createStore } from "./store";
import { dayNumber, today, type Solved } from "./useProgress";

/** Days to wait: after solving, then after the first and second review. After that it is learnt. */
export const INTERVALS = [3, 7, 21];

export interface Review {
  /** Reviews passed in a row. */
  stage: number;
  /** Date of the last review. */
  last: string;
  /** The solve this belongs to, so that unticking and solving again starts over. */
  solved: string;
}

export interface Reviews {
  items: Record<string, Review>;
  /** Days with at least one review, for the streak. */
  days: string[];
}

const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Keeps only well-formed entries. */
export function parseReviews(raw: string | null): Reviews {
  const out: Reviews = { items: {}, days: [] };
  try {
    const data = raw ? JSON.parse(raw) : null;
    if (Array.isArray(data?.days)) out.days = data.days.filter(isDay);
    for (const [key, r] of Object.entries<Partial<Review> | null>(data?.items ?? {}))
      if (r && Number.isInteger(r.stage) && r.stage! >= 0 && isDay(r.last) && isDay(r.solved))
        out.items[key] = { stage: r.stage!, last: r.last, solved: r.solved };
  } catch {
    // Unreadable data counts as no reviews.
  }
  return out;
}

export const addDays = (iso: string, n: number) =>
  new Date((dayNumber(iso) + n) * 86_400_000).toISOString().slice(0, 10);

const current = (reviews: Reviews, key: string, solvedOn: string) =>
  reviews.items[key]?.solved === solvedOn ? reviews.items[key] : undefined;

/** When a solved item should next be looked at; undefined once it is learnt. */
export function dueDate(reviews: Reviews, key: string, solvedOn: string) {
  const r = current(reviews, key, solvedOn);
  const wait = INTERVALS[r?.stage ?? 0];
  return wait === undefined ? undefined : addDays(r?.last ?? solvedOn, wait);
}

/** The reviews after one more, on `day`. Forgetting starts the intervals over. */
export function reviewed(
  reviews: Reviews,
  key: string,
  solved: Solved,
  remembered: boolean,
  day = today(),
): Reviews {
  const stage = remembered ? (current(reviews, key, solved[key])?.stage ?? 0) + 1 : 0;
  return {
    items: { ...reviews.items, [key]: { stage, last: day, solved: solved[key] } },
    days: reviews.days.includes(day) ? reviews.days : [...reviews.days, day],
  };
}

const store = createStore("algo-playback:reviews:v1", parseReviews);

export function useReviews() {
  const reviews = store.useValue();
  const review = useCallback((key: string, solved: Solved, remembered: boolean) => {
    store.write(reviewed(store.read(), key, solved, remembered));
  }, []);
  const reset = useCallback(() => store.write({ items: {}, days: [] }), []);
  return { reviews, days: reviews.days, review, reset };
}
