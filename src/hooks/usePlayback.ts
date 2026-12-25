import { useCallback, useEffect, useState } from "react";

const BASE_DELAY_MS = 850;

export function usePlayback(length: number) {
  const [index, setIndexRaw] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const lastIndex = Math.max(0, length - 1);

  const setIndex = useCallback(
    (i: number) => setIndexRaw(Math.min(Math.max(0, i), lastIndex)),
    [lastIndex],
  );

  // Keep the cursor valid when the trace is regenerated with fewer frames.
  useEffect(() => {
    setIndexRaw((i) => Math.min(i, lastIndex));
  }, [lastIndex]);

  useEffect(() => {
    if (!playing) return;
    if (index >= lastIndex) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setIndexRaw((i) => i + 1), BASE_DELAY_MS / speed);
    return () => clearTimeout(t);
  }, [playing, index, lastIndex, speed]);

  const toggle = useCallback(() => {
    setPlaying((p) => {
      if (!p && index >= lastIndex) setIndexRaw(0); // replay from the start
      return !p;
    });
  }, [index, lastIndex]);

  const step = useCallback(
    (delta: number) => {
      setPlaying(false);
      setIndex(index + delta);
    },
    [index, setIndex],
  );

  const reset = useCallback(() => {
    setPlaying(false);
    setIndexRaw(0);
  }, []);

  return { index, setIndex, playing, setPlaying, toggle, step, reset, speed, setSpeed, lastIndex };
}

export type Playback = ReturnType<typeof usePlayback>;
