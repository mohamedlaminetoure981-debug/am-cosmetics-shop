// Vérification stricte de toutes les données reçues.
import { HttpError } from './db.mjs';

export const CATEGORIES = ['perruques', 'robes', 'beaute', 'accessoires'];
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
  return {
    id, nom, categorie: p.categorie, prix, description, couleurs,
    tailles: listOfStrings(p.tailles, 'Tailles', 30, 30),
    longueurs: listOfStrings(p.longueurs, 'Longueurs', 30, 30),
    photos, nouveaute: p.nouveaute === true, arrivage: p.arrivage === true, epuise: p.epuise === true,
  };
}

export const PHONE = /^[0-9+()\-\s.]{6,30}$/;

export function order(body, catalog) {
  if (!body || typeof body !== 'object') bad('Commande non valide.');
  const nom = str(body.nom, 'Votre nom', { min: 1, max: 80 });
  const quartier = str(body.quartier, 'Votre quartier', { min: 1, max: 80 });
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
    items.push({ id: p.id, nom: p.nom, color: str(it.color, 'Couleur', { max: 40 }), size: str(it.size, 'Taille', { max: 30 }), qty, prix: p.prix });
    if (p.prix > 0) total += p.prix * qty; else ask++;
  }
  if (!items.length) bad('Ces articles ne sont plus disponibles.');
  const source = str(body.source, 'Source', { max: 200 });
  return { nom, tel, quartier, items, total, ask, source, sourceKey: sourceKey(source) };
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
