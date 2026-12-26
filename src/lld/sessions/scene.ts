import { recorder } from "../../engine/recorder";
import type { NodeStatus, Scalar } from "../../engine/types";

interface Step {
  /** Objects doing the work on this line. */
  on?: string[];
  /** A method call, from the caller's box to the callee's. */
  call?: [string, string];
  vars?: Record<string, Scalar>;
  /** Search below this text, for a line that several classes share. */
  after?: string;
}

/** Records a session about objects: which exist, what they hold and what has been returned. */
export function scene(source: string) {
  const { frames, snap } = recorder(source);
  const output: string[] = [];
  const fields: Record<string, string> = {};
  const absent = new Set<string>();
  const step = (snippet: string, note: string, { on = [], call, vars = {}, after }: Step = {}) => {
    const status: Record<string, NodeStatus> = {};
    for (const id of absent) status[id] = "absent";
    for (const id of on) status[id] = "active";
    snap(
      snippet,
      vars,
      note,
      {
        arch: { status, hop: call, notes: { ...fields } },
        aux: [{ label: "Output", items: [...output] }],
      },
      after,
    );
  };
  /** A closing remark: no new line runs, so the highlight stays where it was. */
  const sum = (note: string, on: string[] = []) => {
    const last = frames[frames.length - 1];
    const status: Record<string, NodeStatus> = {};
    for (const id of absent) status[id] = "absent";
    for (const id of on) status[id] = "active";
    frames.push({
      ...last,
      note,
      arch: { status, notes: { ...fields } },
      aux: [{ label: "Output", items: [...output] }],
    });
  };
  return { frames, output, fields, absent, step, sum };
}
