/* The service worker. The build (vite.config.ts) puts the version and file list in place. */
const VERSION = "__VERSION__";
/** Saved when this version installs: the app's own files. */
const FILES = __FILES__;
const APP = `app-${VERSION}`;
/** Everything else under /assets/, saved when first used. Names are hashed, so never stale. */
const ASSETS = "assets";
const MAX_ASSETS = 300;
const PAGE_TIMEOUT_MS = 4000;

self.addEventListener("install", (event) => {
  // No skipWaiting: a new version takes over once pages running the old one are closed.
  event.waitUntil(
    caches
      .open(APP)
      .then((cache) => cache.addAll(FILES.map((url) => new Request(url, { cache: "reload" })))),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((n) => n !== APP && n !== ASSETS).map((n) => caches.delete(n))),
      )
      .then(() => self.clients.claim()),
  );
});

const saved = (request) => caches.match(request, { ignoreVary: true });

/** The network first, so a deploy shows up at once; the saved page when that fails or stalls. */
async function page(request) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), PAGE_TIMEOUT_MS);
  try {
    return await fetch(request, { signal: abort.signal });
  } catch (error) {
    const fallback = await saved("/index.html");
    if (fallback) return fallback;
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function asset(event) {
  const hit = await saved(event.request);
  if (hit) return hit;
  const response = await fetch(event.request);
  if (response.ok) {
    const copy = response.clone();
    event.waitUntil(
      caches.open(ASSETS).then(async (cache) => {
        await cache.put(event.request, copy);
        const keys = await cache.keys();
        await Promise.all(keys.slice(0, -MAX_ASSETS).map((k) => cache.delete(k)));
      }),
    );
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") event.respondWith(page(request));
  else if (url.pathname.startsWith("/assets/")) event.respondWith(asset(event));
  else if (FILES.includes(url.pathname))
    event.respondWith(saved(request).then((r) => r ?? fetch(request)));
});
