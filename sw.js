// SUPER DK WORLD 서비스 워커: 한 번 열면 인터넷 없이도 실행된다.
// 파일을 고친 뒤에는 아래 버전을 올려야 기기에 새 버전이 내려간다.
const CACHE_NAME = 'super-dk-world-v3.3.0';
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
  // cache: 'reload' — 브라우저 HTTP 캐시(최대 10분)에 남은 옛 파일이 새 버전에 섞이지 않게 서버에서 바로 받는다
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// 인터넷이 되면 항상 최신본(네트워크 우선), 안 되면 저장해 둔 파일로 실행
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      fetch(event.request, { cache: 'no-cache' })
        .then((response) => {
          if (response && response.ok) cache.put(event.request, response.clone());
          return response;
        })
        .catch(() => cache.match(event.request, { ignoreSearch: true }).then((cached) => cached || cache.match('./index.html')))
    )
  );
});
