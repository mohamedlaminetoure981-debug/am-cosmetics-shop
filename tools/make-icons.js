// Génère les icônes de l'appli à partir de assets/logo.png (1254 px) : node tools/make-icons.js
// Fond NON transparent (rose très clair du site) : iOS remplirait la transparence en noir.
const sharp = require('sharp'), path = require('path');
const SRC = path.join(__dirname, '..', 'assets', 'logo.png'), OUT = path.join(__dirname, '..', 'icons');
const BG = '#FBE9F0';
const CX = 627, CY = 627, R = 599; // cercle or/rose du logo dans l'image source

async function disc() { // le logo découpé en cercle, bords lissés
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1254" height="1254"><circle cx="${CX}" cy="${CY}" r="${R}" fill="#fff"/></svg>`);
  return sharp(SRC).extract({ left: 0, top: 0, width: 1254, height: 1254 }).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
}
const badge = size => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="#C2185B" stroke="#fff" stroke-width="6"/><g fill="#fff"><rect x="27" y="52" width="10" height="22" rx="3"/><rect x="45" y="38" width="10" height="36" rx="3"/><rect x="63" y="26" width="10" height="48" rx="3"/></g></svg>`);

async function icon(file, size, fill, withBadge) {
  const d = Math.round(size * fill), off = Math.round((size - d) / 2);
  const logo = await sharp(await disc()).resize(d, d, { kernel: 'lanczos3' }).toBuffer();
  const layers = [{ input: logo, left: off, top: off }];
  if (withBadge) { const b = Math.round(size * 0.26); layers.push({ input: badge(b), left: size - b - Math.round(size * (1 - fill) / 2) + Math.round(size * 0.02), top: size - b - Math.round(size * (1 - fill) / 2) + Math.round(size * 0.02) }); }
  await sharp({ create: { width: size, height: size, channels: 3, background: BG } }).composite(layers).flatten({ background: BG }).removeAlpha().png({ compressionLevel: 9 }).toFile(path.join(OUT, file));
}
async function favicon(file, size) { // favicons : cercle sur fond transparent, plus lisible dans un onglet
  await sharp(await disc()).resize(size, size, { kernel: 'lanczos3' }).png().toFile(path.join(OUT, file));
}
(async () => {
  await icon('apple-touch-icon.png', 180, 0.94);
  await icon('icon-192.png', 192, 0.94);
  await icon('icon-512.png', 512, 0.94);
  await icon('icon-maskable-512.png', 512, 0.78);       // marge de sécurité ~ 20 % pour le découpage Android
  await icon('gestion-apple-touch-icon.png', 180, 0.94, true);
  await icon('gestion-192.png', 192, 0.94, true);
  await icon('gestion-512.png', 512, 0.94, true);
  await icon('gestion-maskable-512.png', 512, 0.74, true);
  await favicon('favicon-32.png', 32); await favicon('favicon-16.png', 16);
  console.log('icônes générées');
})();
