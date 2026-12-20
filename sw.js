// Service worker AM Cosmetics&Shop : site hors-ligne + cache des images et polices.
// Règle d'or : jamais de vieux fichiers pour la page, le manifest et les icônes (ils passent toujours par le réseau).
// Version : remplacée AUTOMATIQUEMENT au build par tools/sw-version.mjs ('amcs-' + commit Netlify).
// Ne jamais la modifier à la main : chaque push sur main crée une nouvelle version, installée automatiquement.
const CACHE_VERSION = 'amcs-dev';
const SHELL = ['/', '/index.html', '/offline.html', '/css/style.css', '/js/app.js', '/js/appfeel.js', '/js/config.js', '/js/install.js', '/js/update.js', '/products.json', '/fonts/montserrat-latin.woff2', '/fonts/playfair-latin.woff2', '/assets/logo-160.webp'];
// Installation : on prépare les fichiers de base, puis la nouvelle version prend la main TOUT DE SUITE
// (skipWaiting + clients.claim). js/update.js recharge alors la page une seule fois, discrètement.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  else if (d.type === 'GET_VERSION' && e.ports && e.ports[0]) e.ports[0].postMessage({ version: CACHE_VERSION });
});
// Activation : on supprime uniquement les anciens caches du service worker (panier, réglages et connexion ne sont pas concernés).
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

const put = (key, res) => { if (res && res.ok) { const c = res.clone(); caches.open(CACHE_VERSION).then(ch => ch.put(key, c)).catch(() => {}); } return res; };
const offline = () => caches.match('/offline.html').then(r => r || new Response('<!doctype html><meta charset="utf-8"><title>Pas de connexion</title><p style="font-family:sans-serif;padding:40px;text-align:center">Pas de connexion. <a href="">Réessayer</a></p>', { headers: { 'content-type': 'text/html; charset=utf-8' } }));

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                       // wa.me, Google Maps… : réseau direct
  const p = url.pathname;
  // Espace de gestion : jamais mis en cache. Hors connexion, on montre seulement la page « Pas de connexion ».
  if (p.startsWith('/gestion')) {
    if (req.mode === 'navigate') e.respondWith(fetch(req).catch(offline));
    return;
  }
  // Catalogue et infos boutique : TOUJOURS le réseau d'abord (jamais une vieille copie si internet marche).
  // La copie gardée (une seule, sans le paramètre ?v=) sert uniquement hors connexion.
  if (p === '/api/products' || p === '/api/shop') {
    e.respondWith(fetch(req, { cache: 'no-store' }).then(res => put(p, res)).catch(() => caches.match(p).then(r => r || Response.error())));
    return;
  }
  if (p.startsWith('/api/') && !p.startsWith('/api/img/')) return;   // API privée : réseau direct
  // Manifest et icônes (dont apple-touch-icon) : directement le réseau, jamais une ancienne copie.
  if (/\.webmanifest$/.test(p) || p.startsWith('/icons/') || p.startsWith('/splash/') || /^\/apple-touch-icon/.test(p) || p === '/sw.js') return;
  const cacheFirst = /\.(woff2|webp|jpe?g|png|svg)$/i.test(p) || p.startsWith('/api/img/');
  if (cacheFirst) { // images et polices : cache d'abord (les photos produits ont un nom unique)
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => put(req, res))));
    return;
  }
  // Pages : réseau d'abord ; hors connexion, l'appli gardée (les articles déjà vus restent consultables), sinon « Pas de connexion ».
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => put(p === '/' || p === '/index.html' ? '/index.html' : req, res)).catch(() => caches.match('/index.html').then(r => r || offline())));
    return;
  }
  // reste (CSS, JS, catalogue de secours) : réseau d'abord avec copie en cache, repli hors connexion
  e.respondWith(fetch(req).then(res => put(req, res)).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || Response.error())));
});
