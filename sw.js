// Service worker AM Cosmetics&Shop : site hors-ligne + cache des images
const VERSION = 'amcs-v3';
const SHELL = ['./','index.html','css/style.css','js/app.js','js/config.js','js/install.js','products.json','manifest.webmanifest','assets/logo.webp','assets/logo-160.webp','icons/icon-192.png','icons/apple-touch-icon.png','icons/favicon-32.png'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  const req = e.request; if(req.method!=='GET') return;
  const url = new URL(req.url);
  // Espace de gestion et API privée : jamais mis en cache. Seuls le catalogue et les photos passent par le cache.
  if(url.origin===location.origin && (url.pathname.startsWith('/gestion') || (url.pathname.startsWith('/api/') && url.pathname!=='/api/products' && !url.pathname.startsWith('/api/img/')))) return;
  if(url.origin!==location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return; // pixel, wa.me... : réseau direct
  const isImg = /\.(webp|png|jpe?g|svg|ico)$/i.test(url.pathname) || url.pathname.startsWith('/api/img/');
  const isFont = url.origin!==location.origin;
  if(isImg){ // images : cache d'abord
    e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>{ if(res.ok){ const c=res.clone(); caches.open(VERSION).then(ch=>ch.put(req,c)); } return res; })));
    return;
  }
  // reste (pages, CSS, JS, products.json, polices) : réseau d'abord avec copie en cache, repli hors-ligne
  e.respondWith(fetch(req).then(res=>{ if(res.ok||res.type==='opaque'){ const c=res.clone(); caches.open(VERSION).then(ch=>ch.put(req,c)); } return res; })
    .catch(()=>caches.match(req).then(r=>r||(req.mode==='navigate'?caches.match('index.html'):undefined))));
});
