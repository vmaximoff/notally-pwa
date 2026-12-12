const CACHE_NAME = 'notally-pwa-v227';
const ASSETS = [
  './',
  './index.html',
'./css/base.css',
'./css/cards.css',
'./css/editor.css',
'./css/navigation.css',
'./css/themes.css',
  './db.js',
  './utils.js',
  './crypto.js',
  './sync.js',
  './editor.js',
  './feed.js',
  './qrcode.js',
  './ui.js',
  './graph.js',
  './app.js',
  './tasks.js',
  './backup.js',
  './i18n.js',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './manifest.json'
];


self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});


self.addEventListener('fetch', (e) => {
  if (
    e.request.url.includes('github.com') ||
    e.request.url.includes('dropboxapi.com') ||
    e.request.url.includes('dropbox.com') ||
    e.request.url.includes('yandex.net') ||
    e.request.url.includes('yandex.ru') ||
    e.request.url.includes('workers.dev')
  ) return;


  if (url.hostname === 'https://googleapis.com' || url.hostname === 'https://gstatic.com') {
    event.respondWith(
      caches.open(CACHE_NAME).then(function(cache) {
        return cache.match(event.request).then(function(cached) {
          return cached || fetch(event.request).then(function(resp) {
            if (resp && resp.ok) cache.put(event.request, resp.clone());
            return resp;
          });
        });
      })
    );
    return;
  }

  
  
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((cached) => cached || fetch(e.request))
  );
});


