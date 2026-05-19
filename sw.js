const CACHE_NAME = 'toolbox-v11';
const ASSETS = [
    './',
    './index.html',
    './css/style.css',
    './pages/stopwatch.html',
    './pages/timer.html',
    './pages/counter.html',
    './pages/hex-ascii.html',
    './pages/qrcode.html',
    './pages/converter.html',
    './pages/notes.html',
    './js/stopwatch.js',
    './js/timer.js',
    './js/counter.js',
    './js/hex-ascii.js',
    './js/qrcode.js',
    './js/converter.js',
    './js/notes.js',
    './js/version.js'
];

self.addEventListener('install', (e) => {
    self.skipWaiting();
    e.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (e) => {
    const url = new URL(e.request.url);
    const isJsOrCss = url.pathname.endsWith('.js') || url.pathname.endsWith('.css');

    if (isJsOrCss) {
        e.respondWith(
            fetch(e.request)
                .then((response) => {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
                    return response;
                })
                .catch(() => caches.match(e.request))
        );
    } else {
        e.respondWith(
            caches.match(e.request).then((response) =>
                response || fetch(e.request).catch(() => caches.match('./index.html'))
            )
        );
    }
});
