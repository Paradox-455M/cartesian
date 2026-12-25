import { useEffect, useRef } from "react";
import { itemsFor, type Track } from "../tracks/types";
import type { Solved } from "../hooks/useProgress";

interface Props {
  track: Track;
  open: boolean;
  current: number | null;
  solved: Solved;
  onSelect(n: number): void;
  onClose(): void;
}

export function TableOfContents({ track, open, current, solved, onSelect, onClose }: Props) {
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current
      ?.querySelector<HTMLElement>(".toc-chapter.is-current summary, summary")
      ?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const { chapters } = track;

  const go = (n: number) => {
    onSelect(n);
    onClose();
  };

  return (
    <div className="toc-layer">
      <div className="toc-backdrop" onClick={onClose} aria-hidden />
      <aside
        ref={panelRef}
        className="toc"
        role="dialog"
        aria-modal="true"
        aria-labelledby="toc-title"
      >
        <header className="toc-head">
          <div>
            <h2 id="toc-title">Contents</h2>
            <p className="muted">
              {chapters.length} chapters · {track.text.tocSubtitle}
            </p>
          </div>
          <button className="toc-close" onClick={onClose} aria-label="Close contents">
            ✕
          </button>
        </header>
        <ol className="toc-list">
          {chapters.map((c) => {
            const isCurrent = c.n === current;
            const isOpen = c.n <= track.openCount;
            const list = itemsFor(track, c.n);
            return (
              <li key={c.n}>
                <details
                  className={`toc-chapter${isCurrent ? " is-current" : ""}`}
                  open={isCurrent}
                >
                  <summary>
                    <span className="toc-n">{c.n}</span>
                    <span className="toc-title">{c.title}</span>
                    <span className={`toc-status${isCurrent ? " is-live" : ""}`}>
                      {!isOpen
                        ? "soon"
                        : isCurrent
                          ? "reading"
                          : `${list.filter((p) => solved[p.key]).length}/${list.length}`}
                    </span>
                  </summary>
                  <div className="toc-body">
                    <p>{c.summary}</p>
                    {isOpen && (
                      <ul className="toc-algos">
                        <li>
                          <button
                            className={isCurrent ? "is-active" : undefined}
                            aria-current={isCurrent ? "page" : undefined}
                            onClick={() => go(c.n)}
                          >
                            Open chapter
                            <span className="muted">
                              {" "}
                              · ▶{" "}
                              {c.algorithmIds
                                .map((id) => track.sessionById(id)?.title ?? id)
                                .join(" · ")}
                            </span>
                          </button>
                        </li>
                      </ul>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </aside>
    </div>
  );
}
