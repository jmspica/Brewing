/* 브루잉 추출 시뮬레이터 서비스워커: 한 번 열면 인터넷 없이도 실행됩니다. */
const VERSION = "brew-sim-926167a9ed";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./fonts/brew-sans-kr-400.woff2",
  "./fonts/brew-sans-kr-500.woff2",
  "./fonts/brew-sans-kr-600.woff2",
  "./fonts/gowun-700-0.woff2",
  "./fonts/gowun-700-1.woff2",
  "./fonts/gowun-700-2.woff2",
  "./fonts/gowun-700-3.woff2",
  "./fonts/gowun-700-4.woff2",
  "./fonts/gowun-700-5.woff2",
  "./fonts/gowun-700-6.woff2",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
  "./icons/favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("brew-sim-") && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function timeout(ms) { return new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)); }

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  // 화면(HTML): 온라인이면 최신본, 느리거나 오프라인이면 저장본
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try {
        const res = await Promise.race([fetch(req), timeout(4000)]);
        if (res && res.ok) { await cache.put("./index.html", res.clone()); return res; }
        throw new Error("bad response");
      } catch (err) {
        return (await cache.match("./index.html")) || (await caches.match(req, { ignoreSearch: true })) || Response.error();
      }
    })());
    return;
  }

  // 글꼴·아이콘 등: 저장본 우선
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  })());
});
