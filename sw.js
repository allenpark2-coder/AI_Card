const CACHE_NAME = 'srs-flashcard-v1';

// 需要預先快取的資源
const PRECACHE_URLS = [
  './',
  './AI科學記憶引擎.html',
  './manifest.json',
  './icons/icon.svg',
];

// CDN 資源（第一次載入後快取，之後離線也能用）
const CDN_URLS = [
  'https://cdn.tailwindcss.com',
  'https://unpkg.com/@phosphor-icons/web',
  'https://unpkg.com/react@18/umd/react.production.min.js',
  'https://unpkg.com/react-dom@18/umd/react-dom.production.min.js',
  'https://unpkg.com/@babel/standalone/babel.min.js',
];

// 安裝：預先快取本地資源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

// 啟動：清除舊版快取
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// 攔截請求：本地資源用 Cache First，CDN 用 Network First（有快取才離線）
self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // 圖片（loremflickr）：不快取，讓它正常 fetch 或失敗
  if (url.includes('loremflickr.com')) return;

  // CDN 資源：Network First，失敗時用快取
  const isCDN = CDN_URLS.some((cdn) => url.startsWith(cdn));
  if (isCDN) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // 本地資源：Cache First
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
