import { useSyncExternalStore } from "react";

/**
 * A value kept in localStorage and shared by every component and tab. `parse` has to accept
 * anything, since storage can hold anything.
 */
export function createStore<T>(key: string, parse: (raw: string | null) => T) {
  const event = `${key}:changed`;
  const empty = parse(null);
  let cache: { raw: string | null; value: T } = { raw: null, value: empty };

  function read(): T {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      return cache.value; // storage blocked: keep whatever this session has
    }
    if (raw === cache.raw) return cache.value;
    cache = { raw, value: parse(raw) };
    return cache.value;
  }

  function write(value: T) {
    const raw = JSON.stringify(value);
    cache = { raw, value };
    try {
      window.localStorage.setItem(key, raw);
    } catch {
      // Private mode or quota: the value lives only for this tab.
    }
    window.dispatchEvent(new Event(event));
  }

  function subscribe(cb: () => void) {
    const onStorage = (e: StorageEvent) => e.key === key && cb();
    window.addEventListener(event, cb);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(event, cb);
      window.removeEventListener("storage", onStorage);
    };
  }

  const useValue = () => useSyncExternalStore(subscribe, read, () => empty);
  return { read, write, useValue };
}
