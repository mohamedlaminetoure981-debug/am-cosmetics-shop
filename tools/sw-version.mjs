// Version automatique du service worker (lancé par la commande de build Netlify, après tools/build.mjs).
// Remplace CACHE_VERSION dans le sw.js PUBLIÉ (dist/sw.js) :
//   - sur Netlify : 'amcs-' + les 7 premiers caractères du commit déployé (variable COMMIT_REF) ;
//   - en local (pas de COMMIT_REF) : 'amcs-dev-' + horodatage.
// Chaque push sur main donne donc une nouvelle version, installée automatiquement sur les téléphones (rechargement discret, voir js/update.js).
// Ne modifiez jamais CACHE_VERSION à la main dans sw.js.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.resolve(root, process.argv[2] || 'dist/sw.js');
const ref = String(process.env.COMMIT_REF || '').trim().toLowerCase();
const version = /^[0-9a-f]{7,40}$/.test(ref) ? 'amcs-' + ref.slice(0, 7) : 'amcs-dev-' + Date.now();

const RE = /const CACHE_VERSION = '[^']*';/;
const src = fs.readFileSync(file, 'utf8');
if (!RE.test(src)) { console.error(`CACHE_VERSION introuvable dans ${file}`); process.exit(1); }
fs.writeFileSync(file, src.replace(RE, `const CACHE_VERSION = '${version}';`));
console.log(`Service worker : CACHE_VERSION = '${version}' (${path.relative(root, file)})`);
