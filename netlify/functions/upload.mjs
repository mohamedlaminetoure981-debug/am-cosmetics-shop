// POST /api/upload (admin) : reçoit une image déjà compressée par le navigateur (WebP 900 px, ou JPEG en repli).
import crypto from 'node:crypto';
import { handle, json, HttpError, db } from '../lib/db.mjs';
import { requireAdmin } from '../lib/auth.mjs';

export const config = { path: '/api/upload' };
const MAX = 1_500_000;

function sniff(buf) {
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return ['webp', 'image/webp'];
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return ['jpg', 'image/jpeg'];
  if (buf.length > 8 && buf.toString('hex', 0, 8) === '89504e470d0a1a0a') return ['png', 'image/png'];
  return null;
}

export default handle(async (req) => {
  if (req.method !== 'POST') throw new HttpError(405, 'Action non permise.');
  requireAdmin(req);
  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length) throw new HttpError(400, 'Photo vide.');
  if (buf.length > MAX) throw new HttpError(413, 'Photo trop lourde.');
  const kind = sniff(buf);
  if (!kind) throw new HttpError(400, "Ce fichier n'est pas une photo valide.");
  const [ext, type] = kind;
  const u = new URL(req.url);
  const thumbOf = u.searchParams.get('thumbOf'); // identifiant de la grande photo, pour la miniature
  let id;
  if (thumbOf) {
    if (!/^[a-z0-9]{10,40}$/.test(thumbOf)) throw new HttpError(400, 'Photo non valide.');
    id = thumbOf + '-t';
  } else {
    id = crypto.randomBytes(9).toString('hex');
  }
  await db().set(`img/${id}.${ext}`, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), { metadata: { type } });
  return json({ ok: true, id: thumbOf ? thumbOf : id, url: `/api/img/${thumbOf ? thumbOf : id}.${ext}` }, 201);
});
