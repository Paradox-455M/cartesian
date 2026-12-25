import { useEffect, useState } from "react";
import type { Track, TrackId } from "./types";

/** Each track's content is its own download, fetched the first time the track is opened. */
const loaders: Record<TrackId, () => Promise<Track>> = {
  dsa: () => import("./dsa").then((m) => m.dsa),
  hld: () => import("./hld").then((m) => m.hld),
};

const loaded: Partial<Record<TrackId, Track>> = {};

/** `track` is undefined until the requested track has arrived. */
export function useTrack(id: TrackId) {
  const [, setArrived] = useState(0);
  const [failed, setFailed] = useState<TrackId | null>(null);

  useEffect(() => {
    setFailed(null);
    if (loaded[id]) return;
    loaders[id]().then(
      (track) => {
        loaded[id] = track;
        setArrived((n) => n + 1);
      },
      () => setFailed(id),
    );
  }, [id]);

  return { track: loaded[id], failed: failed === id };
}
