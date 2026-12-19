// /api/login (POST) · /api/logout (POST) · /api/me (GET)
import { handle, json, fail, readJson, HttpError } from '../lib/db.mjs';
import * as A from '../lib/auth.mjs';

export const config = { path: ['/api/login', '/api/logout', '/api/me'] };

export default handle(async (req, context) => {
  const path = new URL(req.url).pathname;

  if (path === '/api/me') return json({ admin: A.isAdmin(req), configured: A.configured() });

  if (req.method !== 'POST') throw new HttpError(405, 'Action non permise.');
  if (!A.sameOrigin(req)) throw new HttpError(403, 'Requête refusée.');

  if (path === '/api/logout') return json({ ok: true }, 200, { 'set-cookie': A.clearCookie() });

  if (!A.configured()) throw new HttpError(503, "L'espace de gestion n'est pas encore activé.");
  const st = await A.loginStatus(req, context);
  if (st.locked) return fail(429, `Trop d'essais. Patientez ${st.retryMin} minute${st.retryMin > 1 ? 's' : ''} puis réessayez.`, { retryMin: st.retryMin });

  const body = await readJson(req, 2000);
  const pwd = typeof body.password === 'string' ? body.password.trim().slice(0, 200) : '';
  if (pwd && A.passwordOk(pwd)) {
    await A.clearFailures(req, context);
    return json({ ok: true }, 200, { 'set-cookie': A.sessionCookie(A.makeToken()) });
  }
  await A.recordFailure(req, context);
  const left = Math.max(0, st.left - 1);
  return fail(401, left > 0 ? `Mot de passe incorrect. Il vous reste ${left} essai${left > 1 ? 's' : ''}.` : "Mot de passe incorrect. Trop d'essais : patientez 15 minutes.", { left });
});
