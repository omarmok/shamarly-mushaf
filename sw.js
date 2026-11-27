// يحفظ ملفات الموقع والصفحات اللي اتفتحت قبل كده، عشان تفتح بسرعة ومن غير نت.
const SHELL = 'shell-v5';
const PAGES = 'pages-v1';
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'data.js', 'adhkar.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => ![SHELL, PAGES].includes(k)).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // صور صفحات المصحف: من الذاكرة الأول
  if (url.hostname.endsWith('archive.org')) {
    e.respondWith(caches.open(PAGES).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') c.put(e.request, res.clone());
      return res;
    }));
    return;
  }
  // ملفات الموقع: من النت الأول، ولو مفيش نت من الذاكرة
  if (url.origin === location.origin) {
    e.respondWith(fetch(e.request).then((res) => {
      const copy = res.clone(); caches.open(SHELL).then((c) => c.put(e.request, copy)); return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
  }
  // الصوت والإذاعة: مباشرة من النت
});
