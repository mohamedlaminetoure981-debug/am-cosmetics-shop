// Catalogue produits stocké dans Netlify Blobs. Premier lancement : import de products.json.
import fs from 'node:fs';
import path from 'node:path';
import { db, mutateJson } from './db.mjs';
import { REF, REF_PREFIX } from './validate.mjs';

const KEY = 'catalog.json';

async function loadSeed(origin) {
  const roots = [process.env.LAMBDA_TASK_ROOT, process.cwd(), path.resolve(process.cwd(), '..')].filter(Boolean);
  for (const r of roots) {
    try { return JSON.parse(fs.readFileSync(path.join(r, 'products.json'), 'utf8')).produits || []; } catch { /* essai suivant */ }
  }
  try { const r = await fetch(new URL('/products.json', origin)); if (r.ok) return (await r.json()).produits || []; } catch { /* rien */ }
  return [];
}

/* Référence courte par article (P03 perruque, R12 robe, B07 beauté, A02 accessoire).
   Attribuée une seule fois puis conservée ; on reprend celle de products.json quand elle existe. */
export function ensureRefs(list, seed = []) {
  const fromSeed = new Map(seed.filter((p) => p.ref).map((p) => [p.id, p.ref]));
  const used = new Set();
  let changed = false;
  for (const p of list) {
    const pre = REF_PREFIX[p.categorie] || 'A';
    if (p.ref && (!REF.test(p.ref) || p.ref[0] !== pre || used.has(p.ref))) { delete p.ref; changed = true; }
    if (p.ref) used.add(p.ref);
  }
  for (const p of [...list].reverse()) { // les plus anciens d'abord
    if (p.ref) continue;
    const pre = REF_PREFIX[p.categorie] || 'A';
    const s = fromSeed.get(p.id);
    if (s && s[0] === pre && !used.has(s)) p.ref = s;
    else {
      let n = 1;
      for (const r of used) if (r[0] === pre) n = Math.max(n, Number(r.slice(1)) + 1);
      p.ref = pre + String(n).padStart(2, '0');
    }
    used.add(p.ref); changed = true;
  }
  return changed;
}

export async function getCatalog(origin) {
  const cur = await db().get(KEY, { type: 'json' });
  if (cur && Array.isArray(cur.produits)) {
    if (!cur.produits.some((p) => !p.ref)) return cur.produits;
    // Ancien catalogue sans références : on les ajoute une fois pour toutes.
    const seed = await loadSeed(origin);
    let out = cur.produits;
    await mutateJson(KEY, () => ({ produits: [] }), async (doc) => { out = doc.produits || []; ensureRefs(out, seed); return { ...doc, produits: out }; });
    return out;
  }
  const raw = await loadSeed(origin);
  const seed = raw.map((p) => ({ ...p, epuise: false }));
  ensureRefs(seed, raw);
  if (!seed.length) return [];
  // onlyIfNew : si deux visiteurs arrivent en même temps au tout premier lancement, un seul import est gardé.
  await db().setJSON(KEY, { produits: seed, seeded: new Date().toISOString() }, { onlyIfNew: true });
  const again = await db().get(KEY, { type: 'json' });
  return again && again.produits ? again.produits : seed;
}

export async function updateCatalog(origin, fn) {
  await getCatalog(origin); // garantit l'import initial
  let result;
  await mutateJson(KEY, () => ({ produits: [] }), async (doc) => {
    const list = doc.produits || [];
    result = await fn(list);
    return { ...doc, produits: list, updated: new Date().toISOString() };
  });
  return result;
}

export async function purge() {
  try {
    const { purgeCache } = await import('@netlify/functions');
    await purgeCache({ tags: ['products'] });
  } catch (e) { console.warn('purge products:', e && e.message); /* le cache expire de lui-même en 30 s */ }
}
