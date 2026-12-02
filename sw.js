/* 2027 Planner service worker: network first so a new GitHub/Cloudflare upload shows up on the next open; cache is the offline fallback.
   Pages are always cached under "./" and stored as clean (non-redirected) responses, because browsers refuse a redirected response for a page load
   (Cloudflare redirects /index.html to /). */
const V = 'planner-2027-0.11.0';
const FILES = ['./manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png', './config.js', './whatsnew.js'];
const ROOT = () => new Request(new URL('./', self.location).href);
const clean = r => (r && r.redirected) ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(async c => {
    try { const r = await fetch(ROOT()); if (r && r.ok) await c.put(ROOT(), await clean(r)); } catch (_) { }
    await Promise.all(FILES.map(f => c.add(f).catch(() => { })));
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const nav = r.mode === 'navigate';
  const k = nav ? ROOT() : r;
  e.respondWith((async () => {
    try {
      const res = await fetch(r);
      if (res && res.ok) { const c = await clean(res.clone()); caches.open(V).then(x => x.put(k, c)).catch(() => { }); }
      return res;
    } catch (_) {
      const m = await caches.match(k, { ignoreSearch: true });
      if (m) return m;
      return nav ? ((await caches.match(ROOT())) || Response.error()) : Response.error();
    }
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { for (const c of l) { if ('focus' in c) return c.focus(); } return self.clients.openWindow('./'); }));
});
