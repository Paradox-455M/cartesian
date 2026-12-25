import type { ReactNode } from "react";
import type { Frame, Scalar } from "../engine/types";

const KEYWORDS = new Set([
  "def",
  "return",
  "while",
  "for",
  "in",
  "if",
  "elif",
  "else",
  "and",
  "or",
  "not",
  "None",
  "True",
  "False",
  "continue",
  "break",
  "is",
  "not",
  "lambda",
]);
const BUILTINS = new Set([
  "len",
  "range",
  "inf",
  "heappop",
  "heappush",
  "max",
  "min",
  "abs",
  "set",
  "sorted",
  "list",
  "deque",
  "reversed",
  "enumerate",
]);
const TOKEN = /(#.*$)|("[^"]*"|'[^']*')|(\b\d+\b)|([A-Za-z_]\w*)|(\s+)|(.)/g;

const show = (v: Scalar) =>
  v === null ? "None" : typeof v === "number" && !Number.isFinite(v) ? "∞" : String(v);

/** Tokenizes one line of Python and attaches a live-value chip to every tracked variable. */
function renderLine(text: string, vars: Record<string, Scalar>, live: boolean): ReactNode[] {
  const out: ReactNode[] = [];
  let m: RegExpExecArray | null;
  let k = 0;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(text))) {
    const [tok, comment, str, num, ident] = m;
    if (comment)
      out.push(
        <span key={k++} className="tk-comment">
          {tok}
        </span>,
      );
    else if (str)
      out.push(
        <span key={k++} className="tk-str">
          {tok}
        </span>,
      );
    else if (num)
      out.push(
        <span key={k++} className="tk-num">
          {tok}
        </span>,
      );
    else if (ident && KEYWORDS.has(ident))
      out.push(
        <span key={k++} className="tk-kw">
          {tok}
        </span>,
      );
    else if (ident && BUILTINS.has(ident))
      out.push(
        <span key={k++} className="tk-fn">
          {tok}
        </span>,
      );
    else if (ident && ident in vars && text[m.index + tok.length] !== "(") {
      out.push(
        <span key={k++} className="tk-var">
          {tok}
          <span className={`chip${live ? " chip-live" : ""}`}>{show(vars[ident])}</span>
        </span>,
      );
    } else out.push(<span key={k++}>{tok}</span>);
  }
  return out;
}

interface Props {
  source: string;
  frame: Frame | undefined;
  prevLine: number | undefined;
  onJumpToLine(line: number): void;
}

export function CodePane({ source, frame, prevLine, onJumpToLine }: Props) {
  const lines = source.split("\n");
  const vars = frame?.vars ?? {};
  return (
    <pre className="code" aria-label="Algorithm source">
      {lines.map((text, i) => {
        const n = i + 1;
        const current = frame?.line === n;
        const cls = ["code-line", current && "is-current", !current && prevLine === n && "is-prev"]
          .filter(Boolean)
          .join(" ");
        return (
          <div
            key={n}
            className={cls}
            aria-current={current ? "step" : undefined}
            onClick={() => onJumpToLine(n)}
            title="Jump to the next time this line runs"
          >
            <span className="gutter">{n}</span>
            <span className="marker" aria-hidden>
              {current ? "▸" : ""}
            </span>
            <code>{renderLine(text, vars, current)}</code>
          </div>
        );
      })}
    </pre>
  );
}
