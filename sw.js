/* Mind The Count — offline service worker */
const CACHE = 'mtc-v4';
const ASSETS = [
  './',
  './index.html',
  './blackjack-trainer.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/icon-180.png',
  './favicon.ico',
  /* Fetched after the shell rather than with it: the reason these live outside
     the app is that a first visit should not pay 4.5MB for a background bed and
     a wider rotation of the same lines. allSettled already tolerates a miss. */
  './media/ambience.js',
  './media/clips-extra.js',
  './icons/favicon-16.png',
  './icons/favicon-32.png',
  './icons/favicon-48.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(cache =>
      Promise.allSettled(ASSETS.map(a => cache.add(a)))  /* tolerate whichever names this host lacks */
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  /* the page itself: network-first so updates arrive; cached copy only when offline */
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      }).catch(() =>
        caches.match(e.request, {ignoreSearch: true})
          .then(hit => hit || caches.match('./blackjack-trainer.html'))
          .then(hit => hit || caches.match('./index.html'))
      )
    );
    return;
  }
  /* everything else: cache-first */
  e.respondWith(
    caches.match(e.request, {ignoreSearch: true}).then(hit => {
      if (hit) return hit;
      return fetch(e.request).then(res => {
        if (res && res.ok && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      });
    })
  );
});
