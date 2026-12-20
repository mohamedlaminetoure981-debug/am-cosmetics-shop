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

Chaque push sur `main` produit donc une nouvelle version du service worker. Elle s'installe automatiquement
(`skipWaiting` + `clients.claim`), puis l'appli se recharge une seule fois, discrètement (au prochain changement de page
ou quand l'appli repasse au premier plan si la cliente est en train de taper), sans effacer le panier, les réglages ni
la connexion à `/gestion` (logique dans `js/update.js` et `sw.js`).

## Prix et produits toujours à jour

- La source de vérité est `/api/products`. L'instantané intégré à la page au build sert seulement au tout premier affichage.
- L'appli recharge les produits au démarrage, à chaque retour au premier plan, au retour du réseau et toutes les 45 s.
- CDN : `s-maxage=30` sur `/api/products`, cache vidé à chaque enregistrement dans `/gestion`.
- Service worker : réseau d'abord pour `/api/products` et `/api/shop` ; la copie gardée ne sert que hors connexion.
