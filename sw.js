// Service worker de My Recipe Book : permet d'ouvrir l'appli sans connexion.
// - Fichiers de l'appli : réseau d'abord (on reçoit toujours la dernière version),
//   copie locale seulement si le réseau manque. Tout nouveau fichier js va dans CORE.
// - Bibliothèques Firebase et polices (adresses versionnées) : copie locale d'abord.
// - Données (Firestore, connexion) : jamais interceptées, Firestore garde sa propre copie locale.
const CACHE = 'my-recipe-book';
const CORE = [
  './', './index.html', './manifest.json', './manifest.fr.json', './css/styles.css',
  './js/config.js', './js/i18n.js', './js/units.js', './js/photos.js', './js/paste.js', './js/data.js', './js/demo.js', './js/app.js',
  './icon.svg', './icon-192.png', './icon-512.png', './icon-32.png', './icon-180.png',
];
const STATIC_HOSTS = ['www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (STATIC_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html'))));
});
