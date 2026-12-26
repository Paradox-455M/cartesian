import { useEffect, useState } from "react";
import { recordInterview, SCORED, useGame, XP } from "../hooks/useGame";
import { today } from "../hooks/useProgress";

export const MINUTES = 45;

const startKey = (key: string) => `algo-playback:interview:${key}`;

/** When this interview began. Kept for the tab, so a reload does not restart the clock. */
export function useStartTime(key: string, running: boolean) {
  const [start] = useState(() => {
    const now = Date.now();
    if (!running) return now;
    try {
      const saved = Number(sessionStorage.getItem(startKey(key)));
      if (saved > 0 && saved <= now) return saved;
      sessionStorage.setItem(startKey(key), String(now));
    } catch {
      // Storage can be blocked; the clock then lives only as long as the page.
    }
    return now;
  });
  return start;
}

export function clearStartTime(key: string) {
  try {
    sessionStorage.removeItem(startKey(key));
  } catch {
    // Nothing was saved.
  }
}

export function clock(seconds: number) {
  const s = Math.max(0, seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function Timer({ start }: { start: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const left = MINUTES * 60 - Math.floor((now - start) / 1000);
  return (
    <p className={left <= 0 ? "timer is-up" : "timer"} role="timer">
      {left <= 0 ? "Time is up" : clock(left)}
    </p>
  );
}

interface Props {
  interviewKey: string;
  title: string;
  minutes: number;
}

export function ScoreForm({ interviewKey, title, minutes }: Props) {
  const { game } = useGame();
  const [scores, setScores] = useState<(number | undefined)[]>(SCORED.map(() => undefined));
  const [saved, setSaved] = useState<{ total: number; paid: boolean }>();
  const complete = scores.every((s) => s !== undefined);

  const save = () => {
    const given = scores as number[];
    const day = today();
    setSaved({
      total: given.reduce((a, b) => a + b, 0),
      paid: !game.awards[`interview:${day}`],
    });
    recordInterview({ key: interviewKey, title, day, scores: given, minutes });
  };

  if (saved)
    return (
      <p className="score-form" role="status">
        <strong>
          Saved: {saved.total}/{SCORED.length * 2}.
        </strong>{" "}
        {saved.paid ? `+${XP.interview} XP.` : "Interview XP is paid once a day."}
      </p>
    );

  return (
    <form
      className="score-form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <h3>Score yourself</h3>
      <p className="muted">0 = missed it, 1 = partly, 2 = covered it well.</p>
      {SCORED.map((name, i) => (
        <fieldset key={name}>
          <legend>{name}</legend>
          {[0, 1, 2].map((n) => (
            <label key={n}>
              <input
                type="radio"
                name={name}
                checked={scores[i] === n}
                onChange={() => setScores(scores.map((s, j) => (j === i ? n : s)))}
              />
              {n}
            </label>
          ))}
        </fieldset>
      ))}
      <button className="ghost" type="submit" disabled={!complete}>
        Save score
      </button>
    </form>
  );
}
