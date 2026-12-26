import {
  memo,
  useCallback,
  useLayoutEffect,
  useRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";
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
  "lambda",
  "class",
  "raise",
  "pass",
  "try",
  "except",
  "from",
  "import",
  "with",
  "as",
  // SQL, written in capitals so none of it clashes with Python names.
  ..."SELECT FROM WHERE GROUP BY HAVING ORDER LIMIT JOIN LEFT ON AS AND OR NOT NULL IS DESC ASC DISTINCT CASE WHEN THEN ELSE END WITH OVER PARTITION ROWS BETWEEN PRECEDING CURRENT ROW IN EXISTS".split(
    " ",
  ),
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
  "COUNT",
  "SUM",
  "AVG",
  "MIN",
  "MAX",
  "ROUND",
  "RANK",
  "DENSE_RANK",
  "ROW_NUMBER",
  "lower",
]);
const TOKEN = /(#.*$|--.*$)|("[^"]*"|'[^']*')|(\b\d+\b)|([A-Za-z_]\w*)|(\s+)|(.)/g;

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
    else if (ident && Object.hasOwn(vars, ident) && text[m.index + tok.length] !== "(") {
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
  /** Clicking a line answers a "which runs next" question instead of jumping to it. */
  guessing?: boolean;
}

interface LineProps {
  n: number;
  text: string;
  vars: Record<string, Scalar>;
  /** The variables this line mentions, with their values: the line re-renders only when it changes. */
  values: string;
  current: boolean;
  previous: boolean;
  guessing: boolean;
  onJump(line: number): void;
}

const CodeLine = memo(
  function CodeLine({ n, text, vars, current, previous, guessing, onJump }: LineProps) {
    const cls = ["code-line", current && "is-current", previous && "is-prev"]
      .filter(Boolean)
      .join(" ");
    return (
      <div
        className={cls}
        aria-current={current ? "step" : undefined}
        onClick={() => onJump(n)}
        title={guessing ? "Choose this line" : "Jump to the next time this line runs"}
        {...(guessing && {
          role: "button",
          tabIndex: 0,
          "aria-label": `Line ${n}`,
          onKeyDown: (e: KeyboardEvent) => (e.key === "Enter" || e.key === " ") && onJump(n),
        })}
      >
        <span className="gutter">{n}</span>
        <span className="marker" aria-hidden>
          {current ? "▸" : ""}
        </span>
        <code>{renderLine(text, vars, current)}</code>
      </div>
    );
  },
  (a, b) =>
    a.text === b.text &&
    a.values === b.values &&
    a.current === b.current &&
    a.previous === b.previous &&
    a.guessing === b.guessing,
);

export function CodePane({ source, frame, prevLine, onJumpToLine, guessing = false }: Props) {
  const vars = frame?.vars ?? {};
  // A stable callback, so that a new one on each step does not re-render every line.
  const jump = useRef(onJumpToLine);
  useLayoutEffect(() => {
    jump.current = onJumpToLine;
  });
  const onJump = useCallback((line: number) => jump.current(line), []);
  return (
    <pre className={`code${guessing ? " is-guessing" : ""}`} aria-label="Algorithm source">
      {source.split("\n").map((text, i) => {
        const n = i + 1;
        const current = frame?.line === n;
        const values = (text.match(/[A-Za-z_]\w*/g) ?? [])
          .filter((word) => Object.hasOwn(vars, word))
          .map((word) => `${word}=${show(vars[word])}`)
          .join();
        return (
          <CodeLine
            key={n}
            n={n}
            text={text}
            vars={vars}
            values={values}
            current={current}
            previous={!current && prevLine === n}
            guessing={guessing}
            onJump={onJump}
          />
        );
      })}
    </pre>
  );
}
