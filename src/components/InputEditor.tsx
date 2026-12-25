import { useEffect, useState } from "react";
import type { Algorithm, Field } from "../engine/types";

type Input = Record<string, unknown>;

export function parseNumbers(
  text: string,
  f: Extract<Field, { kind: "numbers" }>,
): (number | null)[] | string {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  if (parts.length > f.maxLen) return `Use at most ${f.maxLen} values.`;
  const out: (number | null)[] = [];
  for (const p of parts) {
    if (f.gaps && p === "_") {
      out.push(null);
      continue;
    }
    const n = Number(p);
    if (!Number.isInteger(n) || n < f.min || n > f.max)
      return `Each value must be a whole number from ${f.min} to ${f.max}${f.gaps ? ", or _ for empty" : ""}.`;
    out.push(n);
  }
  return f.sorted ? [...(out as number[])].sort((a, b) => a - b) : out;
}

const display = (f: Field, v: unknown) =>
  f.kind === "numbers"
    ? (v as (number | null)[]).map((x) => (x === null ? "_" : x)).join(", ")
    : String(v);

function FieldInput({
  field,
  value,
  onCommit,
}: {
  field: Field;
  value: unknown;
  onCommit(v: unknown): void;
}) {
  const [text, setText] = useState(display(field, value));
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setText(display(field, value));
    setError(null);
  }, [field, value]);

  if (field.kind === "choice") {
    return (
      <label className="field">
        <span>{field.label}</span>
        <select value={String(value)} onChange={(e) => onCommit(e.target.value)}>
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  const commit = () => {
    if (field.kind === "numbers") {
      const r = parseNumbers(text, field);
      if (typeof r === "string") return setError(r);
      setError(null);
      onCommit(r);
    } else if (field.kind === "number") {
      const n = Number(text);
      if (text.trim() === "" || !Number.isInteger(n) || n < field.min || n > field.max)
        return setError(`Whole number from ${field.min} to ${field.max}.`);
      setError(null);
      onCommit(n);
    } else {
      if (text.length > field.maxLen || !field.allowed.test(text))
        return setError(`Up to ${field.maxLen} characters: ${field.hint}.`);
      setError(null);
      onCommit(text);
    }
  };

  return (
    <label className={`field${field.kind === "number" ? "" : " grow"}`}>
      <span>
        {field.label}
        {field.kind === "numbers" && field.sorted && <em> (kept sorted)</em>}
      </span>
      <input
        value={text}
        inputMode={field.kind === "number" ? "numeric" : undefined}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        aria-invalid={!!error}
        spellCheck={false}
      />
      {error && (
        <small className="error" role="alert">
          {error}
        </small>
      )}
    </label>
  );
}

interface Props {
  algo: Algorithm;
  input: Input;
  onChange(input: Input): void;
}

export function InputEditor({ algo, input, onChange }: Props) {
  if (!algo.fields.length && !algo.randomize && !algo.graph?.pickSource) return null;
  return (
    <div className="editor">
      {algo.fields.map((f) => (
        <FieldInput
          key={`${algo.id}-${f.key}`}
          field={f}
          value={input[f.key]}
          onCommit={(v) => onChange({ ...input, [f.key]: v })}
        />
      ))}
      {algo.graph?.pickSource && (
        <p className="muted grow hint">Click a vertex to start from there.</p>
      )}
      {algo.randomize && (
        <button className="ghost" onClick={() => onChange(algo.randomize!(input) as Input)}>
          {algo.graph ? "Randomize weights" : "Randomize"}
        </button>
      )}
      <button className="ghost" onClick={() => onChange(algo.defaultInput as Input)}>
        Reset
      </button>
    </div>
  );
}
