import { useCallback, useEffect, useState } from "react";
import { OPEN } from "../tracks/counts";
import type { TrackId } from "../tracks/types";

export type Route =
  | { track: TrackId; page: "roadmap" }
  | { track: TrackId; page: "practice" }
  | { track: TrackId; page: "chapter"; n: number }
  | { track: "dsa"; page: "play"; puzzle?: string }
  | { track: "hld" | "lld" | "db"; page: "question"; slug: string; mock?: true }
  | { track: "dsa"; page: "question"; slug: string; mock?: never };

export function parseHash(hash: string): Route {
  const track = (hash.match(/^#\/(hld|lld|db)(\/|$)/)?.[1] ?? "dsa") as TrackId;
  const path = track === "dsa" ? hash.slice(1) : hash.slice(`#/${track}`.length);
  const ch = path.match(/^\/chapter\/(\d+)$/);
  if (ch) {
    const n = Number(ch[1]);
    return n >= 1 && n <= OPEN[track] ? { track, page: "chapter", n } : { track, page: "roadmap" };
  }
  const play = track === "dsa" && path.match(/^\/play(?:\/bug\/([a-z0-9-]+))?$/);
  if (play)
    return play[1]
      ? { track: "dsa", page: "play", puzzle: play[1] }
      : { track: "dsa", page: "play" };
  const q = path.match(/^\/question\/([a-z0-9-]+)(\/mock)?$/);
  // DSA problems have no mock interview.
  if (q && !(track === "dsa" && q[2])) {
    if (track === "dsa") return { track, page: "question", slug: q[1] };
    const route = { track, page: "question", slug: q[1] } as const;
    return q[2] ? { ...route, mock: true } : route;
  }
  if (path === "/practice") return { track, page: "practice" };
  return { track, page: "roadmap" };
}

export function hrefFor(r: Route) {
  const base = r.track === "dsa" ? "#" : `#/${r.track}`;
  if (r.page === "chapter") return `${base}/chapter/${r.n}`;
  if (r.page === "play") return r.puzzle ? `#/play/bug/${r.puzzle}` : "#/play";
  if (r.page === "question") return `${base}/question/${r.slug}${r.mock ? "/mock" : ""}`;
  if (r.page === "practice") return `${base}/practice`;
  return r.track === "dsa" ? "#/" : base;
}

/** Hash routing: #/, #/practice, #/chapter/N, #/question/<slug>, and the same under #/hld, #/lld and #/db, whose questions also take /mock. Survives reloads and is linkable. */
export function useRoute() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = useCallback((r: Route) => {
    window.location.hash = hrefFor(r);
  }, []);

  return [route, go] as const;
}
