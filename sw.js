/* Enkel offline-støtte: appen og planen hentes fra nettet først,
   og fra mellomlageret hvis du er uten dekning. Kartfliser lagres ikke. */
const CACHE = 'mexico-tur-v2';
const SHELL = [
  './',
  'css/style.css',
  'js/app.js',
  'data/plan.json',
  'icon.svg',
  'apple-touch-icon.png',
  'manifest.webmanifest',
];
const CDN = [
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
];

// Lagre appen og planen med en gang, så den virker uten nett fra første besøk.
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => Promise.all([
      ...SHELL.map((path) => {
        const url = new URL(path, self.registration.scope);
        return fetch(url, { cache: 'no-store' })
          .then((res) => (res.ok ? c.put(url.origin + url.pathname, res) : null))
          .catch(() => null);
      }),
      ...CDN.map((url) => fetch(url, { mode: 'cors' })
        .then((res) => (res.ok ? c.put(url, res) : null))
        .catch(() => null)),
    ])).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    const key = url.origin + url.pathname;
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(key, copy));
          }
          return res;
        })
        .catch(() => caches.match(key).then((hit) => hit || Response.error()))
    );
    return;
  }

  // Leaflet fra CDN har låst versjon, så den kan hentes fra lageret først.
  if (url.hostname === 'unpkg.com') {
    e.respondWith(
      caches.match(req.url).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok || res.type === 'opaque') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }))
    );
  }
});
