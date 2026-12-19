// Génère les variantes d'images à partir des fichiers du dépôt : node tools/make-variants.js
// - logos WebP aux tailles réellement affichées (x1/x2/x3), source : assets/logo.png (HD, utilisé aussi pour les icônes)
// - images produits : -m (600 px, écrans Retina des cartes) et -b (240 px, cercles des catégories)
const sharp = require('sharp'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '..', 'assets'), P = path.join(__dirname, '..', 'images', 'produits');
(async () => {
  for (const w of [96, 132, 150, 190, 300, 450, 570]) // 44 px (x3), 44/x3, hero 150 (x1,x2,x3), hero PC 190 (x3)
    await sharp(path.join(A, 'logo.png')).resize(w, w, { kernel: 'lanczos3' }).webp({ quality: 82, effort: 6 }).toFile(path.join(A, `logo-${w}.webp`));
  for (const f of fs.readdirSync(P)) {
    if (!f.endsWith('.webp') || /-(t|m|b)\.webp$/.test(f)) continue;
    const src = path.join(P, f), n = f.slice(0, -5), w = (await sharp(src).metadata()).width;
    if (w > 700) await sharp(src).resize({ width: 600 }).webp({ quality: 74, effort: 5 }).toFile(path.join(P, n + '-m.webp'));
    await sharp(src).resize({ width: 240, height: 240, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78, effort: 5 }).toFile(path.join(P, n + '-b.webp'));
  }
  console.log('variantes générées');
})();
