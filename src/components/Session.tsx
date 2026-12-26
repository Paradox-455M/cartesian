import { useEffect, useMemo, useRef, useState } from "react";
import type { Algorithm, Frame, GraphInput, Scalar } from "../engine/types";
import { recordPredict } from "../hooks/useGame";
import { usePlayback, type Playback } from "../hooks/usePlayback";
import { usePredict } from "../hooks/usePredict";
import type { Track } from "../tracks/types";
import { ArchView } from "./ArchView";
import { ArrayView } from "./ArrayView";
import { CodePane } from "./CodePane";
import { GraphView } from "./GraphView";
import { InputEditor } from "./InputEditor";
import { PredictBar } from "./PredictBar";
import { Scrubber } from "./Scrubber";
import { TablesView } from "./TablesView";
import { GridView, ListView, StacksView, TreeView } from "./views";

type Input = Record<string, unknown>;

const showScalar = (v: Scalar) =>
  v === null ? "None" : typeof v === "number" && !Number.isFinite(v) ? "∞" : String(v);

interface Props {
  algo: Algorithm;
  problemFor?: Track["problemFor"];
  /** Suspends the global playback shortcuts, e.g. while a dialog is open. */
  keysEnabled: boolean;
}

/** One interactive playback: code, synced visualization, inputs and transport. */
export function Session({ algo, problemFor, keysEnabled }: Props) {
  const [input, setInput] = useState<Input>(algo.defaultInput);
  const frames: Frame[] = useMemo(() => algo.trace(input), [algo, input]);
  const pb = usePlayback(frames.length);
  const frame = frames[pb.index];
  const prev = frames[pb.index - 1];
  const arch = useMemo(() => algo.arch?.(input), [algo, input]);
  const quiz = usePredict(frames);
  const asking = quiz.asking(pb.index);
  // While a question is open, going forward would give the answer away.
  const transport: Playback = asking
    ? { ...pb, toggle: () => {}, step: (d) => d < 0 && pb.step(d) }
    : pb;
  useEffect(() => {
    if (asking && pb.playing) pb.setPlaying(false);
  }, [asking, pb.playing, pb.setPlaying]);

  // Read through a ref, so the key listener is attached once rather than on every step.
  const playback = useRef(transport);
  useEffect(() => {
    playback.current = transport;
  });

  const guess = (line: number) => {
    quiz.guess(pb.index, line);
    if (frames[pb.index + 1].line === line) recordPredict(algo.id);
    pb.setIndex(pb.index + 1);
  };

  const jumpToLine = (line: number) => {
    const n = frames.length;
    for (let k = 1; k <= n; k++) {
      const i = (pb.index + k) % n;
      if (frames[i].line === line) {
        pb.setPlaying(false);
        pb.setIndex(i);
        return;
      }
    }
  };

  useEffect(() => {
    if (!keysEnabled) return;
    const onKey = (e: KeyboardEvent) => {
      const pb = playback.current;
      const t = e.target as HTMLElement;
      if (t.closest("input, select, textarea, button, summary, [role=button]")) return;
      if (e.key === " ") {
        e.preventDefault();
        pb.toggle();
      } else if (e.key === "ArrowRight") pb.step(1);
      else if (e.key === "ArrowLeft") pb.step(-1);
      else if (e.key === "Home") pb.reset();
      else if (e.key === "End") {
        pb.setPlaying(false);
        pb.setIndex(pb.lastIndex);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keysEnabled]);

  const vars = Object.entries(frame?.vars ?? {});
  const lc = algo.leetcode ? problemFor?.(algo.leetcode) : undefined;
  const graphInput = input.graph as GraphInput | undefined;

  return (
    <section className="session" aria-label={`Interactive session: ${algo.title}`}>
      <div className="stage">
        <div className="panel code-panel">
          <div className="panel-head">
            <h3>{algo.title}</h3>
            <span className="badges">
              {algo.complexity && (
                <>
                  <span className="badge">time {algo.complexity.time}</span>
                  <span className="badge">space {algo.complexity.space}</span>
                </>
              )}
              {algo.badges?.map((b) => (
                <span key={b} className="badge">
                  {b}
                </span>
              ))}
            </span>
          </div>
          <p className="blurb">{algo.blurb}</p>
          {lc && (
            <a className="lc-chip" href={lc.href} target="_blank" rel="noreferrer">
              <span className="lc-mark" aria-hidden>
                LC
              </span>{" "}
              Solves {lc.id}. {lc.title}
              <span className={`diff diff-${lc.difficulty.toLowerCase()}`}>{lc.difficulty}</span>
              <span aria-hidden>↗</span>
            </a>
          )}
          <PredictBar quiz={quiz} frames={frames} index={pb.index} />
          <CodePane
            source={algo.source}
            frame={frame}
            prevLine={prev?.line}
            onJumpToLine={asking ? guess : jumpToLine}
            guessing={asking}
          />
          <p className="narration" aria-live="polite">
            <span className="line-tag">line {frame?.line}</span>
            {frame?.note}
          </p>
        </div>

        <div className="panel viz-panel">
          <div className="viz">
            {frame?.arch && arch && <ArchView input={arch} state={frame.arch} />}
            {frame?.graph && graphInput && (
              <GraphView
                input={graphInput}
                state={frame.graph}
                weighted={algo.graph?.weighted ?? true}
                directed={algo.graph?.directed ?? false}
                onPickSource={
                  algo.graph?.pickSource
                    ? (id) => {
                        setInput({ ...input, graph: { ...graphInput, source: id } });
                        pb.reset();
                      }
                    : undefined
                }
              />
            )}
            {frame?.stacks && frame.stacks.discs && <StacksView state={frame.stacks} />}
            {frame?.tables && <TablesView tables={frame.tables} />}
            {frame?.tree && <TreeView state={frame.tree} />}
            {frame?.grid && <GridView state={frame.grid} />}
            {frame?.list && <ListView state={frame.list} />}
            {frame?.array && <ArrayView state={frame.array} />}
            {frame?.stacks && !frame.stacks.discs && <StacksView state={frame.stacks} />}
          </div>

          <div className="inspector">
            {/* SQL has no variables; its state is the tables. */}
            {!frame?.tables && (
              <div>
                <h4>Variables</h4>
                {vars.length ? (
                  <dl className="vars">
                    {vars.map(([k, v]) => (
                      <div key={k} className={prev && prev.vars[k] !== v ? "changed" : undefined}>
                        <dt>{k}</dt>
                        <dd>{showScalar(v)}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="muted">Nothing assigned yet.</p>
                )}
              </div>
            )}
            {frame?.aux?.map((list) => (
              <div key={list.label}>
                <h4>{list.label}</h4>
                {list.items.length ? (
                  <ol className={`aux${list.front ? ` front-${list.front}` : ""}`}>
                    {list.items.map((item, i) => (
                      <li key={`${item}-${i}`}>{item}</li>
                    ))}
                  </ol>
                ) : (
                  <p className="muted">Empty.</p>
                )}
              </div>
            ))}
          </div>

          <InputEditor
            algo={algo}
            input={input}
            onChange={(next) => {
              setInput(next);
              pb.reset();
            }}
          />
        </div>
      </div>

      <div className="dock">
        <Scrubber pb={transport} total={frames.length} />
        <p className="keys muted">
          <kbd>Space</kbd> play · <kbd>←</kbd>
          <kbd>→</kbd> step · <kbd>Home</kbd>
          <kbd>End</kbd> jump · click a code line to run to it
        </p>
      </div>
    </section>
  );
}
