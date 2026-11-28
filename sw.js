// SUPER DK WORLD 서비스 워커: 한 번 열면 인터넷 없이도 실행된다.
// 파일을 고친 뒤에는 아래 버전을 올려야 기기에 새 버전이 내려간다.
const CACHE_NAME = 'super-dk-world-v3.0.0';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './js/sprites.js',
  './js/audio.js',
  './js/levels.js',
  './js/game.js',
  './js/controls.js',
  './js/render.js',
  './js/ui.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// 캐시 우선 + 뒤에서 최신본 갱신 (stale-while-revalidate)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request, { ignoreSearch: true }).then((cached) => {
        const fresh = fetch(event.request)
          .then((response) => {
            if (response && response.ok) cache.put(event.request, response.clone());
            return response;
          })
          .catch(() => cached || cache.match('./index.html'));
        return cached || fresh;
      })
    )
  );
});
