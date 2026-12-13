const CACHE_NAME = 'notally-pwa-v248';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './css/base.css',
  './css/navigation.css',
  './css/cards.css',
  './css/editor.css',
  './css/themes.css',
  './db.js',
  './utils.js',
  './crypto.js',
  './qrcode.js',
  './sync.js',
  './backup.js',
  './feed.js',
  './editor.js',
  './tasks.js',
  './graph.js',
  './ui.js',
  './i18n.js',
  './app.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = e.request.url;

  if (
    e.request.method !== 'GET' ||
    url.startsWith('blob:') ||
    url.startsWith('data:') ||
    url.includes('github.com') ||
    url.includes('dropboxapi.com') ||
    url.includes('dropbox.com') ||
    url.includes('yandex.net') ||
    url.includes('yandex.ru') ||
    url.includes('https://cloudflare.com') ||
    url.includes('workers.dev')
  ) return;

  if (url.includes('https://googleapis.com') || url.includes('https://gstatic.com')) {
    e.respondWith(
      caches.open(CACHE_NAME).then((cache) => {
        return cache.match(e.request).then((cached) => {
          return cached || fetch(e.request).then((resp) => {
            if (resp && resp.ok) cache.put(e.request, resp.clone());
            return resp;
          }).catch(() => cached);
        });
      })
    );
    return;
  }

  // Строгий Cache-First для мгновенного оффлайн-старта без ожидания сети
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((resp) => {
        if (resp && resp.ok && url.startsWith(self.location.origin)) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy));
        }
        return resp;
      });
    })
  );
});
