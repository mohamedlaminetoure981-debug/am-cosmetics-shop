import { handle, json, readJson, HttpError, db } from '../lib/db.mjs';
import { requireAdmin } from '../lib/auth.mjs';
import { getCatalog, updateCatalog, purge, ensureRefs } from '../lib/catalog.mjs';
import * as V from '../lib/validate.mjs';

export const config = { path: ['/api/products', '/api/products/*'] };

const idFrom = (req, body) => {
  const u = new URL(req.url);
  const tail = decodeURIComponent(u.pathname.replace(/^\/api\/products\/?/, ''));
  return String(u.searchParams.get('id') || tail || (body && body.id) || '');
};

export default handle(async (req) => {
  const origin = new URL(req.url).origin;

  if (req.method === 'GET') {
    const produits = await getCatalog(origin);
    return json({ produits }, 200, {
      // Navigateur : toujours revérifier. Réseau Netlify : 60 s (vidé aussitôt à chaque modification).
      'cache-control': 'public, max-age=0, must-revalidate',
      'netlify-cdn-cache-control': 'public, s-maxage=30',   // 30 s maximum au CDN, sans copie périmée ; vidé à chaque enregistrement
      'cache-tag': 'products',
    });
  }

  requireAdmin(req);

  if (req.method === 'POST') {
    const body = await readJson(req);
    const created = await updateCatalog(origin, (list) => {
      const id = V.makeId(V.str(body.nom, "Le nom de l'article", { min: 1, max: 120 }), new Set(list.map((p) => p.id)));
      const p = V.product({ ...body, ref: undefined }, id); // la référence est toujours attribuée par le serveur
      list.unshift(p);
      ensureRefs(list);
      return p;
    });
    await purge();
    return json({ ok: true, produit: created }, 201);
  }

  if (req.method === 'PUT') {
    const body = await readJson(req);
    const id = idFrom(req, body);
    const updated = await updateCatalog(origin, (list) => {
      const i = list.findIndex((p) => p.id === id);
      if (i < 0) throw new HttpError(404, "Cet article n'existe plus.");
      const merged = { ...list[i], ...body, id, ref: list[i].ref };
      list[i] = V.product(merged, id);
      ensureRefs(list); // nouvelle référence seulement si la catégorie a changé
      return list[i];
    });
    await purge();
    return json({ ok: true, produit: updated });
  }

  if (req.method === 'DELETE') {
    const id = idFrom(req, null);
    const removed = await updateCatalog(origin, (list) => {
      const i = list.findIndex((p) => p.id === id);
      if (i < 0) throw new HttpError(404, "Cet article n'existe plus.");
      return list.splice(i, 1)[0];
    });
    // Nettoyage des photos envoyées depuis l'espace de gestion.
    for (const ph of removed.photos || []) {
      const m = /^\/api\/img\/([a-z0-9]+\.(webp|jpg|png))$/.exec(ph);
      if (m) { try { await db().delete('img/' + m[1]); await db().delete('img/' + m[1].replace(/\.(webp|jpg|png)$/, '-t.$1')); } catch { /* ignoré */ } }
    }
    await purge();
    return json({ ok: true });
  }

  throw new HttpError(405, 'Action non permise.');
});
