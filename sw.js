// Vaani service worker: keeps the app shell available with weak or no signal.
const CACHE = 'vaani-v25';
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './data.js',
  './i18n.js',
  './parser.js',
  './art.js',
  './lucide.js',
  './rani.jpg',
  './sunita.jpg',
  './meena.jpg',
  './lakshmi-bai.jpg',
  './pooja.jpg',
  './kavita.jpg',
  './geeta.jpg',
  './savitri.jpg',
  './rekha.jpg',
  './sarla.jpg',
  './anita.jpg',
  './pushpa.jpg',
  './app.js',
  './icon.svg',
  './icon-maskable.svg',
  './manifest.webmanifest',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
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
  const sameOrigin = url.origin === self.location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return;

  // Network first for the app shell so edits show up; cache as fallback offline.
  e.respondWith(
    fetch(req, sameOrigin ? { cache: 'no-cache' } : undefined)
      .then((res) => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
  );
});
