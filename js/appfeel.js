/* AM Cosmetics&Shop — comportement « vraie appli » (site public et /gestion).
   - pas de zoom de la page (sauf dans la visionneuse photo, qui gère son propre zoom) ;
   - pas de sélection de texte ni de surbrillance au toucher sur l'interface ;
   - pas de rebond ni de défilement de la page derrière une fenêtre ouverte ;
   - dans l'appli installée : WhatsApp, téléphone et cartes s'ouvrent directement dans les applis du téléphone. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, nav = navigator;
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || nav.standalone === true;
  var ua = nav.userAgent || '';
  var isIOS = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  if (standalone) root.classList.add('standalone');

  var css = 'html{touch-action:manipulation;overscroll-behavior:none;-webkit-text-size-adjust:100%}'
    + 'body{overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}'
    + '*{-webkit-tap-highlight-color:transparent}'
    + 'img{-webkit-user-drag:none;-webkit-touch-callout:none}'
    + 'input,textarea,select,[contenteditable],.selectable,.selectable *{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}'
    + 'html.scroll-lock,html.scroll-lock body{overflow:hidden!important}'
    + 'html.scroll-lock body{position:fixed;left:0;right:0;width:100%}';
  var st = d.createElement('style'); st.id = 'appfeel-css'; st.textContent = css;
  (d.head || root).appendChild(st);

  /* --- Zoom : bloqué partout. La visionneuse photo fait son propre zoom (pincer / double toucher). --- */
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) {
    d.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false });
  });
  d.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  // Double toucher : « touch-action: manipulation » empêche le zoom sans retarder ni annuler les touchers.

  /* --- Bloquer le défilement de la page derrière une fenêtre (fonctionne aussi sur iPhone) --- */
  var locks = 0, savedY = 0;
  function lock() {
    if (locks++ > 0) return;
    savedY = window.scrollY || 0;
    root.classList.add('scroll-lock');
    d.body.style.top = (-savedY) + 'px';
  }
  function unlock() {
    if (locks === 0 || --locks > 0) return;
    root.classList.remove('scroll-lock');
    d.body.style.top = '';
    var sb = root.style.scrollBehavior; root.style.scrollBehavior = 'auto';
    try { window.scrollTo({ top: savedY, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, savedY); }
    root.style.scrollBehavior = sb;
  }

  /* --- Petite vibration (Android) --- */
  function buzz(ms) { try { if (nav.vibrate) nav.vibrate(ms || 10); } catch (e) { /* rien */ } }

  /* --- Ouvrir les applis du téléphone (appli installée) --- */
  function later(fallback) {
    // Si l'appli visée ne s'est pas ouverte (page toujours visible), on ouvre la version web.
    var t = setTimeout(function () { if (d.visibilityState === 'visible') fallback(); }, 1600);
    d.addEventListener('visibilitychange', function h() { if (d.visibilityState === 'hidden') { clearTimeout(t); d.removeEventListener('visibilitychange', h); } });
  }
  function webOpen(url) { var w = null; try { w = window.open(url, '_blank', 'noopener'); } catch (e) { /* rien */ } if (!w) location.href = url; }
  function nativeUrl(url) {
    var u; try { u = new URL(url, location.href); } catch (e) { return null; }
    var h = u.hostname.replace(/^www\./, '');
    if (h === 'wa.me' || h === 'api.whatsapp.com') {
      var phone = h === 'wa.me' ? u.pathname.replace(/\D/g, '') : (u.searchParams.get('phone') || '').replace(/\D/g, '');
      var text = u.searchParams.get('text') || '';
      return 'whatsapp://send?' + (phone ? 'phone=' + phone + (text ? '&' : '') : '') + (text ? 'text=' + encodeURIComponent(text) : '');
    }
    var isMaps = (/(^|\.)google\.[a-z.]+$/.test(h) && /^\/maps/.test(u.pathname)) || h === 'maps.google.com' || h === 'maps.app.goo.gl' || h === 'goo.gl';
    if (isMaps) {
      var dest = u.searchParams.get('destination') || u.searchParams.get('daddr') || u.searchParams.get('q') || '';
      if (isAndroid) return dest ? 'geo:0,0?q=' + encodeURIComponent(dest) : null;   // ouvre Google Maps directement
      if (isIOS) return dest ? 'comgooglemaps://?daddr=' + encodeURIComponent(dest) + '&directionsmode=driving' : null;
    }
    return null;
  }
  // Ouvre un lien externe : appli native dans l'appli installée, sinon un nouvel onglet.
  function open(url) {
    if (standalone && (isIOS || isAndroid)) {
      var n = nativeUrl(url);
      if (n) { later(function () { webOpen(url); }); location.href = n; return true; }
    }
    webOpen(url);
    return true;
  }
  if (standalone) {
    d.addEventListener('click', function (e) {
      if (e.defaultPrevented) return;
      var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
      var href = a.getAttribute('href') || '';
      if (!/^https?:/i.test(href) || !nativeUrl(href)) return;
      e.preventDefault(); open(href);
    });
  }

  window.AMFeel = { standalone: standalone, ios: isIOS, android: isAndroid, lock: lock, unlock: unlock, buzz: buzz, open: open, nativeUrl: nativeUrl };
})();
