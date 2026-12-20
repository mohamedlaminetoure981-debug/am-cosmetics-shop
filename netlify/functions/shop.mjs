// GET /api/shop (public, lecture seule) · PUT /api/shop (admin) : adresse, carte, horaires et numéro WhatsApp des commandes.
import { handle, json, readJson, HttpError, db } from '../lib/db.mjs';
import { requireAdmin } from '../lib/auth.mjs';
import * as V from '../lib/validate.mjs';

export const config = { path: '/api/shop' };
const KEY = 'shop.json';
const EMPTY = { adresse: '', maps: '', lat: null, lng: null, horaires: [], whatsapp: V.DEFAULT_WA };

export default handle(async (req) => {
  if (req.method === 'GET') {
    const s = (await db().get(KEY, { type: 'json' })) || EMPTY;
    const out = { ...EMPTY, ...s }; delete out.updated; if (!out.whatsapp) out.whatsapp = V.DEFAULT_WA;
    return json({ shop: out }, 200, { 'cache-control': 'public, max-age=0, must-revalidate', 'netlify-cdn-cache-control': 'public, s-maxage=30', 'cache-tag': 'shop' });
  }
  if (req.method === 'PUT') {
    requireAdmin(req);
    const s = V.shop(await readJson(req, 5000));
    await db().setJSON(KEY, { ...s, updated: new Date().toISOString() });
    try { const { purgeCache } = await import('@netlify/functions'); await purgeCache({ tags: ['shop'] }); } catch (e) { console.warn('purge shop:', e && e.message); /* le cache expire en 30 s */ }
    return json({ ok: true, shop: s });
  }
  throw new HttpError(405, 'Action non permise.');
});
