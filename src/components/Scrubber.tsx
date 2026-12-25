import type { Playback } from "../hooks/usePlayback";

const SPEEDS = [0.5, 1, 2, 4];

export function Scrubber({ pb, total }: { pb: Playback; total: number }) {
  return (
    <div className="scrubber">
      <div className="transport">
        <button onClick={pb.reset} aria-label="Back to start" title="Start (Home)">
          ⏮
        </button>
        <button onClick={() => pb.step(-1)} aria-label="Step back" title="Step back (←)">
          ◀
        </button>
        <button
          className="play"
          onClick={pb.toggle}
          aria-label={pb.playing ? "Pause" : "Play"}
          title="Play / pause (Space)"
        >
          {pb.playing ? "❚❚" : "▶"}
        </button>
        <button onClick={() => pb.step(1)} aria-label="Step forward" title="Step forward (→)">
          ▶︎|
        </button>
        <button
          onClick={() => {
            pb.setPlaying(false);
            pb.setIndex(pb.lastIndex);
          }}
          aria-label="Jump to end"
          title="End (End)"
        >
          ⏭
        </button>
      </div>
      <input
        type="range"
        min={0}
        max={pb.lastIndex}
        value={pb.index}
        onChange={(e) => {
          pb.setPlaying(false);
          pb.setIndex(Number(e.target.value));
        }}
        aria-label="Execution timeline"
        style={{ ["--pct" as string]: `${total > 1 ? (pb.index / pb.lastIndex) * 100 : 0}%` }}
      />
      <span className="counter">
        {total ? pb.index + 1 : 0}
        <span className="muted"> / {total}</span>
      </span>
      <select
        value={pb.speed}
        onChange={(e) => pb.setSpeed(Number(e.target.value))}
        aria-label="Playback speed"
      >
        {SPEEDS.map((s) => (
          <option key={s} value={s}>
            {s}×
          </option>
        ))}
      </select>
    </div>
  );
}
