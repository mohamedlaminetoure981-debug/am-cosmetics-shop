# AM Cosmetics&Shop

Boutique en ligne (PWA) hébergée sur Netlify : site public + espace de gestion `/gestion`.
Chaque push sur `main` est déployé automatiquement par Netlify.

## Build

Commande de build (voir `netlify.toml`) :

```bash
node tools/build.mjs && node tools/sw-version.mjs
```

- `tools/build.mjs` copie le site dans `dist/` et intègre un instantané des produits à la page d'accueil.
- `tools/sw-version.mjs` donne sa version au service worker publié (`dist/sw.js`).

## Mises à jour de l'appli installée : version du service worker

**Règle : ne jamais modifier `CACHE_VERSION` à la main dans `sw.js`.**

Au build, `tools/sw-version.mjs` remplace `CACHE_VERSION` dans `dist/sw.js` par :

- sur Netlify : `'amcs-'` + les 7 premiers caractères du commit déployé (variable `COMMIT_REF`), par exemple `amcs-3f9c2ab` ;
- en local (sans `COMMIT_REF`) : `'amcs-dev-'` + horodatage.

Chaque push sur `main` produit donc une nouvelle version du service worker. Les téléphones qui ont installé
l'appli voient alors la bannière « ✨ Nouvelle version disponible » ; le bouton « Mettre à jour » installe la
nouvelle version et recharge l'appli une seule fois, sans effacer le panier, les réglages ni la connexion à `/gestion`
(logique dans `js/update.js` et `sw.js`).
