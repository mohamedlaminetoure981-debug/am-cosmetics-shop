/* AM Cosmetics&Shop — mises à jour de l'appli (site public et /gestion).
   Enregistre le service worker et affiche « Nouvelle version disponible » quand une nouvelle version attend.
   Un toucher sur « Mettre à jour » active la nouvelle version puis recharge l'appli UNE seule fois.
   Rien n'est effacé : panier, réglages (localStorage) et connexion à /gestion (cookie) sont conservés. */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;

  var CHECK_EVERY = 30 * 60 * 1000;   // recherche de mise à jour toutes les 30 minutes
  var FALLBACK_MS = 8000;              // secours si la nouvelle version ne prend pas la main
  var DONE_KEY = 'amcs_upd_done';      // marqueur (sessionStorage) pour afficher « ✓ Appli à jour » après le rechargement
  var reg = null, bar = null, dismissed = null, accepted = false, reloading = false, fallback = null;

  var css = '.upd-bar{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translate(-50%,-140%);z-index:95;'
    + 'width:min(560px,calc(100% - 20px));display:flex;align-items:center;gap:10px;padding:8px 8px 8px 16px;border-radius:22px;'
    + 'background:rgba(255,255,255,.88);-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5);'
    + 'border:1px solid rgba(201,150,43,.55);box-shadow:0 14px 34px -12px rgba(194,24,75,.55),0 0 22px rgba(201,150,43,.25);'
    + 'font-family:Montserrat,system-ui,sans-serif;color:#1B0F17;transition:transform .45s cubic-bezier(.2,.8,.2,1)}'
    + '.upd-bar.on{transform:translate(-50%,0)}'
    + '.upd-bar p{flex:1;min-width:0;margin:0;font-size:14px;font-weight:600;line-height:1.3}'
    + '.upd-go{flex:none;min-height:44px;padding:0 18px;border:0;border-radius:999px;font:inherit;font-size:14px;font-weight:700;color:#fff;cursor:pointer;'
    + 'background:linear-gradient(135deg,#EE6FA0,#C2185B);box-shadow:0 0 0 1px rgba(245,215,142,.8),0 6px 18px -4px rgba(238,111,160,.8)}'
    + '.upd-go[disabled]{opacity:.8;cursor:default}'
    + '.upd-spin{display:inline-block;width:15px;height:15px;margin-right:8px;vertical-align:-2px;border:2.5px solid rgba(255,255,255,.45);border-top-color:#fff;border-radius:50%;animation:updspin .8s linear infinite}'
    + '@keyframes updspin{to{transform:rotate(360deg)}}'
    + '.upd-bar.ok{justify-content:center;padding:12px 18px;width:auto;min-width:200px;border-color:rgba(60,196,122,.6)}'
    + '.upd-bar.ok p{flex:none;color:#0f6e3a;text-align:center}'
    + '.upd-x{flex:none;width:36px;height:36px;border:0;border-radius:50%;background:rgba(248,200,220,.55);color:#C2185B;font-size:20px;line-height:1;cursor:pointer;display:grid;place-items:center}'
    // Tant que la bannière est visible, tout descend de sa hauteur : la barre du haut et le bouton retour restent accessibles.
    + 'html{--upd-h:0px}'
    + '.topbar,.top,main#view,.sheet{transition:height .45s cubic-bezier(.2,.8,.2,1),top .45s cubic-bezier(.2,.8,.2,1),padding-top .45s cubic-bezier(.2,.8,.2,1)}'
    + '.upd-on .topbar{height:calc(var(--top-h,62px) + env(safe-area-inset-top) + var(--upd-h));padding-top:calc(env(safe-area-inset-top) + var(--upd-h))}'   // site public : la barre du haut s’agrandit sous la bannière
    + '.upd-on main#view{padding-top:calc(var(--top-h,62px) + env(safe-area-inset-top) + 14px + var(--upd-h))}'
    + '.upd-on .top{padding-top:calc(10px + env(safe-area-inset-top) + var(--upd-h))}.upd-on .sheet{top:var(--upd-h)}'   // /gestion
    + '@media (prefers-reduced-motion:reduce){.upd-bar,.topbar,.top,main#view,.sheet{transition:none}.upd-spin{animation-duration:2s}}';

  var styled = false;
  function addStyle() { if (styled) return; styled = true; var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

  function showBar() {
    if (!reg || !reg.waiting || dismissed === reg.waiting || accepted) return;
    if (!bar) {
      addStyle();
      bar = document.createElement('div');
      bar.className = 'upd-bar'; bar.setAttribute('role', 'status'); bar.setAttribute('aria-live', 'polite');
      bar.innerHTML = '<p>✨ Nouvelle version disponible</p><button type="button" class="upd-go">Mettre à jour</button>'
        + '<button type="button" class="upd-x" aria-label="Fermer">×</button>';
      document.body.appendChild(bar);
      bar.querySelector('.upd-go').addEventListener('click', applyUpdate);
      // La croix reste toujours active, même pendant « Mise à jour… » (la mise à jour, si elle est lancée, se termine quand même).
      bar.querySelector('.upd-x').addEventListener('click', function () { dismissed = reg && reg.waiting; hideBar(); });
    }
    bar.querySelector('.upd-go').disabled = false;
    bar.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { bar.classList.add('on'); setOffset(true); }); });
  }
  function setOffset(on, el) {
    var root = document.documentElement; el = el || bar;
    if (on && el) { root.style.setProperty('--upd-h', (el.offsetHeight + 16) + 'px'); root.classList.add('upd-on'); }
    else { root.classList.remove('upd-on'); root.style.removeProperty('--upd-h'); }
  }
  window.addEventListener('resize', function () { if (bar && bar.classList.contains('on')) setOffset(true); });
  function hideBar() { setOffset(false); if (bar) { bar.classList.remove('on'); setTimeout(function () { if (bar && !bar.classList.contains('on')) bar.hidden = true; }, 450); } }

  // Un seul rechargement possible par page : aucune boucle.
  function reloadOnce() {
    if (reloading) return;
    reloading = true; clearTimeout(fallback);
    try { sessionStorage.setItem(DONE_KEY, '1'); } catch (e) { /* navigation privée */ }
    window.location.reload();
  }
  function applyUpdate() {
    if (accepted) return;                                    // garde-fou contre les doubles touchers
    var go = bar.querySelector('.upd-go');
    go.disabled = true; go.innerHTML = '<span class="upd-spin" aria-hidden="true"></span>Mise à jour…';
    bar.querySelector('p').textContent = '✨ Installation de la nouvelle version';
    accepted = true;
    if (!reg || !reg.waiting) { hideBar(); setTimeout(reloadOnce, 450); return; }
    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
    // Secours : si la nouvelle version ne prend pas la main en 8 s, on masque et on recharge une fois.
    fallback = setTimeout(function () { hideBar(); setTimeout(reloadOnce, 450); }, FALLBACK_MS);
  }

  // La nouvelle version a pris la main : la bannière sort, puis rechargement unique.
  // (Rien ne se passe lors de la toute première installation : seulement après « Mettre à jour ».)
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!accepted || reloading) return;
    clearTimeout(fallback);
    hideBar(); setTimeout(reloadOnce, 450);
  });

  // Après le rechargement : « ✓ Appli à jour » pendant 3 s (seulement s'il n'y a plus de version en attente).
  function showDone() {
    var flag = null; try { flag = sessionStorage.getItem(DONE_KEY); sessionStorage.removeItem(DONE_KEY); } catch (e) { /* rien */ }
    if (!flag || (reg && reg.waiting)) return;
    addStyle();
    var ok = document.createElement('div'); ok.className = 'upd-bar ok'; ok.setAttribute('role', 'status'); ok.innerHTML = '<p>✓ Appli à jour</p>';
    document.body.appendChild(ok);
    requestAnimationFrame(function () { requestAnimationFrame(function () { ok.classList.add('on'); setOffset(true, ok); }); });
    setTimeout(function () { if (!(bar && bar.classList.contains('on'))) setOffset(false); ok.classList.remove('on'); setTimeout(function () { ok.remove(); }, 500); }, 3000);
  }

  function watch(r) {
    reg = r;
    if (r.waiting && navigator.serviceWorker.controller) showBar();
    r.addEventListener('updatefound', function () {
      var w = r.installing; if (!w) return;
      w.addEventListener('statechange', function () {
        if (w.state === 'installed' && navigator.serviceWorker.controller) showBar();
      });
    });
  }
  function check() { if (reg) reg.update().catch(function () {}); }

  function start() {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(function (r) {
      watch(r);
      showDone();
      check();
      setInterval(check, CHECK_EVERY);
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
    }).catch(function () {});
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
