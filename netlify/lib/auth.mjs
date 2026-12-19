// Authentification admin : mot de passe + cookie de session signé (httpOnly, 30 jours).
import crypto from 'node:crypto';
import { db, HttpError } from './db.mjs';

const COOKIE = 'am_session';
export const SESSION_DAYS = 30;
const MAX_TRIES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const GLOBAL_MAX = 40;

const env = (k) => (globalThis.process && process.env[k]) || '';
export const configured = () => !!(env('ADMIN_PASSWORD') && env('SESSION_SECRET'));

const b64u = (b) => Buffer.from(b).toString('base64url');
const sha = (s) => crypto.createHash('sha256').update(s).digest();
// La clé dépend aussi du mot de passe : changer le mot de passe déconnecte tout le monde.
const signKey = () => sha(env('SESSION_SECRET') + ':' + env('ADMIN_PASSWORD'));
const sign = (data) => crypto.createHmac('sha256', signKey()).update(data).digest('base64url');

export function makeToken(now = Date.now()) {
  const payload = b64u(JSON.stringify({ iat: now, exp: now + SESSION_DAYS * 86400e3, n: crypto.randomBytes(8).toString('hex') }));
  return payload + '.' + sign(payload);
}

export function readCookie(req, name = COOKIE) {
  const h = req.headers.get('cookie') || '';
  for (const part of h.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}

export function isAdmin(req) {
  if (!configured()) return false;
  const tok = readCookie(req);
  const [payload, sig] = tok.split('.');
  if (!payload || !sig) return false;
  const good = sign(payload);
  const a = Buffer.from(sig), b = Buffer.from(good);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now(); } catch { return false; }
}

// Protège les écritures contre les requêtes venant d'un autre site.
export function sameOrigin(req) {
  const o = req.headers.get('origin');
  if (!o) return true;
  try { return new URL(o).host === new URL(req.url).host; } catch { return false; }
}

export function requireAdmin(req) {
  if (!isAdmin(req)) throw new HttpError(401, 'Veuillez vous reconnecter.');
  if (req.method !== 'GET' && req.method !== 'HEAD' && !sameOrigin(req)) throw new HttpError(403, 'Requête refusée.');
}

export const sessionCookie = (token) =>
  `${COOKIE}=${token}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; Secure; SameSite=Strict`;
export const clearCookie = () => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

export function passwordOk(input) {
  const a = sha(String(input || '')), b = sha(env('ADMIN_PASSWORD'));
  return crypto.timingSafeEqual(a, b);
}

// ---- Limite de tentatives : 5 essais ratés par tranche de 15 minutes et par appareil/réseau ----
const ipOf = (req, context) => (context && context.ip) || (req.headers.get('x-nf-client-connection-ip')) || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'inconnu';
export const ipKey = (req, context) => 'rl/login-' + crypto.createHash('sha256').update(ipOf(req, context)).digest('hex').slice(0, 24);

async function readBucket(key) {
  const rec = await db().get(key, { type: 'json' });
  const now = Date.now();
  if (!rec || now - rec.start > WINDOW_MS) return { start: now, count: 0 };
  return rec;
}

export async function loginStatus(req, context) {
  const ip = await readBucket(ipKey(req, context));
  const glob = await readBucket('rl/login-global');
  const now = Date.now();
  if (ip.count >= MAX_TRIES) return { locked: true, retryMin: Math.max(1, Math.ceil((ip.start + WINDOW_MS - now) / 60000)) };
  if (glob.count >= GLOBAL_MAX) return { locked: true, retryMin: Math.max(1, Math.ceil((glob.start + WINDOW_MS - now) / 60000)) };
  return { locked: false, left: MAX_TRIES - ip.count };
}

export async function recordFailure(req, context) {
  for (const key of [ipKey(req, context), 'rl/login-global']) {
    const rec = await readBucket(key);
    rec.count++;
    await db().setJSON(key, rec);
  }
}
export async function clearFailures(req, context) { await db().delete(ipKey(req, context)); }

// Limite simple pour les routes publiques (commandes) : max `max` appels par `windowMs` et par IP.
export async function hit(req, context, name, max, windowMs) {
  const key = `rl/${name}-` + crypto.createHash('sha256').update(ipOf(req, context)).digest('hex').slice(0, 24);
  const rec = await db().get(key, { type: 'json' });
  const now = Date.now();
  const cur = !rec || now - rec.start > windowMs ? { start: now, count: 0 } : rec;
  if (cur.count >= max) return false;
  cur.count++;
  await db().setJSON(key, cur);
  return true;
}
