import { useMemo, useState } from "react";
import { decisionPoints } from "../engine/predict";
import type { Frame } from "../engine/types";

/** "Predict the next line" quiz over one trace. Answers are dropped when the trace changes. */
export function usePredict(frames: Frame[]) {
  const [on, setOn] = useState(false);
  const [state, setState] = useState({ frames, guesses: new Map<number, number>() });
  const points = useMemo(() => decisionPoints(frames), [frames]);
  const guesses = state.frames === frames ? state.guesses : new Map<number, number>();
  const right = [...guesses].filter(([i, line]) => frames[i + 1].line === line).length;

  return {
    on,
    toggle: () => {
      setState({ frames, guesses: new Map() });
      setOn(!on);
    },
    /** Whether there is anything to ask in this trace. */
    possible: points.size > 0,
    /** True while the frame at `i` is waiting for a guess. */
    asking: (i: number) => on && points.has(i) && !guesses.has(i),
    guess: (i: number, line: number) =>
      setState({ frames, guesses: new Map(guesses).set(i, line) }),
    /** The guess made at frame `i`, if any. */
    guessAt: (i: number) => (on ? guesses.get(i) : undefined),
    right,
    answered: guesses.size,
  };
}
