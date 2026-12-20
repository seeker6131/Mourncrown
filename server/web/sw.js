// Life City service worker: what lets the game and the back office be installed as apps, and the Thai page shown
// when a page is opened with no internet. Only page loads come here, network first (the newest page always wins);
// the game's files, the server API and the live connection never pass through it and nothing of theirs is kept,
// so an update still reaches everyone at once.
const CACHE = 'cl-offline-1';
const OFFLINE = '/offline.html';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.add(new Request(OFFLINE, { cache: 'reload' }))).then(() => self.skipWaiting()));
  // where the browser can, everything that is not a page load skips this worker completely (no delay at all on
  // the game's files); elsewhere the fetch handler below lets them through untouched
  try {
    if (e.addRoutes) e.waitUntil(e.addRoutes({ condition: { not: { requestMode: 'navigate' } }, source: 'network' }).catch(() => {}));
  } catch (x) { /* older browser: the fetch handler does the same */ }
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    // the page request starts while this worker wakes up, so opening the game is no slower than without it
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  // not a page (or a form sent to the server): the browser fetches it as usual
  if (e.request.mode !== 'navigate' || e.request.method !== 'GET' || new URL(e.request.url).pathname.startsWith('/api/')) return;
  e.respondWith((async () => {
    try {
      const pre = await e.preloadResponse;
      return pre || await fetch(e.request);
    } catch (x) {
      return (await caches.match(OFFLINE)) || Response.error();
    }
  })());
});
