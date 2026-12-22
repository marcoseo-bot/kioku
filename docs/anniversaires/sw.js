/* Service worker : met toute l'appli en cache pour qu'elle marche hors connexion. */
const VERSION = "tanjobi-4488d52ef5";
const FILES = ["./", "app.js", "fonts/ShipporiMincho-600.woff2", "fonts/ZenKakuGothicNew-400.woff2", "fonts/ZenKakuGothicNew-700.woff2", "fonts/fonts.css", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "index.html", "manifest.webmanifest", "styles.css"];
const NESTED = [].map(d => new URL(d + "/", self.registration.scope).pathname); // autres applis : elles ont leur propre service worker
const MINE = VERSION.split("-")[0] + "-"; // les caches sont partagés par toutes les applis du site
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(MINE) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || NESTED.some(p => new URL(e.request.url).pathname.startsWith(p))) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request).then(res => {
    if (res.ok && new URL(e.request.url).origin === location.origin) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); }
    return res;
  }).catch(() => caches.open(VERSION).then(c => c.match("index.html")))));
});
