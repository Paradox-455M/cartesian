import { useEffect, useState } from "react";

type Loader<T> = () => Promise<T>;

const arrived = new Map<Loader<unknown>, unknown>();

/**
 * The result of a download, or undefined until it has arrived. `load` must be the same function
 * every time, as it is the cache key. Used instead of Suspense, which holds content back for a
 * few hundred milliseconds after showing its fallback.
 */
export function useLoaded<T>(load: Loader<T> | null) {
  const [, setCount] = useState(0);
  const [failed, setFailed] = useState<Loader<T> | null>(null);

  useEffect(() => {
    setFailed(null);
    if (!load || arrived.has(load)) return;
    load().then(
      (value) => {
        arrived.set(load, value);
        setCount((n) => n + 1);
      },
      () => setFailed(() => load),
    );
  }, [load]);

  return {
    value: load ? (arrived.get(load) as T | undefined) : undefined,
    failed: load !== null && failed === load,
  };
}
