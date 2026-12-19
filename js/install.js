/* AM Cosmetics&Shop — installation de l'appli (PWA)
   Android / Chrome / Samsung / Edge : bannière + bouton « Installer » (beforeinstallprompt)
   iPhone / iPad : bannière + tutoriel en images dessinées (SVG)
   Navigateurs intégrés (Instagram, Facebook, TikTok…) : « Ouvrez ce lien dans Safari / Chrome »
   Utilisé par le site (bannière automatique) et par /gestion (simple bouton). */
(function () {
  'use strict';
  var NS = window.AMInstall = {};
  var KEY_DISMISS = 'amcs_install_dismiss', KEY_DONE = 'amcs_installed', WEEK = 7 * 864e5;
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ok */ } } };
  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isIPad = isIOS && !/iPhone|iPod/.test(ua);
  var isAndroid = /Android/i.test(ua);
  var isSamsung = /SamsungBrowser/i.test(ua);
  var inApp = /FBAN|FBAV|FB_IAB|FBIOS|Instagram|TikTok|musical_ly|Bytedance|Messenger|Snapchat|Twitter|LinkedInApp|Line\/|; wv\)|GSA\//i.test(ua) || (isIOS && !/Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua));
  var deferred = null, bar = null, opts = { name: 'AM Cosmetics', icon: '/icons/icon-192.png', banner: false };

  var standalone = function () {
    try { return (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches)) || navigator.standalone === true; } catch (e) { return false; }
  };
  NS.isStandalone = standalone;
  NS.canShow = function () { return !standalone(); };
  var wantBanner = function () {
    if (standalone() || ls.get(KEY_DONE)) return false;
    var d = +ls.get(KEY_DISMISS) || 0; return !(d && Date.now() - d < WEEK);
  };

  /* ---- styles (utilisent les variables de la boutique, avec valeurs de secours) ---- */
  var css = '.ib-bar{position:fixed;left:12px;right:12px;bottom:calc(var(--tab-h,0px) + 16px + env(safe-area-inset-bottom));z-index:45;display:flex;align-items:center;gap:12px;padding:10px 10px 10px 12px;border-radius:22px;background:rgba(255,255,255,.88);-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5);border:1px solid rgba(255,255,255,.95);box-shadow:0 14px 34px -12px rgba(194,24,75,.55),0 0 0 1px rgba(201,150,43,.35);animation:ibup .5s cubic-bezier(.2,.8,.2,1) both;font-family:var(--sans,system-ui,sans-serif);max-width:560px;margin:0 auto}'
    + '.ib-bar[hidden],.ib-ov[hidden]{display:none!important}'
    + '.ib-bar img{width:46px;height:46px;border-radius:50%;flex:none;background:#fbe9f0;border:2px solid #C9962B}'
    + '.ib-t{flex:1;min-width:0;line-height:1.25}.ib-t b{display:block;font-size:14px;line-height:1.25;color:#1B0F17}.ib-t small{display:block;font-size:11.5px;color:#6b4a5a}'
    + '.ib-go{flex:none;padding:11px 18px;border-radius:999px;font-weight:600;font-size:14px;color:#fff;background:linear-gradient(135deg,#EE6FA0,#C2185B);box-shadow:0 0 0 1px rgba(245,215,142,.8),0 6px 16px -4px rgba(238,111,160,.8);border:0;cursor:pointer;font-family:inherit}'
    + '.ib-x{flex:none;width:34px;height:34px;border-radius:50%;border:0;background:rgba(194,24,75,.08);color:#7c5a69;font-size:20px;line-height:1;cursor:pointer;display:grid;place-items:center}'
    + '@keyframes ibup{from{opacity:0;transform:translateY(24px)}}'
    + '.ib-ov{position:fixed;inset:0;z-index:95;background:rgba(27,15,23,.55);display:flex;flex-direction:column;justify-content:flex-start;padding:max(12px,env(safe-area-inset-top)) 12px 0;font-family:var(--sans,system-ui,sans-serif)}'
    + '.ib-sheet{position:relative;max-width:520px;width:100%;margin:0 auto;max-height:calc(100% - 24px);overflow-y:auto;background:#FFF6F8;border-radius:26px;padding:20px 18px 16px;box-shadow:0 30px 60px -20px rgba(0,0,0,.55);border:1px solid #fff;color:#1B0F17}'
    + '.ib-sheet h2{font-family:var(--serif,Georgia,serif);font-size:23px;margin:0 36px 4px 0;line-height:1.2}.ib-sheet>p{margin:0 0 12px;color:#6b4a5a;font-size:14px}'
    + '.ib-step{display:flex;gap:14px;align-items:flex-start;padding:12px 0;border-top:1px solid rgba(194,24,75,.12)}'
    + '.ib-ico{flex:none;width:62px;height:62px;border-radius:18px;background:#fff;border:1.5px solid #C9962B;display:grid;place-items:center;box-shadow:0 8px 18px -10px rgba(194,24,75,.5)}'
    + '.ib-ico svg{width:34px;height:34px;fill:none;stroke:#C2185B;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}'
    + '.ib-step p{margin:0;font-size:15px;line-height:1.45}.ib-step p small{display:block;margin-top:6px;color:#6b4a5a;font-size:13px;line-height:1.4}'
    + '.ib-n{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:linear-gradient(135deg,#F5D78E,#C9962B);color:#3b2605;font-size:12px;font-weight:700;margin-right:6px}'
    + '.ib-close{position:absolute;top:12px;right:12px;width:38px;height:38px;border-radius:50%;border:0;background:rgba(194,24,75,.08);color:#C2185B;font-size:22px;cursor:pointer}'
    + '.ib-ok{display:block;width:100%;margin-top:8px;padding:15px;border-radius:999px;border:0;font-weight:600;font-size:16px;color:#fff;background:linear-gradient(135deg,#EE6FA0,#C2185B);cursor:pointer;font-family:inherit}'
    + '.ib-ok.ghost{background:#fff;color:#C2185B;border:1.5px solid #C9962B;margin-top:10px}'
    + '.ib-cases{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:2px 0 0}'
    + '.ib-case{border-radius:16px;background:#fff;border:1.5px solid #C9962B;padding:8px 8px 10px;text-align:center}'
    + '.ib-case svg{width:100%;height:auto;display:block;fill:none;stroke:none}'
    + '.ib-case>b{display:block;font-size:12.5px;margin:6px 0 2px;color:#C2185B}.ib-case>span{display:block;font-size:12.5px;line-height:1.35;color:#1B0F17}.ib-case>span b{display:inline;font-size:inherit;margin:0;color:#C2185B}'
    + '.ib-pulse{transform-box:fill-box;transform-origin:center;animation:ibpulse 1.3s ease-out infinite}'
    + '@keyframes ibpulse{0%{transform:scale(.55);opacity:.9}100%{transform:scale(1.7);opacity:0}}'
    + '.ib-toast{position:fixed;left:50%;bottom:calc(var(--tab-h,0px) + 90px);transform:translateX(-50%);z-index:99;padding:12px 20px;border-radius:999px;background:rgba(27,15,23,.9);color:#fff;font-size:14px;font-family:var(--sans,system-ui,sans-serif)}'
    + '@media (max-width:430px){.ib-t small{display:none}}'
    + '@media (min-width:900px){.ib-bar{bottom:24px;left:auto;right:24px;max-width:430px}}'
    + '@media (prefers-reduced-motion:reduce){.ib-bar,.ib-pulse{animation:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var svg = function (inner) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>'; };
  var ICO = {
    share: svg('<path d="M12 15V3.5M8 7l4-4 4 4"/><path d="M6.5 10.5H5.8A1.8 1.8 0 0 0 4 12.3v6.9A1.8 1.8 0 0 0 5.8 21h12.4a1.8 1.8 0 0 0 1.8-1.8v-6.9a1.8 1.8 0 0 0-1.8-1.8h-.7"/>'),
    dots: svg('<circle cx="5" cy="12" r="1.6" fill="#C2185B"/><circle cx="12" cy="12" r="1.6" fill="#C2185B"/><circle cx="19" cy="12" r="1.6" fill="#C2185B"/>'),
    add: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>'),
    toggle: svg('<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="16" cy="12" r="3" fill="#C2185B"/>'),
    menu: svg('<circle cx="12" cy="5" r="1.7" fill="#C2185B"/><circle cx="12" cy="12" r="1.7" fill="#C2185B"/><circle cx="12" cy="19" r="1.7" fill="#C2185B"/>'),
    inst: svg('<rect x="6" y="2.8" width="12" height="18.4" rx="3"/><path d="M12 8v6M9.3 11.6 12 14.3l2.7-2.7"/>'),
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v17M5.5 13.5 12 20l6.5-6.5"/></svg>',
    compass: svg('<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>')
  };
  var step = function (n, icon, html, small) { return '<div class="ib-step"><div class="ib-ico">' + icon + '</div><p><span class="ib-n">' + n + '</span>' + html + (small ? '<small>' + small + '</small>' : '') + '</p></div>'; };

  function toast(msg) { var t = document.createElement('div'); t.className = 'ib-toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }
  function copyLink(btn) {
    var url = location.href.split('#')[0];
    var done = function () { btn.textContent = 'Lien copié ✓'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback); else fallback();
    function fallback() { try { var i = document.createElement('input'); i.value = url; i.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(i); i.select(); i.setSelectionRange(0, 999); document.execCommand('copy'); i.remove(); done(); } catch (e) { btn.textContent = url; } }
  }


  /* Deux dispositions de Safari (iOS 26) : on ne peut pas savoir laquelle est choisie, donc on montre les deux. */
  var HL = function (cx, cy) { return '<circle class="ib-pulse" cx="' + cx + '" cy="' + cy + '" r="13" fill="#EE6FA0" fill-opacity=".55"/><circle cx="' + cx + '" cy="' + cy + '" r="13" fill="#fff" stroke="#C2185B" stroke-width="2.5"/>'; };
  var SHARE_G = function (x, y) { return '<g transform="translate(' + (x - 8) + ',' + (y - 9) + ')" stroke="#C2185B" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M8 11V1.5M4.8 4.6 8 1.4l3.2 3.2"/><path d="M5 7H4.2A1.2 1.2 0 0 0 3 8.2v7.6A1.2 1.2 0 0 0 4.2 17h7.6a1.2 1.2 0 0 0 1.2-1.2V8.2A1.2 1.2 0 0 0 11.8 7H11"/></g>'; };
  var PHONE_TOP = '<svg viewBox="0 0 200 128" role="img" aria-label="Safari avec la barre d’adresse en haut : le bouton Partager est à gauche de l’adresse"><rect x="30" y="2" width="140" height="150" rx="22" fill="#fff" stroke="#9b8a93" stroke-width="3"/>'
    + '<rect x="40" y="12" width="120" height="30" rx="15" fill="#F3E6EB" stroke="#d9c6cf"/>' + HL(58, 27) + SHARE_G(58, 27)
    + '<rect x="78" y="22" width="52" height="9" rx="4.5" fill="#c9b3bd"/><circle cx="146" cy="27" r="5" fill="none" stroke="#9b8a93" stroke-width="2"/>'
    + '<rect x="42" y="56" width="116" height="26" rx="8" fill="#FBE0E9"/><rect x="42" y="90" width="56" height="26" rx="8" fill="#FBE0E9"/><rect x="102" y="90" width="56" height="26" rx="8" fill="#FBE0E9"/></svg>';
  var PHONE_BOTTOM = '<svg viewBox="0 0 200 128" role="img" aria-label="Safari avec la barre d’adresse en bas : le bouton ••• est à droite de l’adresse"><rect x="30" y="-24" width="140" height="150" rx="22" fill="#fff" stroke="#9b8a93" stroke-width="3"/>'
    + '<rect x="42" y="12" width="116" height="26" rx="8" fill="#FBE0E9"/><rect x="42" y="46" width="56" height="26" rx="8" fill="#FBE0E9"/><rect x="102" y="46" width="56" height="26" rx="8" fill="#FBE0E9"/>'
    + '<rect x="40" y="86" width="120" height="30" rx="15" fill="#F3E6EB" stroke="#d9c6cf"/><rect x="52" y="96" width="62" height="9" rx="4.5" fill="#c9b3bd"/>' + HL(142, 101)
    + '<g fill="#C2185B"><circle cx="135" cy="101" r="2.2"/><circle cx="142" cy="101" r="2.2"/><circle cx="149" cy="101" r="2.2"/></g></svg>';

  /* ---- tutoriels ---- */
  function tutorialHtml() {
    var n = opts.name;
    if (inApp) {
      var b = isIOS ? 'Safari' : 'Chrome';
      return { cls: '', arrow: false, html: '<h2>Ouvrez ce lien dans ' + b + '</h2><p>Depuis cette application, l’installation n’est pas possible. Dans ' + b + ' elle se fait en quelques secondes.</p>'
        + step(1, ICO.compass, 'Ouvrez ce lien dans <b>' + b + '</b> : touchez le menu <b>' + (isIOS ? '••• ou l’icône boussole' : '⋮') + '</b> de cette page, puis <b>Ouvrir dans ' + b + '</b>.', 'Ou copiez le lien ci-dessous et collez-le dans ' + b + '.')
        + '<button class="ib-ok" data-copy>Copier le lien</button>' };
    }
    if (isIOS) {
      return { cls: '', html: '<h2>Installer l’appli ' + n + '</h2><p>3 gestes dans Safari, sans rien télécharger.</p>'
        + '<div class="ib-step" style="display:block"><p><span class="ib-n">1</span>Ouvrez le <b>menu de partage</b> de Safari. Regardez où est votre barre d’adresse :</p>'
        + '<div class="ib-cases" style="margin-top:10px"><div class="ib-case">' + PHONE_TOP + '<b>Barre en haut</b><span>Touchez le bouton <b>Partager</b> à gauche de l’adresse</span></div>'
        + '<div class="ib-case">' + PHONE_BOTTOM + '<b>Barre en bas</b><span>Touchez <b>•••</b>, puis <b>Partager</b></span></div></div></div>'
        + step(2, ICO.add, 'Faites défiler et touchez <b>Sur l’écran d’accueil</b>.', 'S’il est absent, touchez <b>Modifier les actions</b> en bas de la liste pour l’ajouter.')
        + step(3, ICO.toggle, 'Laissez <b>Ouvrir comme app web</b> activé, puis touchez <b>Ajouter</b>.', 'L’icône ' + n + ' apparaît sur votre écran d’accueil 💖') };
    }
    if (isAndroid) {
      return { cls: '', arrow: false, html: '<h2>Installer l’appli ' + n + '</h2><p>Quelques secondes, sans rien télécharger.</p>'
        + step(1, ICO.menu, 'Touchez le menu <b>⋮</b>' + (isSamsung ? ' (ou <b>≡</b> sur Samsung Internet)' : ' (ou <b>≡</b> sur Samsung Internet)') + ' de votre navigateur.')
        + step(2, ICO.inst, 'Touchez <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.', 'Puis confirmez avec <b>Installer</b> ou <b>Ajouter</b>. L’icône ' + n + ' apparaît sur votre écran d’accueil 💖') };
    }
    return { cls: '', arrow: false, html: '<h2>Installer l’appli ' + n + '</h2><p>Sur ordinateur, avec Chrome ou Edge :</p>'
      + step(1, ICO.inst, 'Cliquez sur l’icône <b>Installer</b> dans la barre d’adresse, ou ouvrez le menu <b>⋮</b> puis <b>Installer ' + n + '</b>.', 'Safari et Firefox : ajoutez la page aux favoris, ou ouvrez le site sur votre téléphone.') };
  }
  function showTutorial() {
    var t = tutorialHtml(), ov = document.createElement('div');
    ov.className = 'ib-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="ib-sheet"><button class="ib-close" aria-label="Fermer">×</button>' + t.html + '<button class="ib-ok ghost" data-close>J’ai compris</button></div>'
      ;
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('.ib-close') || e.target.closest('[data-close]')) ov.remove();
      var c = e.target.closest('[data-copy]'); if (c) copyLink(c);
    });
    document.body.appendChild(ov);
  }

  /* ---- bannière ---- */
  function hideBar() { if (bar) { bar.remove(); bar = null; } }
  function showBar() {
    if (bar || !wantBanner() || !opts.banner) return;
    bar = document.createElement('div'); bar.className = 'ib-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Installer l’appli');
    bar.innerHTML = '<img src="' + opts.icon + '" alt="" width="46" height="46"><div class="ib-t"><b>Installer l’appli ' + opts.name + '</b><small>Un accès rapide depuis votre écran d’accueil</small></div><button class="ib-go" type="button">Installer</button><button class="ib-x" type="button" aria-label="Fermer">×</button>';
    bar.querySelector('.ib-go').addEventListener('click', function () { NS.open(); });
    bar.querySelector('.ib-x').addEventListener('click', function () { ls.set(KEY_DISMISS, String(Date.now())); hideBar(); });
    document.body.appendChild(bar);
  }

  /* ---- ouverture : bouton natif si possible, sinon tutoriel ---- */
  NS.open = function () {
    if (standalone()) { toast('L’appli est déjà installée ✓'); return; }
    if (deferred) {
      var d = deferred; deferred = null; hideBar();
      try { d.prompt(); d.userChoice && d.userChoice.then(function (c) { if (c && c.outcome !== 'accepted') { ls.set(KEY_DISMISS, String(Date.now())); } }); } catch (e) { showTutorial(); }
      return;
    }
    hideBar(); showTutorial();
  };
  NS.hasNative = function () { return !!deferred; };

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; showBar(); });
  window.addEventListener('appinstalled', function () { ls.set(KEY_DONE, '1'); deferred = null; hideBar(); });

  NS.init = function (o) {
    for (var k in o) opts[k] = o[k];
    if (!opts.banner || !wantBanner()) return;
    if (isIOS) setTimeout(showBar, 3000);
    else if (isAndroid) setTimeout(function () { if (!deferred) showBar(); }, 5000); // pas de beforeinstallprompt : bannière + mini-tutoriel
    else if (deferred) showBar();
  };
})();
