import { useLoaded } from "../hooks/useLoaded";
import type { Track, TrackId } from "./types";

/** Each track's content is its own download, fetched the first time the track is opened. */
const loaders: Record<TrackId, () => Promise<Track>> = {
  dsa: () => import("./dsa").then((m) => m.dsa),
  hld: () => import("./hld").then((m) => m.hld),
  lld: () => import("./lld").then((m) => m.lld),
  db: () => import("./db").then((m) => m.db),
};

export const preloadTrack = (id: TrackId) => void loaders[id]().catch(() => {});

/** `track` is undefined until the requested track has arrived. */
export function useTrack(id: TrackId) {
  const { value, failed } = useLoaded(loaders[id]);
  return { track: value, failed };
}
