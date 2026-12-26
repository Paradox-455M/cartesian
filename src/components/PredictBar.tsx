import type { Frame } from "../engine/types";
import type { usePredict } from "../hooks/usePredict";

interface Props {
  quiz: ReturnType<typeof usePredict>;
  frames: Frame[];
  index: number;
}

export function PredictBar({ quiz, frames, index }: Props) {
  const asking = quiz.asking(index);
  const last = quiz.guessAt(index - 1);
  const ran = frames[index]?.line;
  return (
    <div className="predict">
      <button
        className="ghost"
        aria-pressed={quiz.on}
        onClick={quiz.toggle}
        disabled={!quiz.possible}
        title={quiz.possible ? undefined : "This run never branches, so there is nothing to guess"}
      >
        Predict the next line
      </button>
      {quiz.on && (
        <>
          <p role="status">
            {asking ? (
              <strong>Which line runs next? Click it in the code.</strong>
            ) : last === undefined ? (
              "Play or step: it stops where the code has a choice to make."
            ) : last === ran ? (
              `Right, line ${ran} ran next.`
            ) : (
              `Not quite: line ${ran} ran, not line ${last}.`
            )}
          </p>
          <span className="muted">
            {quiz.right} of {quiz.answered} right
          </span>
        </>
      )}
    </div>
  );
}
