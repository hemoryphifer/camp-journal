importScripts('version.js');

const PREFIX = 'camp-journal-';
const CACHE = PREFIX + self.APP_VERSION;
// './' and not 'index.html': the host redirects index.html to '/', and Safari
// rejects a redirected response for a page load.
const FILES = [
  './', 'styles.css', 'version.js', 'db.js', 'photo.js', 'app.js',
  'manifest.webmanifest', 'icon-180.png', 'icon-512.png',
];

// Install: download every file, skipping the HTTP cache. All or nothing.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

// Activate: drop caches from older versions.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Fetch: answer from this version's cache first, then the network.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.open(CACHE)
      .then((cache) => cache.match(event.request, { ignoreSearch: true }))
      .then((hit) => hit || fetch(event.request))
  );
});
