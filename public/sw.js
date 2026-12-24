importScripts('version.js');

const PREFIX = 'camp-journal-';
const CACHE = PREFIX + self.APP_VERSION;
// version.js lists every file with its fingerprint. './' and not 'index.html':
// the host redirects index.html to '/', and Safari rejects a redirected
// response for a page load.
async function download(url) {
  const response = await fetch(new Request(url, { cache: 'reload' }));
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

async function fingerprint(response) {
  const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

// Install: download every file and check it belongs to this version. If any
// does not, the install fails, the old version stays, and the browser tries
// again on a later visit.
async function install() {
  const files = await Promise.all(Object.entries(self.FILE_HASHES).map(async ([url, hash]) => {
    const response = await download(url);
    if (await fingerprint(response) !== hash) throw new Error(`${url} is from another version`);
    return [url, response];
  }));
  const version = await download('version.js');
  if (!(await version.clone().text()).includes(`APP_VERSION = '${self.APP_VERSION}'`)) {
    throw new Error('version.js is from another version');
  }
  files.push(['version.js', version]);
  const cache = await caches.open(CACHE);
  await Promise.all(files.map(([url, response]) => cache.put(url, response)));
}

// No skipWaiting: a new version takes over only after the app is closed, so
// one screen never loads half from each.
self.addEventListener('install', (event) => event.waitUntil(install()));

// Activate: drop caches from older versions.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))
      ))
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
