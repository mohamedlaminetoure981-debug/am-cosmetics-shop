// Build Netlify : copie le site dans dist/ et intègre à la page d'accueil un instantané des produits et de la boutique,
// pour un premier affichage immédiat (la page se met ensuite à jour toute seule depuis /api/products).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
for (const f of ['index.html', 'css', 'js', 'assets', 'images', 'icons', 'fonts', 'gestion', 'splash', 'offline.html', 'products.json', 'manifest.webmanifest', 'sw.js', 'robots.txt', 'sitemap.xml', 'apple-touch-icon.png', 'apple-touch-icon-precomposed.png']) {
  fs.cpSync(path.join(root, f), path.join(dist, f), { recursive: true });
}
fs.rmSync(path.join(dist, 'assets', 'logo.png'), { force: true }); // PNG HD : sert uniquement à générer les icônes

const site = (process.env.URL || 'https://am-cosmetics-shop.netlify.app').replace(/\/$/, '');
async function getJson(url, ms = 8000) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); }
}
let snap = null, source = '';
try { const d = await getJson(site + '/api/products'); if (Array.isArray(d.produits) && d.produits.length) { snap = d; source = 'API en ligne'; } } catch (e) { console.log('Instantané : API indisponible (' + e.message + ')'); }
if (!snap) { snap = JSON.parse(fs.readFileSync(path.join(root, 'products.json'), 'utf8')); snap = { produits: snap.produits }; source = 'products.json'; }
// Le site en ligne peut encore tourner sur l'ancienne version (sans références) pendant ce build : on complète depuis products.json.
if (snap.produits.some((p) => !p.ref)) {
  const { ensureRefs } = await import('../netlify/lib/catalog.mjs');
  ensureRefs(snap.produits, JSON.parse(fs.readFileSync(path.join(root, 'products.json'), 'utf8')).produits);
}
let shop = null;
try { const d = await getJson(site + '/api/shop'); if (d && d.shop) shop = d.shop; } catch { /* facultatif */ }

const safe = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const file = path.join(dist, 'index.html');
let html = fs.readFileSync(file, 'utf8');
if (!html.includes('<!--SNAPSHOT-->')) throw new Error('Marqueur <!--SNAPSHOT--> introuvable dans index.html');
html = html.replace('<!--SNAPSHOT-->', `<script>window.__SNAP=${safe({ t: source === 'API en ligne' ? Date.now() : 0, produits: snap.produits })};${shop ? `window.__SHOP=${safe(shop)};` : ''}</script>`);
fs.writeFileSync(file, html);
console.log(`Instantané intégré : ${snap.produits.length} produits (${source}), ${Math.round(Buffer.byteLength(safe(snap)) / 1024)} Ko`);
