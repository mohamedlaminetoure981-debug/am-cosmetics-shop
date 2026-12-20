/* AM Cosmetics&Shop — espace de gestion (JS simple, sans dépendance) */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const SHOP = 'AM Cosmetics&Shop';
const CATS = [{ id: 'perruques', nom: 'Perruques' }, { id: 'robes', nom: 'Robes' }, { id: 'beaute', nom: 'Beauté' }, { id: 'accessoires', nom: 'Accessoires' }];
const catName = id => (CATS.find(c => c.id === id) || {}).nom || id;
const STATUS = {
  nouvelle: { label: 'Nouvelle', done: 'Commande remise en « Nouvelle »' },
  confirmee: { label: 'Confirmée', done: 'Commande confirmée ✓' },
  livree: { label: 'Livrée', done: 'Commande livrée ✓' },
  annulee: { label: 'Annulée', done: 'Commande annulée' },
};
const SRC = { facebook: 'Facebook', tiktok: 'TikTok', instagram: 'Instagram', whatsapp: 'WhatsApp', google: 'Google', direct: 'Direct (lien partagé)', autre: 'Autre' };
const ICON = {
  home: '<path d="M3.5 10.8 12 3.8l8.5 7v9a1 1 0 0 1-1 1H15v-6h-6v6H4.5a1 1 0 0 1-1-1z"/>',
  orders: '<path d="M5.5 8h13l1 12h-15z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  products: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  clients: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 5.2a3.4 3.4 0 0 1 0 6.6M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
  wa: '<path d="M4 20l1.2-4.2A8 8 0 1 1 8.3 19z"/><path d="M9.3 8.6c.2 2.6 2.7 5.2 5.4 5.6l1.2-1.2-1.9-1-.9.8c-.9-.4-1.8-1.3-2.2-2.2l.8-.9-1-1.9z"/>',
  chev: '<path d="m9 5.5 6.5 6.5L9 18.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>',
  out: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',
  trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7M10.5 11v5M13.5 11v5"/>',
  ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  cam: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  phone: '<path d="M6.5 3.5h3l1.6 4-2 1.4a11 11 0 0 0 5 5l1.4-2 4 1.6v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5z"/>',
  img: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m5 18 5-5 3 3 2-2 4 4"/>',
};
const ic = (n, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- état ---------- */
const S = { tab: 'home', products: [], orders: [], visits: {}, ordFilter: 'all', typeFilter: 'all', pq: '', pcat: 'all', cq: '', editPrice: null, loaded: false, busy: false };
const app = $('#app');

/* ---------- utilitaires ---------- */
let toastT;
function toast(msg, bad, ms) { const t = $('#toast'); t.textContent = msg; t.classList.toggle('bad', !!bad); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || (bad ? 4600 : 2400)); }

async function api(method, url, body, opts = {}) {
  let res;
  try {
    res = await fetch(url, { method, credentials: 'same-origin', cache: 'no-store', headers: body && !opts.raw ? { 'content-type': 'application/json' } : (opts.headers || {}), body: body == null ? undefined : (opts.raw ? body : JSON.stringify(body)) });
  } catch (e) { const err = new Error('Pas de connexion internet. Vérifiez votre réseau puis réessayez.'); err.offline = true; throw err; }
  let data = null; try { data = await res.json(); } catch (e) { /* vide */ }
  if (res.status === 401 && url !== '/api/login') { showLogin('Votre session a expiré. Entrez de nouveau votre mot de passe.'); const err = new Error('Session expirée'); err.auth = true; throw err; }
  if (!res.ok) { const err = new Error((data && data.message) || 'Un petit souci est survenu. Réessayez.'); err.status = res.status; err.data = data; throw err; }
  return data;
}
const fail = e => { if (!e.auth) toast(e.message || 'Un petit souci est survenu. Réessayez.', true); };
// Après chaque enregistrement qui touche le site : confirmation claire, ou échec à réessayer.
const SITE_NOTE = 'Visible sur le site dans moins d’une minute';
const saved = what => toast(`Enregistré ✅${what ? ' · ' + what : ''}\n${SITE_NOTE}`, false, 3600);
const failSave = e => { if (!e.auth) toast(`Échec, réessayez ❌\n${e.message || 'Un petit souci est survenu.'}`, true); };

const dayKey = d => new Date(d).toISOString().slice(0, 10);
const TODAY = () => dayKey(Date.now());
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const two = n => String(n).padStart(2, '0');
function dateLabel(iso) {
  const d = new Date(iso), k = dayKey(d), y = dayKey(Date.now() - 864e5);
  const hm = `${two(d.getHours())}:${two(d.getMinutes())}`;
  if (k === dayKey(Date.now())) return `Aujourd’hui à ${hm}`;
  if (k === y) return `Hier à ${hm}`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''} à ${hm}`;
}
const shortDay = k => { const [y, m, d] = k.split('-'); return `${+d} ${MONTHS[+m - 1]}`; };
const waPhone = tel => { let d = String(tel || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.length === 9) d = '224' + d; return d.length >= 8 ? d : ''; };
const waLink = (tel, text) => `https://wa.me/${waPhone(tel)}${text ? '?text=' + encodeURIComponent(text) : ''}`;
const imgSrc = p => '/' + String(p || '').replace(/^\//, '');
const thumbSrc = p => imgSrc(p).replace(/\.(webp|jpg|png)$/, '-t.$1');
const DEFAULT_WA = '224663153378';
const showWa = n => { const d = String(n || DEFAULT_WA); return d.length === 12 && d.startsWith('224') ? `+224 ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8, 10)} ${d.slice(10)}` : '+' + d.replace(/(\d{3})(?=\d)/g, '$1 '); };
const oName = o => o.nom || 'Cliente WhatsApp';
const oPlace = o => o.quartier || (o.nom ? '—' : 'Nom et quartier à demander sur WhatsApp');
/* Type de commande : 📞 À appeler · 📝 À confirmer · ✅ Complète.
   Les anciennes commandes en un geste deviennent « À appeler » ; les autres anciennes sont recalculées avec le catalogue. */
const TYPES = { appeler: { label: '📞 À appeler', short: 'À appeler' }, confirmer: { label: '📝 À confirmer', short: 'À confirmer' }, complete: { label: '✅ Complète', short: 'Complètes' } };
function itemType(i) {
  if (i.type && TYPES[i.type]) return { type: i.type, manque: i.manque || [] };
  const p = prodById(i.id); if (!p) return { type: 'complete', manque: [] };
  const g = [];
  if ((p.tailles || []).length || (p.longueurs || []).length) g.push({ lab: (p.tailles || []).length ? 'taille' : 'longueur', v: i.size });
  if ((p.couleurs || []).length) g.push({ lab: 'couleur', v: i.color });
  const manque = g.filter(x => !x.v).map(x => x.lab);
  return { type: !g.length || !manque.length ? 'complete' : manque.length === g.length ? 'appeler' : 'confirmer', manque };
}
function oType(o) {
  if (o.type && TYPES[o.type]) return o.type;
  if (o.rapide) return 'appeler';
  const t = o.items.map(i => itemType(i).type);
  return t.includes('appeler') ? 'appeler' : t.includes('confirmer') ? 'confirmer' : 'complete';
}
const oMissing = o => [...new Set(o.items.flatMap(i => itemType(i).manque))];
const typeBadge = (t, extra) => `<span class="otype t-${t}">${TYPES[t].label}</span>${extra ? `<small class="omiss">❓ ${esc(extra)}</small>` : ''}`;
const oBadge = o => { const t = oType(o); return typeBadge(t, t === 'confirmer' ? 'à préciser : ' + oMissing(o).join(', ') : ''); };
const refTag = r => r ? `<span class="ref">${esc(r)}</span>` : '';
const prodById = id => S.products.find(p => p.id === id);
const counted = o => o.status !== 'annulee';
const sold = o => o.status === 'confirmee' || o.status === 'livree';

const installBtn = () => (window.AMInstall && AMInstall.canShow()) ? `<button type="button" class="btn ghost sm" style="width:100%;margin-top:4px" data-act="install">${ic('download')} Installer sur mon téléphone</button>` : '';

/* ---------- connexion ---------- */
function showLogin(msg) {
  closeAllOverlays();
  try { localStorage.removeItem('amcs_admin'); } catch (e) { /* ok */ }
  S.loaded = false;
  app.innerHTML = `<form class="login" id="loginForm" autocomplete="on">
    <div class="logo-ring"><img src="/assets/logo-300.webp" srcset="/assets/logo-132.webp 132w,/assets/logo-300.webp 300w,/assets/logo-450.webp 450w" sizes="132px" alt="${SHOP}" width="132" height="132"></div>
    <div><h1 class="gold">${SHOP}</h1><p>Espace de gestion</p></div>
    ${msg ? `<div class="err" role="alert">${esc(msg)}</div>` : ''}
    <div class="field"><label for="pwd">Mot de passe</label>
      <input class="input" id="pwd" name="password" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" required>
      <button type="button" class="eye" data-act="eye">Voir</button></div>
    <button class="btn" type="submit" id="loginBtn">Entrer</button>
    ${installBtn()}
    <p style="font-size:14px">Cet espace est réservé à la gérante de la boutique.</p>
  </form>`;
  setTimeout(() => { const p = $('#pwd'); p && p.focus(); }, 80);
}

async function doLogin(form) {
  const pwd = form.password.value.trim(); const btn = $('#loginBtn');
  if (!pwd) { toast('Tapez votre mot de passe', true); return; }
  btn.disabled = true; btn.textContent = 'Connexion…';
  try {
    await api('POST', '/api/login', { password: pwd });
    try { localStorage.setItem('amcs_admin', '1'); } catch (e) { /* ok */ }
    await start();
  } catch (e) {
    btn.disabled = false; btn.textContent = 'Entrer';
    const box = $('.err', form) || form.insertBefore(Object.assign(document.createElement('div'), { className: 'err', role: 'alert' }), $('.field', form));
    box.textContent = e.message; form.password.value = ''; form.password.focus();
  }
}

/* ---------- chargement ---------- */
async function loadProducts() { const d = await api('GET', '/api/products?t=' + Date.now()); S.products = d.produits || []; }
async function loadOrders() { const d = await api('GET', '/api/orders'); S.orders = (d.orders || []).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }
async function loadVisits() { try { const d = await api('GET', '/api/visit'); S.visits = d.days || {}; } catch (e) { if (e.auth) throw e; } }
async function loadShop() { try { const d = await api('GET', '/api/shop?t=' + Date.now()); S.shop = d.shop; } catch (e) { if (e.auth) throw e; } }
async function loadAll() { await Promise.all([loadProducts(), loadOrders(), loadVisits(), loadShop()]); S.loaded = true; }

async function start() {
  app.innerHTML = '<div class="boot"><img src="/assets/logo-160.webp" alt="" width="96" height="96"><p>Chargement…</p></div>';
  try { await loadAll(); } catch (e) { if (e.auth) return; app.innerHTML = `<div class="login"><div class="err">${esc(e.message)}</div><button class="btn" data-act="retry">Réessayer</button></div>`; return; }
  shell(); show(S.tab);
}

function shell() {
  app.innerHTML = `<header class="top"><img src="/assets/logo-160.webp" alt="" width="42" height="42"><h1 id="title"></h1>
      <button class="icon" data-act="refresh" aria-label="Actualiser">${ic('refresh')}</button>
      <button class="icon" data-act="logout" aria-label="Se déconnecter">${ic('out')}</button></header>
    <main id="screen"></main>
    <nav class="tabs" aria-label="Menu">
      ${[['home', 'Accueil'], ['orders', 'Commandes'], ['products', 'Produits'], ['clients', 'Clientes']].map(([k, l]) => `<button class="tab" data-tab="${k}">${ic(k)}<span>${l}</span>${k === 'orders' ? '<b class="dot" id="newDot" hidden></b>' : ''}</button>`).join('')}
    </nav>`;
}

function show(tab) {
  S.tab = tab;
  $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === tab));
  const titles = { home: 'Accueil', orders: 'Commandes', products: 'Produits', clients: 'Clientes' };
  $('#title').textContent = titles[tab];
  const nb = S.orders.filter(o => o.status === 'nouvelle').length; const dot = $('#newDot');
  if (dot) { dot.hidden = !nb; dot.textContent = nb > 99 ? '99+' : nb; }
  ({ home: renderHome, orders: renderOrders, products: renderProducts, clients: renderClients })[tab]();
  window.scrollTo(0, 0);
}
const rerender = () => { const y = scrollY; show(S.tab); window.scrollTo(0, y); };

/* ---------- ACCUEIL ---------- */
function renderHome() {
  const t = TODAY(), now = Date.now();
  const ords = S.orders;
  const todayN = ords.filter(o => counted(o) && dayKey(o.createdAt) === t).length;
  const pending = ords.filter(o => o.status === 'nouvelle').length;
  const weekFrom = dayKey(now - 6 * 864e5);
  const sum = f => ords.filter(o => sold(o) && f(dayKey(o.createdAt))).reduce((a, o) => a + (o.total || 0), 0);
  const week = sum(k => k >= weekFrom), month = sum(k => k.slice(0, 7) === t.slice(0, 7));
  const visitsToday = (S.visits[t] && S.visits[t].v) || 0;
  // 30 derniers jours
  const days = []; for (let i = 29; i >= 0; i--) days.push(dayKey(now - i * 864e5));
  const byDay = Object.fromEntries(days.map(k => [k, 0])); ords.filter(sold).forEach(o => { const k = dayKey(o.createdAt); if (k in byDay) byDay[k] += o.total || 0; });
  const max = Math.max(1, ...Object.values(byDay)), tot30 = Object.values(byDay).reduce((a, b) => a + b, 0);
  // classements
  const prods = {}; ords.filter(counted).forEach(o => o.items.forEach(i => { const r = prods[i.id] || (prods[i.id] = { nom: i.nom, q: 0 }); r.q += i.qty; }));
  const top = Object.values(prods).sort((a, b) => b.q - a.q).slice(0, 5); const topMax = top.length ? top[0].q : 1;
  const srcs = {}; ords.filter(counted).forEach(o => { const k = o.sourceKey || 'direct'; srcs[k] = (srcs[k] || 0) + 1; });
  const srcList = Object.entries(srcs).sort((a, b) => b[1] - a[1]); const srcTot = srcList.reduce((a, [, n]) => a + n, 0) || 1;
  $('#screen').innerHTML = `<div class="hello"><h2>Bonjour 👋</h2><p>Voici où en est votre boutique.</p></div>
    <div class="grid2">
      <button class="stat" data-go="orders"><small>Commandes aujourd’hui</small><b>${todayN}</b></button>
      <button class="stat ${pending ? 'alert' : ''}" data-go="orders" data-filter="nouvelle"><small>Commandes en attente</small><b>${pending}</b></button>
      <div class="stat"><small>Ventes de la semaine</small><b>${fmt(week)}<em>GNF</em></b></div>
      <div class="stat"><small>Ventes du mois</small><b>${fmt(month)}<em>GNF</em></b></div>
      <div class="stat wide"><small>Visites du site aujourd’hui</small><b>${fmt(visitsToday)}</b></div>
    </div>
    <p class="hint">Les ventes comptent les commandes <b>confirmées</b> et <b>livrées</b>. « Semaine » = les 7 derniers jours.</p>
    <h2 class="sec">Ventes des 30 derniers jours</h2>
    <div class="card"><b style="font-size:20px;color:var(--magenta)">${fmt(tot30)} GNF</b> <span class="hint">au total</span>
      <div class="chart" id="chart">${days.map(k => `<i class="${byDay[k] ? '' : 'zero'}" style="height:${byDay[k] ? Math.max(4, Math.round(byDay[k] / max * 100)) : 2}%" data-day="${k}" data-v="${byDay[k]}"></i>`).join('')}</div>
      <div class="axis"><span>${shortDay(days[0])}</span><span>${shortDay(days[29])}</span></div>
      <p class="hint" id="chartInfo">Touchez une barre pour voir le montant du jour.</p></div>
    <h2 class="sec">Les 5 articles les plus commandés</h2>
    <div class="card">${top.length ? top.map((p, i) => `<div class="rank"><span class="n">${i + 1}</span><div class="t"><b>${esc(p.nom)}</b><div class="bar"><i style="width:${Math.round(p.q / topMax * 100)}%"></i></div></div><span class="v">${p.q}</span></div>`).join('') : '<div class="empty"><b>Pas encore de commande</b>Dès qu’une cliente commande, vous le verrez ici 💖</div>'}</div>
    <h2 class="sec">D’où viennent vos clientes</h2>
    <div class="card">${srcList.length ? srcList.map(([k, n]) => `<div class="rank"><div class="t"><b>${SRC[k] || k}</b><div class="bar"><i style="width:${Math.round(n / srcTot * 100)}%"></i></div></div><span class="v">${n} <small style="font-weight:500;color:var(--muted)">(${Math.round(n / srcTot * 100)} %)</small></span></div>`).join('') : '<div class="empty"><b>Rien pour l’instant</b>Les sources (Facebook, TikTok, direct…) apparaîtront avec les commandes.</div>'}</div>
    <h2 class="sec">Ma boutique</h2>
    <div class="card"><p style="margin:0 0 10px">${ic('wa')} Commandes reçues sur <b>${esc(showWa(S.shop && S.shop.whatsapp))}</b></p><p style="margin:0 0 4px"><b>${esc(S.shop && S.shop.adresse ? S.shop.adresse : 'Adresse pas encore indiquée')}</b></p>
      <p class="hint" style="margin:0 0 14px">${S.shop && (S.shop.adresse || S.shop.lat != null || S.shop.maps) ? 'Ces informations s’affichent sur la page « Contact » du site.' : 'Sans adresse, le site affiche « Conakry, Guinée » avec une carte de Conakry.'}</p>
      <button class="btn" data-act="shop">${ic('edit')} WhatsApp, adresse et horaires</button>
      ${installBtn() ? `<div style="margin-top:12px">${installBtn()}</div>` : ''}</div>`;
}

/* ---------- COMMANDES ---------- */
function renderOrders() {
  const counts = { all: S.orders.length }; Object.keys(STATUS).forEach(k => counts[k] = S.orders.filter(o => o.status === k).length);
  const tcounts = { all: S.orders.length }; Object.keys(TYPES).forEach(k => tcounts[k] = S.orders.filter(o => oType(o) === k).length);
  const list = S.orders.filter(o => (S.ordFilter === 'all' || o.status === S.ordFilter) && (S.typeFilter === 'all' || oType(o) === S.typeFilter));
  $('#screen').innerHTML = `<div class="chips tchips" role="tablist" aria-label="Type de commande">${[['all', 'Tous types'], ...Object.entries(TYPES).map(([k, v]) => [k, v.label])].map(([k, l]) => `<button class="chip t-${k} ${S.typeFilter === k ? 'on' : ''}" data-tfilter="${k}">${l} <small>${tcounts[k]}</small></button>`).join('')}</div>
    <div class="chips" role="tablist">${[['all', 'Toutes'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label + (k === 'nouvelle' || k === 'annulee' ? 's' : 's')])].map(([k, l]) => `<button class="chip ${S.ordFilter === k ? 'on' : ''}" data-ofilter="${k}">${l} <small>${counts[k]}</small></button>`).join('')}</div>
    <div class="list grid3">${list.length ? list.map(o => `<button class="row" data-order="${esc(o.id)}">
        <div class="main">${oBadge(o)}<b>${esc(oName(o))}</b><span>${o.items.map(i => i.ref).filter(Boolean).slice(0, 4).map(esc).join(' · ') || esc(oPlace(o))} · ${dateLabel(o.createdAt)}</span><span class="pill s-${o.status}" style="margin-top:6px">${STATUS[o.status].label}</span></div>
        <div class="amt">${o.total ? fmt(o.total) + ' GNF' : 'Prix à confirmer'}</div>${ic('chev', 'chev')}</button>`).join('') : `<div class="empty" style="grid-column:1/-1"><b>${S.orders.length ? 'Aucune commande dans cette liste' : 'Pas encore de commande'}</b>${S.orders.length ? 'Essayez un autre filtre.' : 'Quand une cliente commande sur le site, elle apparaît ici.'}</div>`}</div>`;
}

function showOrder(id) {
  const o = S.orders.find(x => x.id === id); if (!o) return;
  const body = `<div class="stack">
    <div class="card"><div class="sumline"><span class="pill s-${o.status}">${STATUS[o.status].label}</span><span class="hint" style="margin:0">${dateLabel(o.createdAt)}</span></div>
      ${o.items.map(i => { const p = prodById(i.id); const ph = i.photo || (p && p.photos[0]); const ref = i.ref || (p && p.ref) || ''; return `<div class="item">${ph ? `<a href="${esc(imgSrc(ph))}" target="_blank" rel="noopener" aria-label="Voir la photo en grand"><img class="thumb big" src="${esc(thumbSrc(ph))}" alt="${esc(i.nom)}" loading="lazy" onerror="this.onerror=null;this.src='${esc(imgSrc(ph))}'"></a>` : '<div class="thumb big"></div>'}
        <div class="main">${ref ? `<span class="ref lg">Réf. ${esc(ref)}</span>` : ''}<b>${esc(i.nom)}</b><small>${[i.color, i.size].filter(Boolean).map(esc).join(' · ') || '&nbsp;'}</small>${(t => typeBadge(t.type, t.type === 'confirmer' ? 'à préciser : ' + t.manque.join(', ') : ''))(itemType(i))}<small>Quantité : ${i.qty}</small></div>
        <b>${i.prix > 0 ? fmt(i.prix * i.qty) + ' GNF' : 'À confirmer'}</b></div>`; }).join('')}
      <div class="total"><span>Total</span><span>${fmt(o.total)} GNF</span></div>
      ${o.ask ? `<p class="hint">+ ${o.ask} article${o.ask > 1 ? 's' : ''} dont le prix est à confirmer avec la cliente.</p>` : ''}</div>
    <div class="card otype-card t-${oType(o)}">${oBadge(o)}<p class="hint" style="margin:8px 0 0">${({ appeler: 'La cliente a touché « Commander » sans choisir de détails : appelez-la ou répondez-lui sur WhatsApp pour la taille, la couleur, la livraison.', confirmer: 'Une partie des détails est choisie. Confirmez avec elle ce qui manque : ' + esc(oMissing(o).join(', ')) + '.', complete: 'Tous les détails sont choisis. Il reste à confirmer la livraison et le paiement.' })[oType(o)]}${o.nom ? '' : ' Demandez aussi son nom et son quartier.'}</p></div>
    <div class="card"><div class="kv"><span>Cliente</span><b>${esc(oName(o))}</b></div>
      <div class="kv"><span>Téléphone</span><b>${o.tel ? `<a href="tel:${esc(o.tel.replace(/[^0-9+]/g, ''))}" style="color:var(--magenta)">${esc(o.tel)}</a>` : '—'}</b></div>
      <div class="kv"><span>Quartier</span><b>${esc(o.quartier || '—')}</b></div>
      <div class="kv"><span>Venue de</span><b>${SRC[o.sourceKey] || 'Direct'}</b></div></div>
    <div class="card"><div class="lab" style="font-weight:700;margin-bottom:10px">Changer l’état de la commande</div>
      <div class="seg">${Object.entries(STATUS).map(([k, v]) => `<button class="s-${k} ${o.status === k ? 'on' : ''}" data-setstatus="${k}" data-id="${esc(o.id)}"><span>${v.label}</span></button>`).join('')}</div></div>
    ${waPhone(o.tel) ? `${oType(o) !== 'complete' ? `<a class="btn" href="tel:+${esc(waPhone(o.tel))}">${ic('phone')} Appeler ${esc(o.tel)}</a>` : ''}<a class="btn wa" target="_blank" rel="noopener" href="${esc(waLink(o.tel, `Bonjour ${(o.nom || '').split(' ')[0]} 💖, c’est ${SHOP}. Nous vous écrivons au sujet de votre commande.`))}">${ic('wa')} Écrire sur WhatsApp</a>` : `<p class="hint" style="text-align:center">${o.nom ? 'Cette cliente n’a pas laissé de numéro de téléphone.' : 'Pas de numéro enregistré : la cliente vous a écrit sur WhatsApp, répondez-lui dans la conversation.'}</p>`}
    <button class="btn danger" data-delorder="${esc(o.id)}">${ic('trash')} Supprimer cette commande</button></div>`;
  openSheet('Détail de la commande', body);
}

async function setStatus(id, st) {
  const o = S.orders.find(x => x.id === id); if (!o || o.status === st) return;
  try { const d = await api('PUT', '/api/orders', { id, status: st }); Object.assign(o, d.order); toast(STATUS[st].done); showOrder(id); if (S.tab === 'orders' || S.tab === 'home') rerender(); else show(S.tab); }
  catch (e) { fail(e); }
}

/* ---------- PRODUITS ---------- */
function renderProducts() {
  $('#screen').innerHTML = `<button class="btn addbtn" data-act="addprod">${ic('plus')} Ajouter un article</button>
    <div class="search">${ic('search')}<input class="input" id="pq" type="search" placeholder="Chercher un article…" value="${esc(S.pq)}" autocomplete="off" aria-label="Chercher un article"></div>
    <div class="chips">${[{ id: 'all', nom: 'Tout' }, ...CATS].map(c => `<button class="chip ${S.pcat === c.id ? 'on' : ''}" data-pcat="${c.id}">${c.nom}</button>`).join('')}</div>
    <div class="list grid3" id="plist"></div>`;
  fillProducts();
}
function fillProducts() {
  const q = norm(S.pq).trim();
  const list = S.products.filter(p => (S.pcat === 'all' || p.categorie === S.pcat) && (!q || norm(p.nom + ' ' + catName(p.categorie) + ' ' + (p.ref || '')).includes(q)));
  $('#plist').innerHTML = list.length ? list.map(p => `<div class="card pcard" data-pid="${esc(p.id)}">
      <div class="ptop"><img src="${esc(thumbSrc(p.photos[0]))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${esc(imgSrc(p.photos[0]))}'">
        <div class="main"><b>${esc(p.nom)}</b><span>${refTag(p.ref)}${catName(p.categorie)}</span><div>${p.nouveaute ? '<span class="tag">Nouveauté</span>' : ''}${p.arrivage ? '<span class="tag gold">Prochain arrivage</span>' : ''}</div></div></div>
      <div class="pmid">${S.editPrice === p.id
        ? `<div class="pedit"><input class="input" id="pinput" inputmode="numeric" pattern="[0-9]*" value="${p.prix || ''}" placeholder="Prix en GNF" aria-label="Nouveau prix en GNF"><button class="go" data-saveprice="${esc(p.id)}" aria-label="Valider le prix">${ic('ok')}</button><button class="no" data-cancelprice aria-label="Annuler">${ic('x')}</button></div>`
        : `<button class="price ${p.prix > 0 ? '' : 'ask'}" data-editprice="${esc(p.id)}" aria-label="Modifier le prix">${p.prix > 0 ? fmt(p.prix) + ' GNF' : 'Prix sur WhatsApp'} ${ic('edit')}</button>`}
        <button class="switch ${p.epuise ? '' : 'on'}" data-toggle="${esc(p.id)}" role="switch" aria-checked="${!p.epuise}"><i></i><span>${p.epuise ? 'Épuisé' : 'Disponible'}</span></button></div>
      <div class="pact"><button class="btn ghost sm" data-editprod="${esc(p.id)}">${ic('edit')} Modifier</button><button class="btn danger sm" data-delprod="${esc(p.id)}">${ic('trash')} Supprimer</button></div></div>`).join('')
    : `<div class="empty" style="grid-column:1/-1"><b>Aucun article trouvé</b>${S.products.length ? 'Essayez un autre mot ou une autre catégorie.' : 'Touchez « Ajouter un article » pour commencer.'}</div>`;
  const inp = $('#pinput'); if (inp) { inp.focus(); inp.select(); }
}
async function savePrice(id) {
  const v = $('#pinput').value.replace(/\s/g, '').trim(); const prix = v === '' ? 0 : Number(v);
  if (!Number.isInteger(prix) || prix < 0 || prix > 100000000) { toast('Tapez un prix avec des chiffres seulement, par exemple 150000', true); return; }
  try { const d = await api('PUT', '/api/products', { id, prix }); upsert(d.produit); S.editPrice = null; fillProducts(); saved('Prix mis à jour'); } catch (e) { failSave(e); }
}
async function toggleStock(id) {
  const p = prodById(id); if (!p) return; const epuise = !p.epuise;
  p.epuise = epuise; fillProducts(); // affichage immédiat
  try { const d = await api('PUT', '/api/products', { id, epuise }); upsert(d.produit); fillProducts(); saved(epuise ? 'Article épuisé' : 'Article disponible'); }
  catch (e) { p.epuise = !epuise; fillProducts(); failSave(e); }
}
function upsert(p) { const i = S.products.findIndex(x => x.id === p.id); if (i >= 0) S.products[i] = p; else S.products.unshift(p); }

function confirmBox({ title, text, yes, no = 'Non, garder', danger = true }) {
  return new Promise(res => {
    const d = $('#dialog'); d.hidden = false;
    d.innerHTML = `<div class="dlg" role="alertdialog" aria-modal="true"><h3>${esc(title)}</h3><p>${esc(text)}</p><button class="btn ${danger ? 'red' : ''}" data-d="1">${esc(yes)}</button><button class="btn ghost" data-d="0">${esc(no)}</button></div>`;
    d.onclick = e => { const b = e.target.closest('[data-d]'); if (!b && e.target !== d) return; d.hidden = true; d.innerHTML = ''; res(b ? b.dataset.d === '1' : false); };
  });
}
async function delProduct(id) {
  const p = prodById(id); if (!p) return;
  if (!await confirmBox({ title: 'Supprimer cet article ?', text: `« ${p.nom} » sera retiré du site pour toujours. Cette action est définitive.`, yes: 'Oui, supprimer' })) return;
  try { await api('DELETE', '/api/products?id=' + encodeURIComponent(id)); S.products = S.products.filter(x => x.id !== id); fillProducts(); saved('Article supprimé'); } catch (e) { failSave(e); }
}
async function delOrder(id) {
  const o = S.orders.find(x => x.id === id); if (!o) return;
  if (!await confirmBox({ title: 'Supprimer cette commande ?', text: `La commande de ${oName(o)} sera effacée définitivement.`, yes: 'Oui, supprimer' })) return;
  try { await api('DELETE', '/api/orders?id=' + encodeURIComponent(id)); S.orders = S.orders.filter(x => x.id !== id); closeSheet(); show(S.tab); toast('Commande supprimée ✓'); } catch (e) { fail(e); }
}

/* ---------- formulaire article ---------- */
const PRESET_COLORS = [['Noir', '#111111'], ['Blanc', '#FFFFFF'], ['Rose', '#EE6FA0'], ['Rouge', '#D32F2F'], ['Bordeaux', '#7B1E3A'], ['Marron', '#6D4C41'], ['Beige', '#E8D5B7'], ['Doré', '#C9962B'], ['Argent', '#BDBDBD'], ['Gris', '#8E8E8E'], ['Bleu', '#2F6FDE'], ['Vert', '#2E9E5B'], ['Violet', '#7B2F86'], ['Jaune', '#F4C20D'], ['Orange', '#F2800D'], ['Blond miel', '#D9953A']];
const PRESET_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
const PRESET_LEN = [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30].map(n => n + ' pouces');
let F = null; // brouillon du formulaire

function showForm(id) {
  const p = id ? prodById(id) : null;
  F = p ? JSON.parse(JSON.stringify(p)) : { nom: '', categorie: '', prix: 0, description: '', couleurs: [], tailles: [], longueurs: [], photos: [], nouveaute: false, arrivage: false, epuise: false };
  F._id = id || null; F._photos = F.photos.map(u => ({ url: u, state: 'ok', preview: thumbSrc(u), fallback: imgSrc(u) })); F._saving = false; F._addColor = false;
  openSheet(p ? 'Modifier l’article' : 'Nouvel article', formHtml(), `<button class="btn ghost" style="flex:1" data-act="closesheet">Annuler</button><button class="btn" style="flex:2" id="saveBtn" data-act="saveprod">${ic('ok')} Enregistrer</button>`);
}
const chipSet = (kind, all, sel, addLabel) => `<div class="opts" data-set="${kind}">${[...all, ...sel.filter(x => !all.includes(x))].map(v => `<button type="button" class="${sel.includes(v) ? 'on' : ''}" data-opt="${kind}" data-v="${esc(v)}">${esc(v)}</button>`).join('')}<button type="button" class="add" data-addopt="${kind}">+ ${addLabel}</button></div><div class="inl" id="add-${kind}" hidden><input class="input" placeholder="${addLabel}" maxlength="30" aria-label="${addLabel}"><button type="button" class="btn sm" data-okopt="${kind}">Ajouter</button></div>`;
function formHtml() {
  const f = F, hasT = f.tailles.length, hasL = f.longueurs.length;
  const colors = [...PRESET_COLORS.map(([nom, hex]) => ({ nom, hex })), ...f.couleurs.filter(c => !PRESET_COLORS.some(([n]) => n === c.nom))];
  return `<div id="form">
    <div class="fgroup"><span class="lab">Photos</span>
      <div class="photos" id="photos">${photosHtml()}</div>
      <div class="pbtns"><button type="button" class="btn ghost sm" style="width:100%" data-act="pickgal">${ic('img')} Galerie</button><button type="button" class="btn ghost sm" style="width:100%" data-act="pickcam">${ic('cam')} Appareil photo</button></div>
      <input type="file" id="fileGal" accept="image/*" multiple hidden><input type="file" id="fileCam" accept="image/*" capture="environment" hidden>
      <small>La première photo est celle qu’on voit en premier sur le site.</small></div>
    <div class="fgroup"><label for="f-nom">Nom de l’article</label><input class="input" id="f-nom" maxlength="120" value="${esc(f.nom)}" placeholder="Ex. Robe longue rose" autocomplete="off"></div>
    <div class="fgroup"><span class="lab">Catégorie</span><div class="opts">${CATS.map(c => `<button type="button" class="${f.categorie === c.id ? 'on' : ''}" data-cat="${c.id}">${c.nom}</button>`).join('')}</div></div>
    <div class="fgroup"><label for="f-prix">Prix (en GNF)</label><input class="input" id="f-prix" inputmode="numeric" pattern="[0-9]*" value="${f.prix || ''}" placeholder="Ex. 150000"><small>Laissez vide si le prix se discute sur WhatsApp.</small></div>
    <div class="fgroup"><span class="lab">Couleurs</span>
      <div class="sw" id="swatches">${colors.map(c => `<button type="button" class="${f.couleurs.some(x => x.nom === c.nom) ? 'on' : ''}" data-color="${esc(c.nom)}" data-hex="${esc(c.hex)}"><i style="background:${esc(c.hex)}"></i>${esc(c.nom)}</button>`).join('')}<button type="button" data-act="addcolor"><i style="background:#fff;display:grid;place-items:center;color:var(--magenta);font-size:30px">+</i>Autre</button></div>
      <div class="inl" id="addColor" hidden><input class="input" id="c-nom" placeholder="Nom de la couleur" maxlength="40"><input type="color" id="c-hex" value="#EE6FA0" aria-label="Choisir la couleur"><button type="button" class="btn sm" data-act="okcolor">Ajouter</button></div>
      <small>Touchez les couleurs disponibles.</small></div>
    <details class="more" id="d-tailles" ${hasT || f.categorie === 'robes' ? 'open' : ''}><summary>Tailles (robes, vêtements)</summary>${chipSet('tailles', PRESET_SIZES, f.tailles, 'Autre taille')}</details>
    <details class="more" id="d-longueurs" ${hasL || f.categorie === 'perruques' ? 'open' : ''}><summary>Longueurs (perruques)</summary>${chipSet('longueurs', PRESET_LEN, f.longueurs, 'Autre longueur')}</details>
    <div class="fgroup"><label for="f-desc">Description (facultatif)</label><textarea class="input" id="f-desc" maxlength="1000" placeholder="Quelques mots sur l’article">${esc(f.description)}</textarea></div>
    <div class="fgroup checks"><label><input type="checkbox" id="f-new" ${f.nouveaute ? 'checked' : ''}> Nouveauté ✨ <small style="margin:0">(badge « Nouveau »)</small></label>
      <label><input type="checkbox" id="f-soon" ${f.arrivage ? 'checked' : ''}> Prochain arrivage ⏳ <small style="margin:0">(les clientes peuvent le réserver)</small></label></div></div>`;
}
function photosHtml() {
  return F._photos.map((ph, i) => `<div class="ph"><img src="${esc(ph.preview)}" alt="Photo ${i + 1}" ${ph.fallback ? `onerror="this.onerror=null;this.src='${esc(ph.fallback)}'"` : ''}>
    ${ph.state === 'up' ? '<div class="st">Envoi…</div>' : ph.state === 'err' ? `<button type="button" class="st bad" data-retryph="${i}">Échec<br>Réessayer</button>` : ''}
    <button type="button" class="x" data-rmph="${i}" aria-label="Retirer cette photo">×</button>
    ${i === 0 ? '<span class="main">Principale</span>' : `<button type="button" class="mk" data-mainph="${i}">★ Principale</button>`}</div>`).join('');
}
const refreshPhotos = () => { const el = $('#photos'); if (el) el.innerHTML = photosHtml(); };

/* compression des photos dans le navigateur (WebP, 900 px max) */
async function decode(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (e) { return await new Promise((ok, ko) => { const u = URL.createObjectURL(file); const im = new Image(); im.onload = () => { ok(im); }; im.onerror = () => ko(new Error('Photo illisible')); im.src = u; }); }
}
const toBlob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));
async function shrink(img, max, q, qj = 0.85) {
  const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight; const k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  let b = await toBlob(c, 'image/webp', q);
  if (!b || b.type !== 'image/webp') b = await toBlob(c, 'image/jpeg', qj); // repli si le navigateur ne sait pas faire du WebP
  return b;
}
async function sendBlob(blob, query = '') {
  let last;
  for (let t = 0; t < 3; t++) {
    try { return await api('POST', '/api/upload' + query, blob, { raw: true, headers: { 'content-type': blob.type } }); }
    catch (e) { last = e; if (e.auth || (e.status && e.status < 500)) throw e; await new Promise(r => setTimeout(r, 800 * (t + 1))); }
  }
  throw last;
}
async function uploadPhoto(ph) {
  ph.state = 'up'; refreshPhotos();
  try {
    if (!ph.main) { const img = await decode(ph.file); ph.small = Math.max(img.width || img.naturalWidth, img.height || img.naturalHeight) < 900; ph.main = await shrink(img, 1600, 0.9, 0.92); ph.thumb = await shrink(img, 600, 0.82, 0.85); if (img.close) img.close(); }
    const r = await sendBlob(ph.main);
    ph.url = r.url; ph.state = 'ok'; if (ph.small) toast('Cette photo est assez petite : elle risque d’être un peu floue. Une photo plus grande sera plus nette.', true);
    try { await sendBlob(ph.thumb, '?thumbOf=' + r.id); } catch (e) { /* la miniature est facultative */ }
  } catch (e) { ph.state = 'err'; ph.error = e.message; if (!e.auth) toast(e.message && e.message !== 'Photo illisible' ? e.message : 'Cette photo n’a pas pu être envoyée. Touchez « Réessayer ».', true); }
  refreshPhotos();
}
async function addFiles(files) {
  const room = 10 - F._photos.length; if (files.length > room) toast('10 photos au maximum par article', true);
  for (const f of [...files].slice(0, Math.max(0, room))) {
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)) { toast('Ce fichier n’est pas une photo', true); continue; }
    const ph = { file: f, state: 'up', preview: URL.createObjectURL(f), fallback: '' }; F._photos.push(ph);
  }
  refreshPhotos();
  for (const ph of F._photos) if (ph.state === 'up' && ph.file && !ph.started) { ph.started = true; await uploadPhoto(ph); }
}

function readForm() {
  F.nom = $('#f-nom').value.trim(); F.prix = $('#f-prix').value.replace(/\s/g, '').trim(); F.description = $('#f-desc').value.trim();
  F.nouveaute = $('#f-new').checked; F.arrivage = $('#f-soon').checked;
}
async function saveProduct() {
  if (F._saving) return; readForm();
  if (F._photos.some(p => p.state === 'up')) { toast('Patientez, les photos s’envoient…', true); return; }
  if (F._photos.some(p => p.state === 'err')) { toast('Une photo n’a pas pu être envoyée : réessayez-la ou retirez-la', true); return; }
  if (!F._photos.length) { toast('Ajoutez au moins une photo', true); return; }
  if (!F.nom) { toast('Il manque le nom de l’article', true); $('#f-nom').focus(); return; }
  if (!F.categorie) { toast('Choisissez une catégorie', true); return; }
  const prix = F.prix === '' ? 0 : Number(F.prix);
  if (!Number.isInteger(prix) || prix < 0) { toast('Le prix doit contenir des chiffres seulement', true); $('#f-prix').focus(); return; }
  const payload = { nom: F.nom, categorie: F.categorie, prix, description: F.description, couleurs: F.couleurs, tailles: F.tailles, longueurs: F.longueurs, photos: F._photos.map(p => p.url), nouveaute: F.nouveaute, arrivage: F.arrivage, epuise: !!F.epuise };
  F._saving = true; const btn = $('#saveBtn'); btn.disabled = true;
  try {
    const d = F._id ? await api('PUT', '/api/products', { id: F._id, ...payload }) : await api('POST', '/api/products', payload);
    upsert(d.produit); const wasNew = !F._id; F = null; closeSheet(); if (S.tab === 'products') { S.pq = ''; renderProducts(); } saved(wasNew ? 'Article ajouté' : 'Article modifié');
  } catch (e) { F._saving = false; btn.disabled = false; failSave(e); }
}

/* ---------- MA BOUTIQUE ---------- */
function showShop() {
  const sh = S.shop || {};
  openSheet('Ma boutique', `<div class="stack">
    <div class="fgroup"><label for="s-wa">Numéro WhatsApp pour les commandes</label><input class="input" id="s-wa" type="tel" inputmode="tel" maxlength="24" value="${esc(sh.whatsapp || DEFAULT_WA)}" placeholder="224663153378" autocomplete="off"><small>Avec l’indicatif du pays (224 pour la Guinée), sans le +. Tous les boutons « Commander », le panier, la page Contact et le bouton « Appeler » utilisent ce numéro.</small></div>
    <p class="hint" style="margin:0">Les informations ci-dessous apparaissent sur la page « Contact » du site. Elles sont facultatives.</p>
    <div class="fgroup"><label for="s-adr">Adresse ou quartier</label><input class="input" id="s-adr" maxlength="200" value="${esc(sh.adresse || '')}" placeholder="Ex. Kipé, Ratoma, Conakry" autocomplete="off"></div>
    <div class="card"><div class="lab" style="font-weight:700;margin-bottom:6px">Position sur la carte</div>
      <button class="btn" data-act="geo" id="geoBtn">📍 Utiliser ma position actuelle</button>
      <p class="hint">Faites-le quand vous êtes dans la boutique. La carte du site sera alors précise.</p>
      <div class="grid2"><div class="fgroup" style="margin:0"><label for="s-lat">Latitude</label><input class="input" id="s-lat" inputmode="decimal" value="${sh.lat == null ? '' : sh.lat}" placeholder="9.6412"></div>
      <div class="fgroup" style="margin:0"><label for="s-lng">Longitude</label><input class="input" id="s-lng" inputmode="decimal" value="${sh.lng == null ? '' : sh.lng}" placeholder="-13.5784"></div></div></div>
    <div class="fgroup"><label for="s-maps">Lien Google Maps (facultatif)</label><input class="input" id="s-maps" type="url" inputmode="url" maxlength="500" value="${esc(sh.maps || '')}" placeholder="https://maps.app.goo.gl/…" autocapitalize="none" autocorrect="off"><small>Dans Google Maps : touchez votre lieu, puis « Partager », puis copiez le lien.</small></div>
    <div class="fgroup"><label for="s-hor">Horaires (facultatif)</label><textarea class="input" id="s-hor" maxlength="800" placeholder="Lundi – Samedi : 9h – 19h&#10;Dimanche : fermé">${esc((sh.horaires || []).join('\n'))}</textarea><small>Une ligne par jour ou par période. Laissez vide pour ne pas afficher d’horaires.</small></div></div>`,
    `<button class="btn ghost" style="flex:1" data-act="closesheet">Annuler</button><button class="btn" style="flex:2" id="shopSave" data-act="saveshop">${ic('ok')} Enregistrer</button>`);
}
function useMyPosition(btn) {
  if (!navigator.geolocation) { toast('Votre téléphone ne permet pas de trouver la position. Tapez les coordonnées à la main.', true); return; }
  const old = btn.innerHTML; btn.disabled = true; btn.textContent = 'Recherche de votre position…';
  navigator.geolocation.getCurrentPosition(p => {
    $('#s-lat').value = p.coords.latitude.toFixed(6); $('#s-lng').value = p.coords.longitude.toFixed(6);
    btn.disabled = false; btn.innerHTML = old; toast('Position trouvée ✓ Pensez à enregistrer');
  }, err => {
    btn.disabled = false; btn.innerHTML = old;
    toast(err && err.code === 1 ? 'Position refusée. Autorisez la localisation pour ce site dans les réglages du navigateur.' : 'Impossible de trouver votre position. Essayez dehors ou réessayez dans un instant.', true);
  }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
}
async function saveShop() {
  const body = { whatsapp: $('#s-wa').value.trim(), adresse: $('#s-adr').value.trim(), maps: $('#s-maps').value.trim(), lat: $('#s-lat').value.trim(), lng: $('#s-lng').value.trim(), horaires: $('#s-hor').value };
  const btn = $('#shopSave'); btn.disabled = true;
  try { const d = await api('PUT', '/api/shop', body); S.shop = d.shop; closeSheet(); if (S.tab === 'home') rerender(); saved('Infos de la boutique'); }
  catch (e) { btn.disabled = false; failSave(e); }
}

/* ---------- CLIENTES ---------- */
function customers() {
  const map = new Map();
  S.orders.filter(counted).filter(o => o.nom || o.tel).forEach(o => {
    const key = waPhone(o.tel) || 'n:' + norm(o.nom);
    const c = map.get(key) || { nom: o.nom, tel: o.tel, quartier: o.quartier, n: 0, total: 0, last: '' };
    c.n++; c.total += o.total || 0;
    if (o.createdAt > c.last) { c.last = o.createdAt; c.nom = o.nom; c.quartier = o.quartier; if (o.tel) c.tel = o.tel; }
    map.set(key, c);
  });
  return [...map.values()].sort((a, b) => b.total - a.total || b.n - a.n || b.last.localeCompare(a.last));
}
function renderClients() {
  const all = customers();
  $('#screen').innerHTML = `<div class="sumline"><b>${all.length} cliente${all.length > 1 ? 's' : ''}</b><button class="btn ghost sm" data-act="export" ${all.length ? '' : 'disabled'}>${ic('download')} Exporter</button></div>
    <div class="search">${ic('search')}<input class="input" id="cq" type="search" placeholder="Chercher une cliente…" value="${esc(S.cq)}" autocomplete="off" aria-label="Chercher une cliente"></div>
    <p class="hint" style="margin:0 2px 12px">Triées par meilleures clientes. Les commandes annulées ne sont pas comptées.</p>
    <div class="list grid3" id="clist"></div>`;
  fillClients();
}
function fillClients() {
  const q = norm(S.cq).trim(); const all = customers();
  const list = all.filter(c => !q || norm(c.nom + ' ' + c.tel + ' ' + c.quartier).includes(q));
  $('#clist').innerHTML = list.length ? list.map(c => `<div class="row"><div class="main"><b>${all.indexOf(c) < 3 && c.total > 0 ? '👑 ' : ''}${esc(c.nom)}</b>
      <span>${esc(c.tel || 'Pas de numéro')} · ${esc(c.quartier)}</span>
      <span>${c.n} commande${c.n > 1 ? 's' : ''} · <b style="display:inline;font-size:inherit;color:var(--magenta)">${fmt(c.total)} GNF</b></span>
      <span>Dernière : ${dateLabel(c.last)}</span></div>
      ${waPhone(c.tel) ? `<a class="wabtn" target="_blank" rel="noopener" href="${esc(waLink(c.tel, `Bonjour ${c.nom.split(' ')[0]} 💖, c’est ${SHOP}.`))}" aria-label="Écrire à ${esc(c.nom)} sur WhatsApp">${ic('wa')}</a>` : ''}</div>`).join('')
    : `<div class="empty" style="grid-column:1/-1"><b>${all.length ? 'Aucune cliente trouvée' : 'Pas encore de cliente'}</b>${all.length ? 'Essayez un autre nom.' : 'Elles apparaissent ici dès la première commande.'}</div>`;
}
function exportCsv() {
  const all = customers(); const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
  const d = iso => { const x = new Date(iso); return `${two(x.getDate())}/${two(x.getMonth() + 1)}/${x.getFullYear()}`; };
  const rows = [['Nom', 'Téléphone', 'Quartier', 'Nombre de commandes', 'Total dépensé (GNF)', 'Dernière commande'], ...all.map(c => [c.nom, c.tel, c.quartier, c.n, c.total, d(c.last)])];
  const csv = '\ufeff' + rows.map(r => r.map(q).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `clientes-${TODAY()}.csv` }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('Fichier des clientes téléchargé ✓');
}

/* ---------- fenêtres ---------- */
let sheetOpen = false;
function openSheet(title, body, foot) {
  const s = $('#sheet'); s.hidden = false;
  s.innerHTML = `<div class="bg2"></div><div class="shead"><h2>${esc(title)}</h2><button class="close" data-act="closesheet">${ic('x')} Fermer</button></div><div class="sbody" id="sbody">${body}</div>${foot ? `<div class="sfoot">${foot}</div>` : ''}`;
  document.body.classList.add('lock', 'sheeted');
  if (!sheetOpen) { try { history.pushState({ sheet: 1 }, ''); } catch (e) { /* ok */ } }
  sheetOpen = true;
}
function hideSheet() { sheetOpen = false; const s = $('#sheet'); s.hidden = true; s.innerHTML = ''; document.body.classList.remove('lock', 'sheeted'); }
function closeSheet() { if (!sheetOpen) return; if (history.state && history.state.sheet) history.back(); else hideSheet(); }
function closeAllOverlays() { hideSheet(); const d = $('#dialog'); d.hidden = true; d.innerHTML = ''; }
addEventListener('popstate', () => { if (sheetOpen) { hideSheet(); F = null; } });

/* ---------- événements ---------- */
document.addEventListener('submit', e => { if (e.target.id === 'loginForm') { e.preventDefault(); doLogin(e.target); } });
document.addEventListener('input', e => {
  if (e.target.id === 'pq') { S.pq = e.target.value; fillProducts(); }
  if (e.target.id === 'cq') { S.cq = e.target.value; fillClients(); }
});
document.addEventListener('keydown', e => {
  if (e.target.id === 'pinput') { if (e.key === 'Enter') { e.preventDefault(); savePrice(S.editPrice); } if (e.key === 'Escape') { S.editPrice = null; fillProducts(); } }
  if ((e.target.id === 'c-nom') && e.key === 'Enter') { e.preventDefault(); okColor(); }
  if (e.target.closest && e.target.closest('.inl') && e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'color') { e.preventDefault(); const b = $('[data-okopt]', e.target.closest('.inl')); b && b.click(); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'fileGal' || e.target.id === 'fileCam') { const fl = [...e.target.files]; e.target.value = ''; if (fl.length) addFiles(fl); }
});
function okColor() {
  const nom = $('#c-nom').value.trim(), hex = $('#c-hex').value;
  if (!nom) { toast('Donnez un nom à la couleur', true); return; }
  if (!F.couleurs.some(c => c.nom.toLowerCase() === nom.toLowerCase())) F.couleurs.push({ nom, hex });
  readForm(); $('#sbody').innerHTML = formHtml(); toast('Couleur ajoutée ✓');
}
document.addEventListener('click', async e => {
  const t = e.target.closest('button,a,[data-go]'); if (!t) return;
  const d = t.dataset;
  if (d.tab) { show(d.tab); return; }
  if (d.go) { if (d.filter) S.ordFilter = d.filter; show(d.go); return; }
  if (d.ofilter) { S.ordFilter = d.ofilter; rerender(); return; }
  if (d.tfilter) { S.typeFilter = d.tfilter; rerender(); return; }
  if (d.order) { showOrder(d.order); return; }
  if (d.setstatus) { setStatus(d.id, d.setstatus); return; }
  if (d.delorder) { delOrder(d.delorder); return; }
  if (d.pcat) { S.pcat = d.pcat; renderProducts(); return; }
  if (d.editprice) { S.editPrice = d.editprice; fillProducts(); return; }
  if (d.cancelprice !== undefined) { S.editPrice = null; fillProducts(); return; }
  if (d.saveprice) { savePrice(d.saveprice); return; }
  if (d.toggle) { toggleStock(d.toggle); return; }
  if (d.editprod) { showForm(d.editprod); return; }
  if (d.delprod) { delProduct(d.delprod); return; }
  if (d.cat && F) { readForm(); F.categorie = d.cat; $$('[data-cat]').forEach(b => b.classList.toggle('on', b === t)); const dd = $(d.cat === 'robes' ? '#d-tailles' : d.cat === 'perruques' ? '#d-longueurs' : '#none'); if (dd) dd.open = true; return; }
  if (d.color && F) { const i = F.couleurs.findIndex(c => c.nom === d.color); if (i >= 0) F.couleurs.splice(i, 1); else F.couleurs.push({ nom: d.color, hex: d.hex }); t.classList.toggle('on'); return; }
  if (d.opt && F) { const arr = F[d.opt], v = d.v, i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); t.classList.toggle('on'); return; }
  if (d.addopt) { const box = $('#add-' + d.addopt); box.hidden = !box.hidden; if (!box.hidden) $('input', box).focus(); return; }
  if (d.okopt && F) { const box = $('#add-' + d.okopt); const inp = $('input', box); let v = inp.value.trim().slice(0, 30); if (!v) { toast('Écrivez d’abord le texte à ajouter', true); return; }
    if (d.okopt === 'longueurs' && /^\d+$/.test(v)) v += ' pouces'; if (!F[d.okopt].includes(v)) F[d.okopt].push(v); readForm(); const open = $$('details.more').map(x => x.open); $('#sbody').innerHTML = formHtml(); $$('details.more').forEach((x, i) => x.open = open[i] || x.open); return; }
  if (d.rmph !== undefined && F) { F._photos.splice(+d.rmph, 1); refreshPhotos(); return; }
  if (d.mainph !== undefined && F) { const [p] = F._photos.splice(+d.mainph, 1); F._photos.unshift(p); refreshPhotos(); return; }
  if (d.retryph !== undefined && F) { const ph = F._photos[+d.retryph]; if (ph) { if (ph.file || ph.main) uploadPhoto(ph); else { F._photos.splice(+d.retryph, 1); refreshPhotos(); } } return; }
  switch (d.act) {
    case 'eye': { const i = $('#pwd'); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; t.textContent = show ? 'Cacher' : 'Voir'; i.focus(); break; }
    case 'retry': start(); break;
    case 'install': AMInstall.open(); break;
    case 'shop': showShop(); break;
    case 'geo': useMyPosition(t); break;
    case 'saveshop': saveShop(); break;
    case 'refresh': { t.disabled = true; try { await loadAll(); show(S.tab); toast('Liste mise à jour ✓'); } catch (er) { fail(er); } t.disabled = false; break; }
    case 'logout': { if (await confirmBox({ title: 'Se déconnecter ?', text: 'Vous devrez retaper votre mot de passe pour revenir.', yes: 'Oui, me déconnecter', no: 'Rester connectée', danger: false })) { try { await api('POST', '/api/logout', {}); } catch (er) { /* ok */ } showLogin(); } break; }
    case 'addprod': showForm(null); break;
    case 'closesheet': F = null; closeSheet(); break;
    case 'saveprod': saveProduct(); break;
    case 'pickgal': $('#fileGal').click(); break;
    case 'pickcam': $('#fileCam').click(); break;
    case 'addcolor': { const b = $('#addColor'); b.hidden = !b.hidden; if (!b.hidden) $('#c-nom').focus(); break; }
    case 'okcolor': okColor(); break;
    case 'export': exportCsv(); break;
  }
});
document.addEventListener('click', e => { const b = $('#chart') && e.target.closest('#chart i'); if (!b) return; $$('#chart i').forEach(x => x.classList.toggle('sel', x === b)); $('#chartInfo').textContent = `${shortDay(b.dataset.day)} : ${+b.dataset.v ? fmt(+b.dataset.v) + ' GNF' : 'aucune vente'}`; });

// Actualisation douce : nouvelles commandes toutes les 60 s quand la page est ouverte.
setInterval(async () => {
  if (!S.loaded || document.hidden || sheetOpen || S.editPrice || S.tab === 'products') return;
  try { await loadOrders(); await loadVisits(); show(S.tab); } catch (e) { /* silencieux */ }
}, 60000);

/* ---------- démarrage ---------- */
// Service worker et mises à jour : voir /js/update.js
if (window.AMInstall) AMInstall.init({ banner: false, name: 'AM Gestion', icon: '/icons/gestion-192.png' });
(async () => {
  try { const me = await api('GET', '/api/me'); if (me.admin) { try { localStorage.setItem('amcs_admin', '1'); } catch (e) { /* ok */ } start(); } else showLogin(me.configured === false ? 'L’espace de gestion n’est pas encore activé sur ce site.' : ''); }
  catch (e) { showLogin(e.offline ? e.message : ''); }
})();
})();
