// Catalogue produits stocké dans Netlify Blobs. Premier lancement : import de products.json.
import fs from 'node:fs';
import path from 'node:path';
import { db, mutateJson } from './db.mjs';

const KEY = 'catalog.json';

async function loadSeed(origin) {
  const roots = [process.env.LAMBDA_TASK_ROOT, process.cwd(), path.resolve(process.cwd(), '..')].filter(Boolean);
  for (const r of roots) {
    try { return JSON.parse(fs.readFileSync(path.join(r, 'products.json'), 'utf8')).produits || []; } catch { /* essai suivant */ }
  }
  try { const r = await fetch(new URL('/products.json', origin)); if (r.ok) return (await r.json()).produits || []; } catch { /* rien */ }
  return [];
}

export async function getCatalog(origin) {
  const cur = await db().get(KEY, { type: 'json' });
  if (cur && Array.isArray(cur.produits)) return cur.produits;
  const seed = (await loadSeed(origin)).map((p) => ({ ...p, epuise: false }));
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
  } catch { /* hors Netlify ou jeton absent : le cache expire de lui-même en 60 s */ }
}
