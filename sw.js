const V = "doodoodoo-ddfd131d44";
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k.startsWith("doodoodoo-")).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin && u.pathname.includes("/music/")) {
    // music: serve from the download cache (with Range support), else straight from the network
    e.respondWith(caches.open("ddd-music-v1").then(c => c.match(r.url)).then(m => {
      if (!m) return fetch(r);
      const rg = r.headers.get("range"); if (!rg) return m;
      return m.arrayBuffer().then(buf => { const x = /bytes=(\d*)-(\d*)/.exec(rg) || [], len = buf.byteLength, st = x[1] ? +x[1] : 0, en = x[2] ? Math.min(+x[2], len - 1) : len - 1;
        return new Response(buf.slice(st, en + 1), {status: 206, headers: {"Content-Type": "audio/mpeg", "Content-Range": `bytes ${st}-${en}/${len}`, "Content-Length": String(en - st + 1), "Accept-Ranges": "bytes"}}); });
    }));
  } else if (u.origin === location.origin) {
    // network first for the page so updates arrive; fall back to cache offline
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); return res; }).catch(() => caches.match(r, {ignoreSearch: true}).then(m => m || caches.match("index.html"))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); return res; })));
  }
});
