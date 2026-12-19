import crypto from 'node:crypto';
import { handle, json, readJson, HttpError, db } from '../lib/db.mjs';
import { requireAdmin, hit } from '../lib/auth.mjs';
import { getCatalog } from '../lib/catalog.mjs';
import * as V from '../lib/validate.mjs';

export const config = { path: '/api/orders' };
const PREFIX = 'orders/';
const LIMIT = 1500;

const newId = () => 'o' + (9e12 - Date.now()).toString(36).padStart(9, '0') + crypto.randomBytes(3).toString('hex'); // les plus récentes d'abord

async function listOrders() {
  const s = db();
  const keys = [];
  for await (const page of s.list({ prefix: PREFIX, paginate: true })) { for (const b of page.blobs) keys.push(b.key); }
  keys.sort();
  const out = [];
  const take = keys.slice(0, LIMIT);
  for (let i = 0; i < take.length; i += 25) {
    const batch = await Promise.all(take.slice(i, i + 25).map((k) => s.get(k, { type: 'json' }).catch(() => null)));
    for (const o of batch) if (o) out.push(o);
  }
  return out;
}

export default handle(async (req, context) => {
  const origin = new URL(req.url).origin;

  if (req.method === 'POST') { // public : enregistre une commande
    if (!(await hit(req, context, 'order', 20, 3600e3))) throw new HttpError(429, 'Trop de commandes en peu de temps.');
    const body = await readJson(req, 20_000);
    const o = V.order(body, await getCatalog(origin));
    const rec = { id: newId(), createdAt: new Date().toISOString(), status: 'nouvelle', ...o };
    await db().setJSON(PREFIX + rec.id, rec);
    return json({ ok: true, id: rec.id }, 201);
  }

  requireAdmin(req);

  if (req.method === 'GET') return json({ orders: await listOrders() });

  if (req.method === 'PUT') {
    const body = await readJson(req, 2000);
    const id = V.str(body.id, 'Commande', { min: 1, max: 40 });
    if (!/^o[a-z0-9]+$/.test(id)) throw new HttpError(400, 'Commande non valide.');
    const st = V.status(body.status);
    const cur = await db().get(PREFIX + id, { type: 'json' });
    if (!cur) throw new HttpError(404, "Cette commande n'existe plus.");
    cur.status = st; cur.updatedAt = new Date().toISOString();
    await db().setJSON(PREFIX + id, cur);
    return json({ ok: true, order: cur });
  }

  if (req.method === 'DELETE') {
    const id = new URL(req.url).searchParams.get('id') || '';
    if (!/^o[a-z0-9]+$/.test(id)) throw new HttpError(400, 'Commande non valide.');
    await db().delete(PREFIX + id);
    return json({ ok: true });
  }

  throw new HttpError(405, 'Action non permise.');
});
