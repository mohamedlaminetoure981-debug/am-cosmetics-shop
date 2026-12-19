// GET /api/img/<id>.<ext> : sert les photos envoyées depuis l'espace de gestion (public, cache long).
import { db, fail } from '../lib/db.mjs';

export const config = { path: '/api/img/*' };
const TYPES = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };

export default async (req) => {
  const m = /^\/api\/img\/([a-z0-9]{10,40}(?:-t)?)\.(webp|jpg|png)$/.exec(new URL(req.url).pathname);
  if (!m) return fail(404, 'Photo introuvable.');
  const [, id, ext] = m;
  let data = await db().get(`img/${id}.${ext}`, { type: 'arrayBuffer' });
  if (!data && id.endsWith('-t')) data = await db().get(`img/${id.slice(0, -2)}.${ext}`, { type: 'arrayBuffer' }); // pas de miniature : grande photo
  if (!data) return fail(404, 'Photo introuvable.');
  return new Response(data, { headers: { 'content-type': TYPES[ext], 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
};
