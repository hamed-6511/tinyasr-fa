// Offline service worker for the Persian tinyasr PWA.
// All app files (including the 35.8 MB Persian model) are precached by the page before this worker
// is registered; install verifies the cache, activate cleans old versions, and fetch is cache-first
// with a network refresh of index.html when online.
const CACHE = "tinyasr-fa-v1";
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-512-maskable.png", "./apple-touch-icon.png", "./assets/tinyasr-relaxed.wasm", "./assets/tinyasr.wasm", "./assets/silero_vad.onnx.gz", "./assets/tinypar.tpar.gz", "./assets/sample.wav", "./assets/tinyasr-LICENSE.txt", "./assets/fa.tzf.gz"];
const scope = self.registration.scope;
const abs = u => new URL(u, scope).href;
const INDEX = abs("./index.html");

const mimeOf = u => {
  const p = u.split("?")[0];
  if (p.endsWith(".wasm")) return "application/wasm";
  if (p.endsWith(".gz")) return "application/gzip";
  if (p.endsWith(".wav")) return "audio/wav";
  if (p.endsWith(".png")) return "image/png";
  if (p.endsWith(".webmanifest")) return "application/manifest+json";
  if (p.endsWith(".txt")) return "text/plain; charset=utf-8";
  return "text/html; charset=utf-8";
};

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const u of ASSETS) {
      const url = abs(u);
      if (await cache.match(url)) continue;
      const res = await fetch(url, { cache: "reload" });
      if (!res.ok) throw new Error("precache failed: " + url + " (" + res.status + ")");
      const headers = new Headers();
      headers.set("Content-Type", mimeOf(u));
      await cache.put(url, new Response(await res.blob(), { status: 200, statusText: "OK", headers }));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith("tinyasr-fa-") && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === "navigate") {
      // Instant offline-capable navigation from cache; refresh the cached page in the background when online.
      const cached = await cache.match(INDEX) || await cache.match(req, { ignoreSearch: true });
      const refresh = fetch(req).then(async res => {
        if (res.ok) {
          const headers = new Headers();
          headers.set("Content-Type", "text/html; charset=utf-8");
          const copy = res.clone();
          await cache.put(INDEX, new Response(await copy.blob(), { status: 200, statusText: "OK", headers }));
        }
        return res;
      }).catch(() => null);
      if (cached) {
        event.waitUntil(refresh);
        return cached;
      }
      return (await refresh) || Response.error();
    }

    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && url.pathname.includes("/assets/")) {
        const headers = new Headers();
        headers.set("Content-Type", res.headers.get("content-type") || mimeOf(url.pathname));
        await cache.put(req, new Response(await res.clone().blob(), { status: 200, headers }));
      }
      return res;
    } catch (err) {
      throw err;
    }
  })());
});
