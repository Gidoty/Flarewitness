/* FlareWitness service worker. Keeps the witness form usable with no signal.
 * Caches only: this site's static files, and the witness and privacy pages.
 * It never caches /api, so reports are never stored by the worker. */
const VERSION = "fw-sw-1";
const STATIC = `${VERSION}-static`;
const PAGES = `${VERSION}-pages`;
const PAGE_PATHS = ["/witness", "/pcm/witness", "/privacy", "/pcm/privacy"];

async function precache() {
  const pages = await caches.open(PAGES);
  const statics = await caches.open(STATIC);
  const assets = new Set();
  for (const path of PAGE_PATHS) {
    try {
      const res = await fetch(path);
      if (!res.ok) continue;
      await pages.put(path, res.clone());
      const html = await res.text();
      for (const m of html.matchAll(/\/_next\/static\/[^"'\\\s)]+/g)) assets.add(m[0]);
    } catch {
      /* offline during install: the page is cached on a later visit */
    }
  }
  await Promise.allSettled([...assets].map((a) => statics.add(a)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  if (req.mode === "navigate" && PAGE_PATHS.includes(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(PAGES).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || Response.error())),
    );
  }
});
