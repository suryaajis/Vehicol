// Cangkang aplikasi tetap terbuka saat sinyal hilang. Data permainan selalu dari server.
const CANGKANG = 'cangkang-1', TETAP = 'tetap-1';
self.addEventListener('install', (e) => e.waitUntil(caches.open(CANGKANG).then((c) => c.add('/')).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((k) => Promise.all(k.filter((n) => n !== CANGKANG && n !== TETAP).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok) { const s = r.clone(); caches.open(CANGKANG).then((c) => c.put('/', s)); }
      return r;
    }).catch(() => caches.match('/')));
  } else if (/^\/(aset|vision)\//.test(u.pathname)) {
    e.respondWith(caches.match(e.request).then((ada) => ada || fetch(e.request).then((r) => {
      if (r.ok) { const s = r.clone(); caches.open(TETAP).then((c) => c.put(e.request, s)); }
      return r;
    })));
  }
});
