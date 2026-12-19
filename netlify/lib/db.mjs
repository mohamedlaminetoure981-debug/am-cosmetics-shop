// Accès au stockage Netlify Blobs (un seul magasin "amcs").
// En test, on peut injecter un faux magasin via globalThis.__AM_STORE__.
import { getStore } from '@netlify/blobs';

export const db = () => globalThis.__AM_STORE__ || getStore({ name: 'amcs', consistency: 'strong' });

export const todayKey = (d = new Date()) => d.toISOString().slice(0, 10);

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

export const fail = (status, message, extra = {}) => json({ ok: false, message, ...extra }, status);

export async function readJson(req, maxBytes = 200_000) {
  const txt = await req.text();
  if (txt.length > maxBytes) throw new HttpError(413, 'Données trop volumineuses.');
  try { return JSON.parse(txt || '{}'); } catch { throw new HttpError(400, 'Données illisibles.'); }
}

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Enveloppe commune : attrape les erreurs et répond proprement.
export const handle = (fn) => async (req, context) => {
  try { return await fn(req, context); }
  catch (e) {
    if (e instanceof HttpError) return fail(e.status, e.message);
    console.error('Erreur API', e && e.stack || e);
    return fail(500, 'Un petit souci de notre côté. Réessayez dans un instant.');
  }
};

// Lecture-modification-écriture avec contrôle de version (évite de perdre une écriture simultanée).
export async function mutateJson(key, fallback, mutate, tries = 6) {
  const s = db();
  for (let i = 0; i < tries; i++) {
    const cur = await s.getWithMetadata(key, { type: 'json' });
    const base = cur ? cur.data : fallback();
    const next = await mutate(base);
    const res = cur
      ? await s.setJSON(key, next, { onlyIfMatch: cur.etag })
      : await s.setJSON(key, next, { onlyIfNew: true });
    if (!res || res.modified !== false) return next;
    await new Promise((r) => setTimeout(r, 40 + Math.random() * 120));
  }
  throw new HttpError(503, 'Beaucoup de monde en même temps, réessayez.');
}
