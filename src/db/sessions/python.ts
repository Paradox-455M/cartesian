import { recorder } from "../../engine/recorder";
import type { Algorithm, Frame, Scalar } from "../../engine/types";
import type { PySession } from "../types";

export type Show = (
  snippet: string,
  note: string,
  state?: Pick<Frame, "tables" | "tree">,
  vars?: Record<string, Scalar>,
) => void;

/** A session over short Python that returns rows, which the trace must end with as "Result". */
export function pySession<I>(
  spec: Omit<Algorithm<I>, "trace"> & {
    call(input: I): string;
    run(input: I, step: Show): void;
  },
): PySession {
  const { run, ...algo } = spec;
  return {
    ...algo,
    trace(input: I) {
      const { frames, snap } = recorder(spec.source);
      // Views are copied, so later steps cannot change what an earlier frame shows.
      run(input, (snippet, note, state = {}, vars = {}) =>
        snap(snippet, vars, note, structuredClone(state)),
      );
      return frames;
    },
  } as PySession;
}
