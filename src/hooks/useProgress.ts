import { useCallback } from "react";
import { createStore } from "./store";

/** slug → local date (YYYY-MM-DD) it was marked solved. */
export type Solved = Record<string, string>;

/** Storage can hold anything, so only well-formed `slug → date` entries are kept. */
export function parseProgress(raw: string | null): Solved {
  try {
    const solved: unknown = raw ? JSON.parse(raw)?.solved : null;
    if (!solved || typeof solved !== "object" || Array.isArray(solved)) return {};
    return Object.fromEntries(
      Object.entries(solved).filter(
        ([, day]) => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day),
      ),
    ) as Solved;
  } catch {
    return {};
  }
}

const stored = createStore("algo-playback:progress:v1", (raw) => ({ solved: parseProgress(raw) }));

export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const dayNumber = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};

/** Current streak counts back from today (or yesterday, so it survives until you practise today). */
export function streaks(solved: Solved, now = today(), reviewed: string[] = []) {
  const days = [...new Set([...Object.values(solved), ...reviewed])]
    .map(dayNumber)
    .sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  days.forEach((d, i) => {
    run = i > 0 && d === days[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  const set = new Set(days);
  let cursor = dayNumber(now);
  if (!set.has(cursor)) cursor -= 1;
  let current = 0;
  while (set.has(cursor)) {
    current += 1;
    cursor -= 1;
  }
  return { current, best, activeDays: days.length };
}

export function useProgress() {
  const { solved } = stored.useValue();
  const toggle = useCallback((slug: string) => {
    const next = { ...stored.read().solved };
    if (next[slug]) delete next[slug];
    else next[slug] = today();
    stored.write({ solved: next });
  }, []);
  const reset = useCallback(() => stored.write({ solved: {} }), []);
  return { solved, toggle, reset };
}
