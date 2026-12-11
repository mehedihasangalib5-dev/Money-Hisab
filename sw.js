const C = 'mh7', F = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/icons.js', 'img/logo-icon.svg', 'img/logo-full.svg', 'js/firebase-config.js', 'manifest.json'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(F))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x))))));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(C).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
});
