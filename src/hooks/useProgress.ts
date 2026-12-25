import { useCallback, useSyncExternalStore } from "react";

/** slug → local date (YYYY-MM-DD) it was marked solved. */
export type Solved = Record<string, string>;

const KEY = "algo-playback:progress:v1";
const EVENT = "algo-playback:progress";
const EMPTY: Solved = {};

let cache: { raw: string | null; value: Solved } = { raw: null, value: EMPTY };

/** Storage can hold anything, so only well-formed `slug → date` entries are kept. */
export function parseProgress(raw: string | null): Solved {
  try {
    const solved: unknown = raw ? JSON.parse(raw)?.solved : null;
    if (!solved || typeof solved !== "object" || Array.isArray(solved)) return EMPTY;
    return Object.fromEntries(
      Object.entries(solved).filter(
        ([, day]) => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day),
      ),
    ) as Solved;
  } catch {
    return EMPTY;
  }
}

function read(): Solved {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cache.value; // storage blocked: keep whatever this session has
  }
  if (raw === cache.raw) return cache.value;
  const value = parseProgress(raw);
  cache = { raw, value };
  return value;
}

function write(next: Solved) {
  const raw = JSON.stringify({ solved: next });
  cache = { raw, value: next };
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    // Private mode or quota: progress lives only for this tab.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const dayNumber = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};

/** Current streak counts back from today (or yesterday, so it survives until you practise today). */
export function streaks(solved: Solved, now = today()) {
  const days = [...new Set(Object.values(solved))].map(dayNumber).sort((a, b) => a - b);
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
  const solved = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((slug: string) => {
    const next = { ...read() };
    if (next[slug]) delete next[slug];
    else next[slug] = today();
    write(next);
  }, []);
  const reset = useCallback(() => write({}), []);
  return { solved, toggle, reset };
}
