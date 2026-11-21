// Service worker de Cookbook : permet d'ouvrir l'appli et ses fiches sans connexion (cuisine sans réseau…).
// - Fichiers de l'appli : réseau d'abord, copie locale si le réseau manque.
// - Polices Google : copie locale d'abord.
// Penser à ajouter ici tout nouveau fichier js et à changer le nom du cache.
const CACHE = 'cookbook-20261121-2';
const CORE = [
  './', './index.html', './manifest.json', './css/styles.css',
  './js/config.js', './js/i18n.js', './js/util.js', './js/demo.js', './js/data.js', './js/core.js',
  './js/library.js', './js/recipe.js', './js/cook.js', './js/shopping.js', './js/add.js', './js/igexport.js', './js/import.js', './js/boot.js',
  './icon-192.png', './icon-32.png',
];
const STATIC_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(CORE.map(url => cache.add(url).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE && k.startsWith('cookbook-')).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) event.respondWith(networkFirst(req));
  else if (STATIC_HOSTS.includes(url.hostname)) event.respondWith(cacheFirst(req));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    const cached = await cache.match(req, { ignoreSearch: true })
      || (req.mode === 'navigate' ? await cache.match('./index.html') : null);
    if (cached) return cached;
    throw e;
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}
