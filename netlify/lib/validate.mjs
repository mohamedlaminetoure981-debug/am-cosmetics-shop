// Vérification stricte de toutes les données reçues.
import { HttpError } from './db.mjs';

export const CATEGORIES = ['perruques', 'robes', 'beaute', 'accessoires'];
export const REF_PREFIX = { perruques: 'P', robes: 'R', beaute: 'B', accessoires: 'A' };
export const REF = /^[A-Z][0-9]{2,4}$/;
export const DEFAULT_WA = '224663153378';
export const TYPES = ['appeler', 'confirmer', 'complete'];
// Type d'une ligne de commande selon les options choisies (jamais bloquant) :
// rien choisi sur un article à options = appeler ; une partie = confirmer ; tout, ou article sans option = complete.
export function itemType(p, color, size) {
  const groups = [];
  if ((p.tailles || []).length || (p.longueurs || []).length) groups.push({ lab: (p.tailles || []).length ? 'taille' : 'longueur', v: size });
  if ((p.couleurs || []).length) groups.push({ lab: 'couleur', v: color });
  const missing = groups.filter((g) => !g.v).map((g) => g.lab);
  const type = !groups.length || !missing.length ? 'complete' : missing.length === groups.length ? 'appeler' : 'confirmer';
  return { type, missing };
}
export const worstType = (types) => (types.includes('appeler') ? 'appeler' : types.includes('confirmer') ? 'confirmer' : 'complete');
export const STATUSES = ['nouvelle', 'confirmee', 'livree', 'annulee'];

const bad = (m) => { throw new HttpError(400, m); };
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

export function str(v, label, { min = 0, max = 200 } = {}) {
  if (v != null && typeof v !== 'string' && typeof v !== 'number') bad(`${label} : valeur non valide.`);
  const s = clean(v, max + 1);
  if (s.length > max) bad(`${label} : texte trop long (${max} caractères maximum).`);
  if (s.length < min) bad(`${label} : champ obligatoire.`);
  return s;
}

export function int(v, label, { min = 0, max = 1e9 } = {}) {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v.replace(/\s/g, '')) : v;
  if (typeof n !== 'number' || !Number.isFinite(n) || Math.floor(n) !== n || n < min || n > max) bad(`${label} : nombre non valide.`);
  return n;
}

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export const makeId = (nom, taken) => {
  const base = slug(nom) || 'article';
  let id = base, i = 2;
  while (taken.has(id)) id = `${base}-${i++}`;
  return id;
};

const PHOTO = /^(images\/produits\/[a-z0-9-]+\.webp|\/api\/img\/[a-z0-9]{10,40}\.(webp|jpg|png))$/;
const HEX = /^#[0-9a-fA-F]{6}$/;

export function listOfStrings(v, label, maxItems, maxLen) {
  if (v == null) return [];
  if (!Array.isArray(v) || v.length > maxItems) bad(`${label} : liste non valide.`);
  const out = [];
  for (const x of v) { const s = str(x, label, { min: 1, max: maxLen }); if (!out.includes(s)) out.push(s); }
  return out;
}

// Produit complet (après fusion). `id` est fourni par l'appelant.
export function product(p, id) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) bad('Article non valide.');
  const nom = str(p.nom, "Le nom de l'article", { min: 1, max: 120 });
  if (!CATEGORIES.includes(p.categorie)) bad('Choisissez une catégorie.');
  const prix = p.prix === '' || p.prix == null ? 0 : int(p.prix, 'Le prix', { min: 0, max: 100_000_000 });
  const description = str(p.description, 'La description', { max: 1000 });
  if (p.couleurs != null && (!Array.isArray(p.couleurs) || p.couleurs.length > 24)) bad('Couleurs : liste non valide.');
  const couleurs = (p.couleurs || []).map((c) => {
    if (!c || typeof c !== 'object') bad('Couleur non valide.');
    const out = { nom: str(c.nom, 'Nom de la couleur', { min: 1, max: 40 }), hex: String(c.hex || '') };
    if (!HEX.test(out.hex)) bad('Couleur : code non valide.');
    if (c.photo != null) out.photo = int(c.photo, 'Photo de la couleur', { min: 0, max: 9 });
    return out;
  });
  const photos = Array.isArray(p.photos) ? p.photos : bad('Ajoutez au moins une photo.');
  if (photos.length < 1) bad('Ajoutez au moins une photo.');
  if (photos.length > 10) bad('10 photos maximum.');
  for (const ph of photos) if (typeof ph !== 'string' || !PHOTO.test(ph)) bad('Photo non valide.');
  const ref = typeof p.ref === 'string' && REF.test(p.ref) ? p.ref : undefined;
  return {
    id, ...(ref ? { ref } : {}), nom, categorie: p.categorie, prix, description, couleurs,
    tailles: listOfStrings(p.tailles, 'Tailles', 30, 30),
    longueurs: listOfStrings(p.longueurs, 'Longueurs', 30, 30),
    photos, nouveaute: p.nouveaute === true, arrivage: p.arrivage === true, epuise: p.epuise === true,
  };
}

export const PHONE = /^[0-9+()\-\s.]{6,30}$/;

export function order(body, catalog) {
  if (!body || typeof body !== 'object') bad('Commande non valide.');
  // Commande « en un geste » (bouton Commander) : nom et quartier se demandent ensuite sur WhatsApp.
  const rapide = body.rapide === true;
  const nom = str(body.nom, 'Votre nom', { min: rapide ? 0 : 1, max: 80 });
  const quartier = str(body.quartier, 'Votre quartier', { min: rapide ? 0 : 1, max: 80 });
  const tel = str(body.tel, 'Votre téléphone', { max: 30 });
  if (tel && !PHONE.test(tel)) bad('Téléphone non valide.');
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 40) bad('Panier vide ou non valide.');
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const items = [];
  let total = 0, ask = 0;
  for (const it of body.items) {
    if (!it || typeof it !== 'object') bad('Article non valide.');
    const p = byId.get(str(it.id, 'Article', { min: 1, max: 80 }));
    if (!p) continue; // article supprimé entre-temps : ignoré
    const qty = int(it.qty, 'Quantité', { min: 1, max: 99 });
    // Le prix est toujours relu depuis le catalogue (jamais fait confiance au navigateur).
    const color = str(it.color, 'Couleur', { max: 40 });
    const col = (p.couleurs || []).find((c) => c.nom === color);
    const photo = (p.photos || [])[col && col.photo != null ? col.photo : 0] || (p.photos || [])[0] || '';
    const size = str(it.size, 'Taille', { max: 30 });
    const t = itemType(p, color, size);
    items.push({ id: p.id, ref: p.ref || '', nom: p.nom, photo, color, size, qty, prix: p.prix, type: t.type, manque: t.missing });
    if (p.prix > 0) total += p.prix * qty; else ask++;
  }
  if (!items.length) bad('Ces articles ne sont plus disponibles.');
  const source = str(body.source, 'Source', { max: 200 });
  const type = worstType(items.map((i) => i.type)); // calculé ici, jamais fourni par le navigateur
  return { nom, tel, quartier, items, total, ask, type, source, sourceKey: sourceKey(source), ...(rapide ? { rapide: true } : {}) };
}

export function sourceKey(s) {
  const t = String(s || '').toLowerCase();
  if (!t) return 'direct';
  if (/facebook|fb|meta/.test(t)) return 'facebook';
  if (/tiktok|tik/.test(t)) return 'tiktok';
  if (/insta|ig/.test(t)) return 'instagram';
  if (/whatsapp|wa/.test(t)) return 'whatsapp';
  if (/google/.test(t)) return 'google';
  return 'autre';
}

export function status(v) {
  if (!STATUSES.includes(v)) bad('Statut non valide.');
  return v;
}

// ---- Informations de la boutique (page Contact) ----
const MAPS_HOSTS = /^(www\.)?(google\.[a-z.]+|maps\.google\.[a-z.]+|goo\.gl|maps\.app\.goo\.gl|g\.page|share\.google)$/i;
export function shop(b) {
  if (!b || typeof b !== 'object') bad('Informations non valides.');
  const adresse = str(b.adresse, "L'adresse", { max: 200 });
  let maps = typeof b.maps === 'string' ? b.maps.trim() : '';
  if (maps) {
    let u; try { u = new URL(maps); } catch { bad('Le lien Google Maps ne semble pas valide.'); }
    if (u.protocol !== 'https:' || !MAPS_HOSTS.test(u.hostname) || maps.length > 500) bad('Le lien doit venir de Google Maps (il commence par https://maps.app.goo.gl ou https://www.google.com/maps).');
    maps = u.toString();
  }
  const coord = (v, label, lim) => {
    if (v === '' || v == null) return null;
    const n = typeof v === 'string' ? Number(v.replace(',', '.').trim()) : v;
    if (typeof n !== 'number' || !Number.isFinite(n) || Math.abs(n) > lim) bad(`${label} : nombre non valide.`);
    return Math.round(n * 1e6) / 1e6;
  };
  let lat = coord(b.lat, 'Latitude', 90), lng = coord(b.lng, 'Longitude', 180);
  if ((lat == null) !== (lng == null)) bad('Indiquez la latitude ET la longitude, ou aucune des deux.');
  let horaires = [];
  if (b.horaires != null) {
    const lines = Array.isArray(b.horaires) ? b.horaires : String(b.horaires).split(/\r?\n/);
    if (lines.length > 40) bad('Horaires : trop de lignes.');
    horaires = lines.map((l) => str(l, 'Horaires', { max: 80 })).filter(Boolean);
    if (horaires.length > 10) bad('Horaires : 10 lignes au maximum.');
  }
  return { adresse, maps, lat, lng, horaires, whatsapp: whatsapp(b.whatsapp) };
}

// Numéro WhatsApp au format international (indicatif pays compris, sans +). Vide = numéro par défaut.
export function whatsapp(v) {
  if (v == null || String(v).trim() === '') return DEFAULT_WA;
  let s = String(v).trim().replace(/[\s.\-()]/g, '');
  if (s.startsWith('+')) s = s.slice(1); else if (s.startsWith('00')) s = s.slice(2);
  if (!/^[1-9][0-9]{7,14}$/.test(s)) bad('Numéro WhatsApp non valide : tapez-le avec l’indicatif du pays, par exemple 224 663 15 33 78.');
  if (s.startsWith('224') && s.length !== 12) bad('Numéro guinéen non valide : 224 suivi de 9 chiffres, par exemple 224 663 15 33 78.');
  return s;
}
