import { useEffect, useRef, useState } from "react";
import { mermaidLiveUrl } from "../hld/mermaid";

const darkQuery = () => window.matchMedia("(prefers-color-scheme: dark)");
let renders = 0;

async function draw(source: string) {
  // Mermaid is large, so it is downloaded only once a diagram is actually shown.
  const { default: mermaid } = await import("mermaid");
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: "base",
    fontFamily: v("--sans"),
    themeVariables: {
      darkMode: darkQuery().matches,
      background: v("--panel"),
      primaryColor: v("--panel"),
      primaryTextColor: v("--ink"),
      primaryBorderColor: v("--line"),
      lineColor: v("--muted"),
      textColor: v("--ink"),
      edgeLabelBackground: v("--panel"),
      fontSize: "14px",
    },
  });
  return (await mermaid.render(`mermaid-${++renders}`, source)).svg;
}

/** Drawings by colour scheme and source, so a diagram warmed up earlier appears at once. */
const drawings = new Map<string, Promise<string>>();

function drawing(source: string, dark: boolean) {
  const key = `${dark}\n${source}`;
  let svg = drawings.get(key);
  if (!svg) {
    svg = draw(source);
    drawings.set(key, svg);
    svg.catch(() => drawings.delete(key)); // try again next time
  }
  return svg;
}

/**
 * Draws a diagram ahead of time, while the browser is idle, unless the visitor is saving data.
 * Returns a function that cancels it if it has not started.
 */
export function warmDiagram(source: string, darkSource = source) {
  const link = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } })
    .connection;
  if (link?.saveData || link?.effectiveType?.includes("2g")) return () => {};
  const start = () => {
    const dark = darkQuery().matches;
    drawing(dark ? darkSource : source, dark).catch(() => {}); // reported when it is shown
  };
  // Safari has no requestIdleCallback.
  if (!window.requestIdleCallback) {
    const timer = window.setTimeout(start, 500);
    return () => window.clearTimeout(timer);
  }
  const idle = window.requestIdleCallback(start, { timeout: 2000 });
  return () => window.cancelIdleCallback(idle);
}

interface Props {
  /** Mermaid source; this is also what Copy and "Open in Mermaid" hand out. */
  source: string;
  /** Source with colours for a dark page, when the diagram sets its own. */
  darkSource?: string;
  label: string;
}

export function MermaidView({ source, darkSource = source, label }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [dark, setDark] = useState(() => darkQuery().matches);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [zoom, setZoom] = useState(1);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const query = darkQuery();
    const onChange = () => setDark(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  /** At factor 1 the whole drawing fits the box, unless that would make the text unreadably small. */
  const resize = (factor: number) => {
    const svg = box.current?.querySelector("svg");
    if (!svg || !box.current) return;
    const { width, height } = svg.viewBox.baseVal;
    const padding = 24;
    const fit = Math.max(
      0.6,
      Math.min(
        1,
        (box.current.clientWidth - padding) / width,
        (window.innerHeight * 0.75 - padding) / height,
      ),
    );
    svg.style.maxWidth = "none";
    svg.style.width = `${width * fit * factor}px`;
    svg.style.height = "auto";
  };

  useEffect(() => {
    let cancelled = false;
    drawing(dark ? darkSource : source, dark).then(
      (svg) => {
        if (cancelled || !box.current) return;
        box.current.innerHTML = svg;
        setZoom(1);
        resize(1);
        setState("ready");
      },
      () => !cancelled && setState("failed"),
    );
    return () => {
      cancelled = true;
    };
  }, [source, darkSource, dark]);

  const scale = (factor: number) => {
    setZoom(factor);
    resize(factor);
  };
  const copy = () =>
    navigator.clipboard.writeText(source).then(
      () => setCopied(true),
      () => setCopied(false),
    );

  return (
    <figure className="diagram">
      <div className="diagram-tools" role="group" aria-label="Diagram controls">
        <button
          className="ghost"
          onClick={() => scale(Math.max(0.4, zoom / 1.25))}
          aria-label="Zoom out"
        >
          −
        </button>
        <button className="ghost" onClick={() => scale(1)}>
          Reset
        </button>
        <button
          className="ghost"
          onClick={() => scale(Math.min(3, zoom * 1.25))}
          aria-label="Zoom in"
        >
          +
        </button>
        <span className="spacer" />
        <button className="ghost" onClick={copy}>
          {copied ? "✓ Copied" : "Copy Mermaid"}
        </button>
        <a className="ghost" href={mermaidLiveUrl(source)} target="_blank" rel="noreferrer">
          Open in Mermaid ↗
        </a>
      </div>
      {state === "loading" && (
        <p className="muted" role="status">
          Drawing diagram…
        </p>
      )}
      {state === "failed" && (
        <>
          <p className="muted" role="alert">
            The diagram could not be drawn. Here is its source.
          </p>
          <pre className="diagram-source">{source}</pre>
        </>
      )}
      <div
        ref={box}
        className="diagram-canvas"
        role="img"
        aria-label={label}
        hidden={state === "failed"}
      />
    </figure>
  );
}
