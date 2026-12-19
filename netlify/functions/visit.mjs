// POST /api/visit (public, léger) : visites par jour et vues par produit.  GET (admin) : les 90 derniers jours.
import { handle, json, readJson, HttpError, db, mutateJson, todayKey } from '../lib/db.mjs';
import { requireAdmin, hit } from '../lib/auth.mjs';

export const config = { path: '/api/visit' };

export default handle(async (req, context) => {
  if (req.method === 'GET') {
    requireAdmin(req);
    const out = {};
    const now = Date.now();
    const days = [];
    for (let i = 0; i < 90; i++) days.push(todayKey(new Date(now - i * 86400e3)));
    await Promise.all(days.map(async (d) => { const v = await db().get('visits/' + d, { type: 'json' }); if (v) out[d] = v; }));
    return json({ days: out });
  }
  if (req.method !== 'POST') throw new HttpError(405, 'Action non permise.');
  if (/bot|crawl|spider|preview|facebookexternalhit/i.test(req.headers.get('user-agent') || '')) return json({ ok: true });
  if (!(await hit(req, context, 'visit', 120, 3600e3))) return json({ ok: true });
  const body = await readJson(req, 500);
  const pid = typeof body.p === 'string' && /^[a-z0-9-]{1,80}$/.test(body.p) ? body.p : '';
  const site = body.s === true;
  if (!pid && !site) return json({ ok: true });
  await mutateJson('visits/' + todayKey(), () => ({ v: 0, p: {} }), (d) => {
    if (site) d.v = (d.v || 0) + 1;
    if (pid) { d.p = d.p || {}; if (d.p[pid] || Object.keys(d.p).length < 300) d.p[pid] = (d.p[pid] || 0) + 1; }
    return d;
  });
  return json({ ok: true });
});
