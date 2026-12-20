/* AM Cosmetics&Shop — mises à jour automatiques de l'appli (site public et /gestion).
   Chaque nouvelle version du service worker s'installe toute seule (skipWaiting + clients.claim dans sw.js).
   Quand elle prend la main, l'appli se recharge UNE seule fois, discrètement :
   tout de suite si personne n'est en train de taper, sinon dès que la saisie est finie ou que l'appli passe en arrière-plan.
   Rien n'est effacé : panier, réglages (localStorage) et connexion à /gestion (cookie) sont conservés. */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;

  var CHECK_EVERY = 30 * 60 * 1000;   // recherche de mise à jour toutes les 30 minutes (et à chaque retour dans l'appli)
  var DONE_KEY = 'amcs_upd_done';      // sessionStorage : afficher « ✓ Appli à jour » après le rechargement
  var GUARD_KEY = 'amcs_upd_at';       // sessionStorage : jamais deux rechargements automatiques en moins de 20 s (aucune boucle)
  var sw = navigator.serviceWorker, reg = null;
  var hadController = !!sw.controller, pending = false, reloading = false, idleTimer = null;

  // Quelqu'un tape, ou une fenêtre est ouverte (fiche /gestion, visionneuse photo, aide à l'installation) : on attend.
  function busy() {
    var a = document.activeElement;
    if (a && a.matches && a.matches('input,textarea,select,[contenteditable]')) return true;
    return !!document.querySelector('.sheet:not([hidden]),.dialog:not([hidden]),.viewer,.ib-ov:not([hidden])');
  }
  function reloadOnce() {
    if (reloading) return;
    var now = Date.now(), last = 0;
    try { last = +sessionStorage.getItem(GUARD_KEY) || 0; } catch (e) { /* navigation privée */ }
    if (now - last < 20000) return;                 // garde-fou anti-boucle
    reloading = true;
    try { sessionStorage.setItem(GUARD_KEY, String(now)); sessionStorage.setItem(DONE_KEY, '1'); } catch (e) { /* rien */ }
    window.location.reload();
  }
  function tryReload() {
    if (!pending || reloading) return;
    if (document.visibilityState === 'hidden' || !busy()) { clearInterval(idleTimer); reloadOnce(); }
  }
  function schedule() {
    if (pending) return;
    pending = true;
    tryReload();
    if (!reloading) idleTimer = setInterval(tryReload, 1500);
  }

  // La nouvelle version a pris la main. (Rien à faire lors de la toute première installation.)
  sw.addEventListener('controllerchange', function () {
    if (!hadController) { hadController = true; return; }
    schedule();
  });
  document.addEventListener('visibilitychange', function () { if (pending) tryReload(); });
  window.addEventListener('hashchange', function () { if (pending) tryReload(); });

  // Après le rechargement : petit « ✓ Appli à jour » discret pendant 2,5 s.
  function showDone() {
    var flag = null; try { flag = sessionStorage.getItem(DONE_KEY); sessionStorage.removeItem(DONE_KEY); } catch (e) { /* rien */ }
    if (!flag) return;
    var st = document.createElement('style');
    st.textContent = '.upd-ok{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top));z-index:96;transform:translate(-50%,-160%);'
      + 'padding:10px 18px;border-radius:999px;background:rgba(255,255,255,.92);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);'
      + 'border:1px solid rgba(60,196,122,.55);box-shadow:0 12px 30px -14px rgba(194,24,75,.5);font:600 14px Montserrat,system-ui,sans-serif;color:#0f6e3a;'
      + 'pointer-events:none;transition:transform .4s cubic-bezier(.2,.8,.2,1)}.upd-ok.on{transform:translate(-50%,0)}'
      + '@media (prefers-reduced-motion:reduce){.upd-ok{transition:none}}';
    document.head.appendChild(st);
    var ok = document.createElement('div'); ok.className = 'upd-ok'; ok.setAttribute('role', 'status'); ok.textContent = '✓ Appli à jour';
    document.body.appendChild(ok);
    requestAnimationFrame(function () { requestAnimationFrame(function () { ok.classList.add('on'); }); });
    setTimeout(function () { ok.classList.remove('on'); setTimeout(function () { ok.remove(); st.remove(); }, 500); }, 2500);
  }

  function nudge(r) {
    // Une ancienne version restée « en attente » (anciens téléphones) : on lui dit de prendre la main.
    if (r.waiting && sw.controller) r.waiting.postMessage({ type: 'SKIP_WAITING' });
  }
  function check() { if (reg) reg.update().then(function () { nudge(reg); }).catch(function () {}); }

  function start() {
    sw.register('/sw.js', { updateViaCache: 'none' }).then(function (r) {
      reg = r;
      nudge(r);
      r.addEventListener('updatefound', function () {
        var w = r.installing; if (!w) return;
        w.addEventListener('statechange', function () { if (w.state === 'installed') nudge(r); });
      });
      showDone();
      check();
      setInterval(check, CHECK_EVERY);
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
    }).catch(function () {});
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
