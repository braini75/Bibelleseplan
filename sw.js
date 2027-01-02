const CACHE = 'in-guter-zeit-__BUILD_VERSION__';
const ASSETS = ['./', './index.html', './style.css', './app.js', './storage.js', './plan.js', './print.js', './bibleserver.js', './catch-up.js', './bible-data.js', './section-data.js', './manifest.webmanifest', './icon.svg' /* BUILD_ICONS */];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('in-guter-zeit-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request)));
});