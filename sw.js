/* Offline-støtte.
   - Appen og planen: nett først (med tidsavbrudd), ellers mellomlageret. Lagres ved første besøk.
   - Kartfliser og skrift fra OpenFreeMap: mellomlageret først. Flisene har fast adresse per versjon,
     men lagres uten versjonsnummeret, så de som er lastet ned fortsatt virker når OpenFreeMap
     lager en ny versjon. Kartlageret beholdes når appen oppdateres.
   Bump APP-navnet når appen endres, og ?v= på css/js i index.html og ASSET_V i js/app.js (de må følge hverandre). */
const APP = 'mexico-tur-app-v42';
const MAP = 'mexico-tur-kart-v1';
const MAP_MAX = 6000; // maks antall fliser/filer i kartlageret
const TIMEOUT = 3500;

const SHELL = [
  './',
  'css/style.css',
  'js/core.js',
  'js/github.js',
  'js/agent.js',
  'js/lenker.js',
  'js/map.js',
  'js/map-lite.js',
  'js/fanelinje.js',
  'js/app.js',
  'data/plan.json',
  'data/airports.json',
  'data/routes.json',
  'data/klima.json',
  'vendor/maplibre-gl-5.24.2/maplibre-gl.js',
  'vendor/maplibre-gl-5.24.2/maplibre-gl.css',
  'icon.svg',
  'apple-touch-icon.png',
  'apple-touch-icon-v21.png',
  'icon-192.png',
  'manifest.webmanifest',
  'kalender.ics',
];
const OFM = 'tiles.openfreemap.org';

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(APP).then((c) => Promise.all(SHELL.map((path) => {
      const url = new URL(path, self.registration.scope);
      // no-cache: spør serveren, men får 304 (nesten ingenting) for filer siden nettopp lastet ned
      return fetch(url, { cache: 'no-cache' })
        .then((res) => (res.ok ? c.put(url.origin + url.pathname, res) : null))
        .catch(() => null);
    }))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('mexico-tur') && k !== APP && k !== MAP).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function withTimeout(p, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (err) => { clearTimeout(t); reject(err); });
  });
}

// Nett først. Svarer nettet ikke innen TIMEOUT, brukes lageret (og svaret fra nettet lagres når det kommer).
// Egne filer hentes med cache: 'no-cache', så nettleserens HTTP-lager (GitHub Pages: max-age=600)
// aldri gir en gammel app.js sammen med en ny index.html.
function networkFirst(req, key, cacheName, fresh) {
  const net = (fresh ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req)).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(cacheName).then((c) => c.put(key, copy)); }
    return res;
  });
  return withTimeout(net, TIMEOUT)
    .catch(() => caches.match(key).then((hit) => hit || net))
    .catch(() => Response.error());
}

// /planet/20261214_190122_pt/7/29/56.pbf -> /planet/7/29/56.pbf
function tileKey(url) {
  return `https://${OFM}${url.pathname.replace(/^\/([a-z]+)\/[^/]+\/(\d+\/\d+\/\d+\.pbf)$/, '/$1/$2')}`;
}

let puts = 0;
function trim() {
  return caches.open(MAP).then((c) => c.keys().then((keys) => {
    const extra = keys.length - MAP_MAX;
    return extra > 0 ? Promise.all(keys.slice(0, extra).map((k) => c.delete(k))) : null;
  }));
}

function cacheFirst(req, key) {
  return caches.open(MAP).then((c) => c.match(key).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) {
      c.put(key, res.clone());
      if (++puts % 200 === 0) trim();
    }
    return res;
  })));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    // Lenker med ?nå=… og #id skal også virke uten nett
    const key = url.origin + url.pathname;
    e.respondWith(networkFirst(req, key, APP, true));
    return;
  }

  if (url.hostname === OFM) {
    if (/\.pbf$/.test(url.pathname)) {
      const key = url.pathname.startsWith('/fonts/') ? url.href : tileKey(url);
      e.respondWith(cacheFirst(req, key));
    } else {
      // TileJSON (/planet): sier hvilken flisversjon som gjelder nå
      e.respondWith(networkFirst(req, url.href, MAP));
    }
  }
  // Alt annet (vær, søk, GitHub API, Claude API, Google Maps) går rett til nettet og lagres aldri.
  // Kall til api.anthropic.com er POST og slipper uansett forbi (se toppen av lytteren).
});
