// Service worker AM Cosmetics&Shop : site hors-ligne + cache des images et polices.
// Règle d'or : jamais de vieux fichiers pour la page, le manifest et les icônes (ils passent toujours par le réseau).
const VERSION = 'amcs-v5';
const SHELL = ['/', '/index.html', '/css/style.css', '/js/app.js', '/js/config.js', '/js/install.js', '/products.json', '/fonts/montserrat-latin.woff2', '/fonts/playfair-latin.woff2', '/assets/logo-160.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                       // wa.me, Google Maps… : réseau direct
  const p = url.pathname;
  // Espace de gestion et API privée : jamais mis en cache. Seuls le catalogue, la boutique et les photos passent par le cache.
  if (p.startsWith('/gestion') || (p.startsWith('/api/') && p !== '/api/products' && p !== '/api/shop' && !p.startsWith('/api/img/'))) return;
  // Manifest et icônes (dont apple-touch-icon) : directement le réseau, jamais une ancienne copie.
  if (/\.webmanifest$/.test(p) || p.startsWith('/icons/') || /^\/apple-touch-icon/.test(p) || p === '/sw.js') return;
  const cacheFirst = /\.(woff2|webp|jpe?g|png|svg)$/i.test(p) || p.startsWith('/api/img/');
  if (cacheFirst) { // images et polices : cache d'abord (les photos produits ont un nom unique)
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { if (res.ok) { const c = res.clone(); caches.open(VERSION).then(ch => ch.put(req, c)); } return res; })));
    return;
  }
  // reste (page, CSS, JS, catalogue) : réseau d'abord avec copie en cache, repli hors-ligne
  e.respondWith(fetch(req).then(res => { if (res.ok) { const c = res.clone(); caches.open(VERSION).then(ch => ch.put(req, c)); } return res; })
    .catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('/index.html') : undefined))));
});
