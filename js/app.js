/* AM Cosmetics&Shop — application (vanilla JS) */
(() => {
'use strict';
const CFG = Object.assign({WHATSAPP:'224663153378',PIXEL_ID:'',SHOP_NAME:'AM Cosmetics&Shop'}, window.AMCONFIG||{});
const $ = (s,r=document) => r.querySelector(s);
const $$ = (s,r=document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CATS = [
  {id:'perruques',nom:'Perruques',img:'perruque-lisse-miel-frange'},
  {id:'robes',nom:'Robes',img:'robe-rose-drapee'},
  {id:'beaute',nom:'Beauté',img:'gummies-bbl'},
  {id:'accessoires',nom:'Accessoires',img:'ecouteurs-sans-fil'}
];
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const fmtWa = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const IMGW = {"creme-anti-taches":235,"ecouteurs-sans-fil":900,"gummies-bbl":558,"perruque-afro-cuivree":900,"perruque-boucles-caramel":900,"perruque-kinky-noire":900,"perruque-lisse-miel-frange":900,"perruque-lisse-noire-longue":620,"perruque-ondulee-miel":900,"perruque-ondulee-noir-chatain":900,"robe-bordeaux-decollete":820,"robe-imprimee-tropicale":607,"robe-imprimee-violette":311,"robe-noire-col-montant":588,"robe-peche-epaules":687,"robe-rose-drapee":778,"robe-rose-halter":588,"robe-rose-manches-bouffantes":494,"robe-rouge-carmin":494,"robe-sirene-bustier-rose":494,"robe-sirene-bustier-rouge":494,"robe-sirene-dentelle-chocolat":494,"robe-sirene-dentelle-collage":492,"robe-verte-voile":494,"robe-voile-creme":298,"robe-voile-marron":272,"robe-voile-noire-2":266,"robe-voile-noire":298,"robe-voile-rouge-2":272,"robe-voile-rouge":266};
const photoW = u => { const m=/images\/produits\/([a-z0-9-]+)\.webp$/.exec(u); return m?(IMGW[m[1]]||900):1600; };
const srcsetOf = u => { const blob = u.indexOf('/api/img/')===0, tw = blob?600:400, mw = photoW(u); if(mw<=tw+80) return '';
  const mid = !blob && mw>700 ? `${u.replace(/\.webp$/,'-m.webp')} 600w, ` : '';   // variante 600 px pour les écrans Retina des cartes
  return `${thumb(u)} ${tw}w, ${mid}${u} ${mw}w`; };
const thumb = p => p.replace(/\.(webp|jpg|png)$/,'-t.$1');
const norm = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const store = {
  get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
};

let P = [];           // produits
let SHOP = {adresse:'',maps:'',lat:null,lng:null,horaires:[],whatsapp:''};   // infos boutique (Contact + numéro WhatsApp des commandes)
let cart = store.get('amcs_cart_v1',[]);
let profile = store.get('amcs_profile_v1',{nom:'',tel:'',quartier:''});
const view = $('#view');
const byId = id => P.find(p=>p.id===id);
const priceHtml = p => p.prix>0 ? `<span class="price">${fmt(p.prix)} GNF</span>` : `<span class="price ask">Prix sur WhatsApp</span>`;

/* ---------- Meta Pixel + UTM ---------- */
if(CFG.PIXEL_ID){
  try{!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq('init',CFG.PIXEL_ID);fbq('track','PageView');}catch(e){}
}
const px = (ev,data,custom) => { try{ if(window.fbq) custom?fbq('trackCustom',ev,data):fbq('track',ev,data); }catch(e){} };
(function captureUtm(){
  try{
    const q = new URLSearchParams(location.search), o = {};
    ['utm_source','utm_medium','utm_campaign','utm_content'].forEach(k=>{ if(q.get(k)) o[k]=q.get(k); });
    if(!o.utm_source && q.get('fbclid')) o.utm_source='facebook';
    if(Object.keys(o).length) store.set('amcs_utm',o);
  }catch(e){}
})();
const sourceLabel = () => { const o = store.get('amcs_utm',null); if(!o) return ''; return [o.utm_source,o.utm_medium,o.utm_campaign].filter(Boolean).join(' / '); };

/* ---------- WhatsApp ---------- */
// Numéro des commandes : celui réglé dans /gestion (« Ma boutique »), sinon celui de config.js.
const waNum = () => /^[1-9][0-9]{7,14}$/.test(String(SHOP.whatsapp||'')) ? String(SHOP.whatsapp) : String(CFG.WHATSAPP);
const telHref = () => 'tel:+'+waNum();
const phoneShow = () => { const d = waNum(); return d.length===12 && d.startsWith('224') ? `+224 ${d.slice(3,6)} ${d.slice(6,8)} ${d.slice(8,10)} ${d.slice(10)}` : '+'+d.replace(/(\d{3})(?=\d)/g,'$1 '); };
const shopAddr = () => SHOP.adresse || 'Conakry, Guinée';
const hasCoords = () => typeof SHOP.lat==='number' && typeof SHOP.lng==='number';
const mapEmbed = () => hasCoords() ? `https://maps.google.com/maps?q=${SHOP.lat},${SHOP.lng}&z=16&output=embed` : `https://maps.google.com/maps?q=${encodeURIComponent(shopAddr()+(SHOP.adresse&&!/conakry/i.test(SHOP.adresse)?', Conakry':''))}&z=${SHOP.adresse?15:12}&output=embed`;
const mapDir = () => hasCoords() ? `https://www.google.com/maps/dir/?api=1&destination=${SHOP.lat},${SHOP.lng}` : (SHOP.maps || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(shopAddr()+(SHOP.adresse&&!/conakry/i.test(SHOP.adresse)?', Conakry':''))}`);
const waUrl = txt => `https://wa.me/${waNum()}?text=${encodeURIComponent(txt)}`;
const withSource = txt => { const s = sourceLabel(); return s ? `${txt}\n\n📣 Source : ${s}` : txt; };
function setWaLinks(){ $$('[data-wa="hello"]').forEach(a=>a.href = waUrl(withSource(`Bonjour ${CFG.SHOP_NAME} 💖\nJe souhaite avoir des informations sur vos produits.`))); }

/* ---------- Panier ---------- */
const saveCart = () => store.set('amcs_cart_v1',cart);
const cartCount = () => cart.reduce((n,i)=>n+i.qty,0);
function updateCount(bump){
  const n = cartCount();
  $$('[data-count]').forEach(el=>{ el.textContent = n>99?'99+':n; el.classList.toggle('zero',n===0);
    if(bump && !RM){ el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } });
}
const itemKey = (id,c,s) => [id,c||'',s||''].join('|');
function addToCart(p,opts,qty){
  const k = itemKey(p.id,opts.color,opts.size);
  const ex = cart.find(i=>i.key===k);
  if(ex) ex.qty = Math.min(99,ex.qty+qty); else cart.push({key:k,id:p.id,color:opts.color||'',size:opts.size||'',qty});
  saveCart(); updateCount(true);
  px('AddToCart',{content_ids:[p.id],content_name:p.nom,content_type:'product',value:p.prix*qty,currency:'GNF',num_items:qty});
}
const cartLines = () => cart.map(i=>({i,p:byId(i.id)})).filter(x=>x.p);
const cartTotal = () => { let t=0,ask=0; cartLines().forEach(({i,p})=>{ if(p.prix>0) t+=p.prix*i.qty; else ask++; }); return {t,ask}; };

/* ---------- Petits utilitaires UI ---------- */
let toastT;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),2400); }
function flyToCart(fromEl){
  if(RM||!fromEl||!fromEl.animate) return;
  const tgt = $$('[data-tab="3"] .ico, .nav-cart').find(e=>e.offsetParent!==null); if(!tgt) return;
  const a = fromEl.getBoundingClientRect(), b = tgt.getBoundingClientRect();
  const el = document.createElement('div'); el.className='fly'; document.body.appendChild(el);
  const x0=a.left+a.width/2, y0=a.top+a.height/2, x1=b.left+b.width/2, y1=b.top+b.height/2;
  const an = el.animate([
    {transform:`translate(${x0}px,${y0}px) scale(1)`,opacity:1},
    {transform:`translate(${(x0+x1)/2}px,${Math.min(y0,y1)-90}px) scale(1.15)`,opacity:1,offset:.45},
    {transform:`translate(${x1}px,${y1}px) scale(.35)`,opacity:.5}
  ],{duration:780,easing:'cubic-bezier(.45,.05,.55,.95)'});
  an.onfinish = () => { el.remove(); };
}
// Cadre 4/5 : on garde la photo entière dès que le format s'en éloigne trop (paysage, très haute, carrée…).
const needsContain = r => r<0.68||r>0.95;
function imgLoaded(img){
  const ph = img.parentNode; ph.classList.add('ld');
  if(img.naturalWidth && needsContain(img.naturalWidth/img.naturalHeight)) img.classList.add('contain');
}
window.IMGL = imgLoaded;
window.BUBL = img => { if(img.naturalWidth/img.naturalHeight>1.05) img.classList.add('wide'); };
function hydrateImgs(root){ $$('.ph img',root).forEach(i=>{ if(i.complete && i.naturalWidth) imgLoaded(i); }); $$('.ci img',root).forEach(i=>{ const f=()=>{ if(needsContain(i.naturalWidth/i.naturalHeight)) i.classList.add('contain'); }; i.complete?f():i.addEventListener('load',f); }); }
const imgTag = (src,alt,eager,full,sizes) => { const ss = full?srcsetOf(full):''; return `<img src="${esc(src)}" ${ss?`srcset="${esc(ss)}" sizes="${esc(sizes||'100vw')}"`:''} alt="${esc(alt)}" ${eager?'fetchpriority="high"':'loading="lazy"'} decoding="async" onload="IMGL(this)" onerror="this.parentNode.classList.add('ld')">`; };
const CARD_SIZES = '(min-width:900px) 25vw,(min-width:600px) 33vw,48vw';

/* ---------- Cartes ---------- */
const WA_ICO = '<svg class="wa-i"><use href="#i-wa"/></svg>';
function card(p,i,opts={}){  // opts.eager : image visible dès le chargement (chargée en priorité)
  const soon = p.arrivage, id = esc(p.id);
  const act = p.epuise ? `<button class="btn order" type="button" disabled>Épuisé</button>`
    : soon ? `<button class="btn btn-wa order" data-act="reserve" data-id="${id}" type="button">${WA_ICO}Réserver</button>`
    : `<button class="btn btn-wa order" data-act="order" data-id="${id}" type="button" aria-label="Commander ${esc(p.nom)} sur WhatsApp">${WA_ICO}Commander</button>`;
  return `<div class="card reveal ${soon?'soon':''}" style="--i:${i%6}" data-tilt>
    <span class="ring"></span>
    <div class="card-in">
      <a class="card-link" href="#/produit/${id}">
      <div class="ph skel ${p.epuise?'sold':''}">${imgTag(thumb(p.photos[0]),p.nom,!!opts.eager,p.photos[0],CARD_SIZES)}${p.epuise?'<span class="badge out">Épuisé</span>':(soon?'<span class="badge soon">Bientôt</span>':(p.nouveaute?'<span class="badge">Nouveau</span>':''))}</div>
      <div class="meta"><h3>${esc(p.nom)}</h3>${priceHtml(p)}</div></a>
      ${act}
    </div></div>`;
}
const gridHtml = (list) => list.length ? `<div class="grid">${list.map((p,i)=>card(p,i,{eager:i<4})).join('')}</div>` : '';

/* ---------- Pages ---------- */
const pages = {
  home(){
    const shop = P.filter(p=>!p.arrivage);
    const news = shop.filter(p=>p.nouveaute);
    const soon = P.filter(p=>p.arrivage);
    return `
    <section class="hero glass reveal"><div class="sparkles" id="sparkles"></div>
      <div class="hero-logo"><img src="/assets/logo-300.webp" srcset="/assets/logo-150.webp 150w,/assets/logo-300.webp 300w,/assets/logo-450.webp 450w,/assets/logo-570.webp 570w" sizes="(min-width:900px) 190px,150px" alt="AM Cosmetics&Shop" width="150" height="150" fetchpriority="high" decoding="async"></div>
      <p class="kicker">Boutique en ligne · Conakry</p>
      <h1 class="gold-text">AM Cosmetics&amp;Shop</h1>
      <p class="slogan">Beauté • Soin • Confiance</p>
      <a class="btn btn-glow" href="#/categories">Découvrir la boutique</a>
    </section>
    <section class="sec"><div class="sec-h reveal"><h2>Nos univers</h2></div>
      <div class="bubbles">${CATS.map((c,i)=>`<a class="bubble reveal" style="--i:${i}" href="#/categories/${c.id}"><span class="rg"><span><img src="images/produits/${c.img}-t.webp" srcset="images/produits/${c.img}-b.webp 240w,images/produits/${c.img}-t.webp 400w" sizes="(min-width:600px) 120px,23vw" alt="${c.nom}" width="100" height="100" ${i<2?'fetchpriority="high"':'loading="lazy"'} decoding="async" onload="BUBL(this)"></span></span>${c.nom}</a>`).join('')}</div>
    </section>
    ${news.length?`<section class="sec"><div class="sec-h reveal"><h2 class="gold-text">Nouveautés</h2><a href="#/categories">Tout voir</a></div>
      <div class="rail">${news.map((p,i)=>card(p,i,{eager:i<2})).join('')}</div></section>`:''}
    ${soon.length?`<section class="sec"><div class="sec-h reveal"><h2>Prochain arrivage</h2><a href="#/arrivage">Voir tout</a></div>
      <div class="teaser glass reveal"><b>Réservez avant l'arrivée ✨</b><p class="lead">Une avance par Orange Money confirme votre réservation.</p></div>
      <div class="rail">${soon.map((p,i)=>card(p,i)).join('')}</div></section>`:''}
    <section class="sec"><div class="trust">
      <div class="glass reveal" style="--i:0"><svg><use href="#i-truck"/></svg><span>Livraison à Conakry<small>Chez vous, en toute simplicité</small></span></div>
      <div class="glass reveal" style="--i:1"><svg><use href="#i-wallet"/></svg><span>Paiement Orange Money<small>Rapide et sécurisé</small></span></div>
      <div class="glass reveal" style="--i:2"><svg><use href="#i-chat"/></svg><span>Commande sur WhatsApp<small>Une vraie conseillère vous répond</small></span></div>
    </div></section>
    <p class="foot reveal"><b class="gold-text">AM Cosmetics&amp;Shop</b><br>${esc(shopAddr())} · WhatsApp ${phoneShow()}</p>`;
  },

  categories(arg){
    const cat = CATS.some(c=>c.id===arg)?arg:'all';
    const sort = sessionStorage.getItem('amcs_sort')||'';
    let list = P.filter(p=>!p.arrivage && (cat==='all'||p.categorie===cat));
    list = sortList(list,sort);
    return `<div class="wrap reveal"><h1 style="font-size:28px;margin:4px 0 12px">La boutique</h1></div>
    <div class="pills reveal">${[{id:'all',nom:'Tout'},...CATS].map(c=>`<a class="chip ${c.id===cat?'on':''}" href="#/categories${c.id==='all'?'':'/'+c.id}">${c.nom}</a>`).join('')}</div>
    <div class="toolbar reveal"><p class="lead">${list.length} article${list.length>1?'s':''}</p>
      <select class="select" id="sort" aria-label="Trier"><option value="">Trier par</option><option value="asc" ${sort==='asc'?'selected':''}>Prix croissant</option><option value="desc" ${sort==='desc'?'selected':''}>Prix décroissant</option></select></div>
    ${list.length?gridHtml(list):`<div class="empty"><svg><use href="#i-spark"/></svg><p>Bientôt de nouveaux articles dans cette catégorie.</p></div>`}`;
  },

  recherche(){
    return `<div class="wrap reveal"><h1 style="font-size:28px;margin:4px 0 14px">Recherche</h1></div>
    <div class="searchbox reveal"><svg><use href="#i-search"/></svg><input id="q" type="search" placeholder="Perruque, robe, crème…" autocomplete="off" enterkeyhint="search" aria-label="Rechercher un produit"></div>
    <div id="results"></div>`;
  },

  produit(id){
    const p = byId(id);
    if(!p) return `<div class="empty"><svg><use href="#i-spark"/></svg><p>Cet article n'existe plus.</p><a class="btn" href="#/categories">Voir la boutique</a></div>`;
    px('ViewContent',{content_ids:[p.id],content_name:p.nom,content_type:'product',value:p.prix,currency:'GNF'});
    const sizes = p.tailles&&p.tailles.length ? p.tailles : (p.longueurs||[]);
    const sizeLabel = p.tailles&&p.tailles.length ? 'Taille' : 'Longueur';
    const colors = p.couleurs||[];
    const similar = P.filter(x=>x.id!==p.id && x.categorie===p.categorie && x.arrivage===p.arrivage).slice(0,8);
    const soon = p.arrivage;
    return `<div class="pdp">
      <div class="gal reveal">
        <div class="gal-track" id="gal">${p.photos.map((ph,i)=>`<div class="ph skel" data-act="zoom" data-i="${i}">${imgTag(ph,p.nom+' – photo '+(i+1),i===0,ph,'(min-width:900px) 560px,100vw')}</div>`).join('')}</div>
        ${p.epuise?'<span class="badge out">Épuisé</span>':(soon?'<span class="badge soon">Bientôt</span>':(p.nouveaute?'<span class="badge">Nouveau</span>':''))}
        ${p.photos.length>1?`<div class="dots" id="dots">${p.photos.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</div>`:''}
      </div>
      <div>
      <div class="info">
        <h1 class="reveal">${esc(p.nom)}</h1>
        <div class="pline reveal" style="--i:1">${priceHtml(p)}</div>
        ${p.ref?`<p class="ref selectable reveal" style="--i:1">Réf. ${esc(p.ref)}</p>`:''}
        ${p.description?`<p class="desc reveal" style="--i:2">${esc(p.description)}</p>`:''}
        ${colors.length?`<div class="opt reveal" style="--i:3"><span class="lab">Couleur : <b id="colLab">au choix</b> <small>(facultatif)</small></span>
          <div class="swatches" id="sws">${colors.map((c,i)=>`<button type="button" class="sw" data-act="color" data-i="${i}" aria-label="${esc(c.nom)}" title="${esc(c.nom)}"><i style="background:${esc(c.hex)}"></i></button>`).join('')}</div></div>`:''}
        ${sizes.length?`<div class="opt reveal" style="--i:4" id="sizeBox"><span class="lab">${sizeLabel} : <b id="sizeLab">au choix</b> <small>(facultatif)</small></span>
          <div class="sizes">${sizes.map(s=>`<button type="button" class="size" data-act="size" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>`:''}
        ${soon||p.epuise?'':`<div class="opt reveal" style="--i:5"><span class="lab">Quantité</span>
          <div class="qrow"><div class="qty"><button type="button" data-act="q-" aria-label="Moins"><svg><use href="#i-minus"/></svg></button><output id="qv">1</output><button type="button" data-act="q+" aria-label="Plus"><svg><use href="#i-plus"/></svg></button></div><span id="tot"></span></div></div>`}
        ${p.epuise?`<div class="note glass reveal"><svg><use href="#i-spark"/></svg><span>Cet article est <b>momentanément épuisé</b>. Écrivez-nous sur WhatsApp pour être prévenue dès son retour.</span></div>`:soon?`<div class="note glass reveal"><svg><use href="#i-wallet"/></svg><span>Ce modèle arrive bientôt. Réservez-le dès maintenant : <b>une avance par Orange Money confirme votre réservation.</b></span></div>`
              :`<div class="note glass reveal"><svg><use href="#i-truck"/></svg><span>Livraison à Conakry · Paiement Orange Money · Commande confirmée sur WhatsApp.</span></div>`}
      </div>
      <div class="cta glass" id="cta">
        ${p.epuise?`<button class="btn" type="button" disabled>Épuisé</button>`:soon?`<button class="btn btn-wa btn-glow" type="button" data-act="reserve" data-id="${esc(p.id)}" data-detail="1">${WA_ICO}Réserver sur WhatsApp</button>`
              :`<button class="btn btn-wa btn-glow" type="button" data-act="order" data-id="${esc(p.id)}" data-detail="1" id="orderBtn">${WA_ICO}Commander sur WhatsApp</button>`}
        <a class="call" href="${telHref()}" aria-label="Appeler la boutique"><svg><use href="#i-phone"/></svg><span>Appeler</span></a>
      </div>
      ${soon||p.epuise?'':`<button class="btn btn-ghost btn-block add2" type="button" data-act="add" id="addBtn"><svg><use href="#i-bag"/></svg> Ajouter au panier</button>`}
      </div>
    </div>
    ${similar.length?`<section class="sec"><div class="sec-h reveal"><h2>Vous aimerez aussi</h2></div><div class="rail">${similar.map((x,i)=>card(x,i)).join('')}</div></section>`:''}`;
  },

  panier(){
    const lines = cartLines();
    if(!lines.length) return `<div class="empty reveal"><svg><use href="#i-bag"/></svg><h2 style="margin-bottom:6px">Votre panier est vide</h2><p>Découvrez nos perruques, robes et produits de beauté.</p><a class="btn btn-glow" href="#/categories" style="margin-top:12px">Voir la boutique</a></div>`;
    const {t,ask} = cartTotal();
    return `<div class="wrap reveal"><h1 style="font-size:28px;margin:4px 0 14px">Mon panier</h1></div>
    <div class="cart-wrap"><div>
    <div class="cart-list" id="cartList">${lines.map(({i,p},n)=>{
      const photo = (()=>{ const c=(p.couleurs||[]).find(c=>c.nom===i.color); return p.photos[c&&c.photo!=null?c.photo:0]||p.photos[0]; })();
      return `<div class="ci reveal" style="--i:${n%5}" data-key="${esc(i.key)}"><div class="del-bg"><svg><use href="#i-trash"/></svg></div>
      <div class="ci-in"><a href="#/produit/${esc(p.id)}"><img src="${esc(thumb(photo))}" alt="${esc(p.nom)}" loading="lazy"></a>
        <div class="ci-b"><h3>${esc(p.nom)}</h3><small>${[i.color,i.size].filter(Boolean).map(esc).join(' · ')||'&nbsp;'}</small>${(t=>`<span class="otype t-${t.type}">${TYPE_LAB[t.type]}${t.type==='confirmer'?` · ${esc(t.missing.join(', '))}`:''}</span>`)(optInfo(p,i))}
          <div class="ci-row"><div class="qty"><button type="button" data-act="cq-" data-key="${esc(i.key)}" aria-label="Moins"><svg><use href="#i-minus"/></svg></button><output>${i.qty}</output><button type="button" data-act="cq+" data-key="${esc(i.key)}" aria-label="Plus"><svg><use href="#i-plus"/></svg></button></div>
          ${p.prix>0?`<span class="price">${fmt(p.prix*i.qty)} GNF</span>`:`<span class="price ask">Prix sur WhatsApp</span>`}</div></div>
        <button class="x" type="button" data-act="del" data-key="${esc(i.key)}" aria-label="Supprimer"><svg><use href="#i-trash"/></svg></button></div></div>`;}).join('')}</div>
    <p class="ok-line"><svg><use href="#i-spark"/></svg>Astuce : glissez un article vers la gauche pour le supprimer.</p></div>
    <aside>
    <div class="sum glass reveal"><div class="row"><span>Articles</span><span>${cartCount()}</span></div>
      ${ask?`<div class="row" style="margin-top:4px"><span>${ask} article${ask>1?'s':''} à prix sur WhatsApp</span><span>—</span></div>`:''}
      <div class="row total"><span>Total</span><span class="price">${fmt(t)} GNF</span></div>
      ${ask?`<p class="lead" style="margin:8px 0 0;font-size:12px">Le prix des articles « sur WhatsApp » vous sera confirmé dans la conversation.</p>`:''}</div>
    <form class="form reveal" id="orderForm" novalidate>
      <label class="field"><span>Votre nom</span><input name="nom" autocomplete="name" placeholder="Ex. Mariama Diallo" value="${esc(profile.nom)}" required></label>
      <label class="field"><span>Téléphone</span><input name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="Ex. 6xx xx xx xx" value="${esc(profile.tel)}"></label>
      <label class="field"><span>Quartier / commune</span><input name="quartier" autocomplete="address-level2" placeholder="Ex. Kipé, Ratoma" value="${esc(profile.quartier)}" required></label>
      <button class="btn btn-wa btn-glow btn-block" type="submit"><svg style="stroke:#fff"><use href="#i-wa"/></svg> Commander sur WhatsApp</button>
      <button class="link" type="button" data-act="clear">Vider le panier</button>
    </form></aside></div>
    <p class="ok-line" style="margin-top:16px"><svg><use href="#i-lock"/></svg>Votre commande s'envoie par WhatsApp. Paiement Orange Money à la confirmation.</p>`;
  },

  contact(){
    const msg = withSource(`Bonjour ${CFG.SHOP_NAME} 💖\nJ'aimerais avoir quelques renseignements, s'il vous plaît. Merci beaucoup !`);
    return `<div class="wrap reveal"><h1 style="font-size:28px;margin:4px 0 6px">Contactez-nous</h1><p class="lead" style="margin:0 0 16px">Une vraie conseillère vous répond avec plaisir.</p></div>
    <div class="contact">
      <section class="glass ct-card reveal">
        <a class="btn btn-wa btn-glow btn-block" href="${esc(waUrl(msg))}" target="_blank" rel="noopener"><svg style="stroke:#fff"><use href="#i-wa"/></svg> Écrire sur WhatsApp</a>
        <a class="btn btn-ghost btn-block" href="${telHref()}"><svg><use href="#i-phone"/></svg> Appeler ${phoneShow()}</a>
      </section>
      <section class="glass ct-card reveal" style="--i:1">
        <h2><svg><use href="#i-pin"/></svg> Notre boutique</h2>
        <p class="ct-addr selectable">${esc(shopAddr())}</p>
        <div class="mapbox"><iframe title="Carte : ${esc(shopAddr())}" src="${esc(mapEmbed())}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>
        <a class="btn btn-block" href="${esc(mapDir())}" target="_blank" rel="noopener"><svg style="stroke:#fff"><use href="#i-nav"/></svg> Itinéraire</a>
      </section>
      ${SHOP.horaires&&SHOP.horaires.length?`<section class="glass ct-card reveal" style="--i:2"><h2><svg><use href="#i-clock"/></svg> Horaires</h2><ul class="hours">${SHOP.horaires.map(h=>`<li>${esc(h)}</li>`).join('')}</ul></section>`:''}
      <p class="ct-inst reveal" id="ctInst" ${window.AMInstall&&AMInstall.canShow()?'':'hidden'}><button type="button" class="link" data-act="install">Installer l'appli sur mon téléphone</button></p>
    </div>`;
  },

  arrivage(){
    const soon = P.filter(p=>p.arrivage);
    return `<div class="banner glass reveal"><h1 class="gold-text">Prochain arrivage</h1>
      <p class="lead" style="margin:0">Les nouveaux modèles arrivent bientôt. Réservez le vôtre dès maintenant.</p>
      <ol><li>Touchez <b>Réserver</b> : un message part sur WhatsApp.</li><li>Une <b>avance par Orange Money confirme votre réservation</b>.</li><li>Nous vous prévenons dès l'arrivage.</li></ol></div>
    ${soon.length?gridHtml(soon):`<div class="empty"><svg><use href="#i-spark"/></svg><p>Le prochain arrivage sera annoncé très bientôt.</p></div>`}`;
  }
};

function sortList(list,sort){
  if(sort==='asc') return [...list].sort((a,b)=>(a.prix||Infinity)-(b.prix||Infinity));
  if(sort==='desc') return [...list].sort((a,b)=>b.prix-a.prix);
  return list;
}

/* ---------- Routeur ---------- */
let current = {name:'home',arg:''}, navs = 0;
function parse(){
  const h = location.hash.replace(/^#\/?/,'').split('?')[0];
  const [name,arg] = h.split('/');
  const n = name||'home';
  return {name: pages[n]?n:'home', arg: arg?decodeURIComponent(arg):''};
}
const jump = y => { const h=document.documentElement, sb=h.style.scrollBehavior; h.style.scrollBehavior='auto'; try{ window.scrollTo({top:y||0,left:0,behavior:'instant'}); }catch(_){ window.scrollTo(0,y||0); } h.style.scrollBehavior=sb; };
function render(soft,y,anim){
  const r = parse(); current = r;
  view.innerHTML = pages[r.name](r.arg);
  if(!soft){ if(anim!==false){ view.classList.remove('page-in'); void view.offsetWidth; view.classList.add('page-in'); } jump(y); }
  afterRender(r,soft);
  if(soft||y) $$('.reveal',view).forEach(e=>e.classList.add('in'));
}
// Transition de page courte (View Transitions si le téléphone la connaît, sinon simple fondu ; rien si « réduire les animations »)
function go(y,back){
  if(RM || !document.startViewTransition){ render(false,y); return; }
  document.documentElement.classList.toggle('vt-back',!!back);
  try{ document.startViewTransition(()=>render(false,y,false)); }catch(_){ render(false,y); }
}
// Mise à jour discrète quand les données changent (sans animation, sans remonter la page, sans gêner la saisie)
let pendingSoft = false;
function softRender(){
  if(document.activeElement && document.activeElement.closest && document.activeElement.closest('form,input,textarea')){ pendingSoft = true; return; }
  pendingSoft = false;
  const y = scrollY, g = $('#gal'), gx = g ? g.scrollLeft : 0;
  const vals = {}; $$('input[name],textarea[name],input[id]',view).forEach(i=>{ vals[i.name||i.id] = i.value; });   // ce que la cliente a déjà tapé
  render(true);
  $$('input[name],textarea[name],input[id]',view).forEach(i=>{ const k=i.name||i.id; if(k in vals) i.value = vals[k]; });
  jump(y);
  const g2 = $('#gal'); if(g2&&gx) g2.scrollLeft = gx;
}
document.addEventListener('focusout',()=>setTimeout(()=>{ if(pendingSoft) softRender(); },50));
function afterRender(r,soft){
  hydrateImgs(view);
  // onglets
  const tabIdx = {home:0,categories:1,produit:1,recherche:2,panier:3,contact:4}[r.name];
  $$('.tab[data-tab]').forEach(t=>t.classList.toggle('on',+t.dataset.tab===tabIdx));
  const pill = $('.pill'); if(tabIdx==null){ pill.style.opacity=0; } else { pill.style.opacity=1; pill.style.transform=`translateX(${tabIdx*100}%)`; }
  $$('.desk-nav a[data-nav]').forEach(a=>a.classList.toggle('on',a.dataset.nav===(r.name==='produit'?'categories':r.name)||(r.name==='home'&&a.dataset.nav==='home')));
  view.classList.toggle('has-cta', r.name==='produit' && !!$('.cta',view));   // espace en bas pour la barre Commander
  $('.back').hidden = !(r.name==='produit'||(r.name==='categories'&&r.arg)||r.name==='arrivage'||r.name==='contact'||r.name==='panier');
  document.title = r.name==='produit'&&byId(r.arg) ? `${byId(r.arg).nom} – AM Cosmetics&Shop` : 'AM Cosmetics&Shop – Perruques, robes, beauté à Conakry';
  setupReveal(); setupTilt();
  if(r.name==='home') sparkles();
  if(r.name==='recherche') setupSearch();
  if(r.name==='categories'){ const s=$('#sort'); s&&s.addEventListener('change',()=>{ sessionStorage.setItem('amcs_sort',s.value); const keep=scrollY; render(); window.scrollTo(0,keep); }); }
  if(r.name==='produit') setupProduct(byId(r.arg),soft);
  if(r.name==='panier') setupCart();
  setWaLinks();
}

/* Révélation au scroll */
let io;
function setupReveal(){
  const els = $$('.reveal:not(.in)',view);
  if(RM||!('IntersectionObserver' in window)){ els.forEach(e=>e.classList.add('in')); return; }
  io && io.disconnect();
  io = new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} }),{rootMargin:'0px 0px -6% 0px',threshold:.05});
  els.forEach(e=>io.observe(e));
}
/* Effet 3D */
function setupTilt(){
  if(RM) return;
  $$('[data-tilt]',view).forEach(c=>{
    let raf=0;
    const move=e=>{ const r=c.getBoundingClientRect(); const x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
      cancelAnimationFrame(raf); raf=requestAnimationFrame(()=>{ c.style.setProperty('--ry',(x*10).toFixed(1)+'deg'); c.style.setProperty('--rx',(-y*10).toFixed(1)+'deg'); }); };
    const end=()=>{ cancelAnimationFrame(raf); c.classList.remove('tilting','touch'); c.style.setProperty('--rx','0deg'); c.style.setProperty('--ry','0deg'); };
    c.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse') c.classList.add('tilting'); });
    c.addEventListener('pointerdown',e=>{ if(e.pointerType!=='mouse'){ c.classList.add('touch'); move(e); } });
    c.addEventListener('pointermove',e=>{ if(e.pointerType==='mouse'||c.classList.contains('touch')) move(e); });
    ['pointerleave','pointerup','pointercancel'].forEach(t=>c.addEventListener(t,end));
  });
}
function sparkles(){
  const box = $('#sparkles'); if(!box||RM) return;
  let h=''; for(let i=0;i<16;i++){ h+=`<span style="left:${Math.random()*96}%;top:${Math.random()*96}%;--d:${(2.5+Math.random()*3).toFixed(1)}s;--w:${(Math.random()*4).toFixed(1)}s;transform:scale(${(.6+Math.random()).toFixed(2)})"></span>`; }
  box.innerHTML = h;
}

/* Recherche */
function setupSearch(){
  const q = $('#q'), out = $('#results');
  const run = () => {
    const t = norm(q.value).trim();
    if(!t){ out.innerHTML = `<div class="empty"><svg><use href="#i-search"/></svg><p>Tapez le nom d'un article :<br>perruque, robe, crème, écouteurs…</p></div>`; return; }
    const words = t.split(/\s+/);
    const res = P.filter(p=>{ const hay = norm([p.nom,p.categorie,p.description,...(p.couleurs||[]).map(c=>c.nom)].join(' ')); return words.every(w=>hay.includes(w)); });
    out.innerHTML = res.length ? gridHtml(res) : `<div class="empty"><svg><use href="#i-spark"/></svg><p>Aucun résultat pour « ${esc(q.value)} ».<br>Essayez un autre mot, ou écrivez-nous sur WhatsApp.</p></div>`;
    hydrateImgs(out); $$('.reveal',out).forEach(e=>e.classList.add('in')); setupTilt();
  };
  q.addEventListener('input',run); run();
  if(matchMedia('(hover:hover)').matches) q.focus({preventScroll:true});
}

/* Fiche produit */
let sel = {id:'',color:'',size:'',qty:1};
function setupProduct(p,soft){
  if(!p) return;
  const keep = soft && sel.id===p.id;   // actualisation des prix : on garde le choix de la cliente
  if(!keep){ trackProduct(p.id); sel = {id:p.id,color:'',size:'',qty:1}; }   // taille et couleur facultatives
  else restoreSel(p);
  const gal = $('#gal'), dots = $$('#dots i');
  if(gal&&dots.length){
    gal.addEventListener('scroll',()=>{ const i=Math.round(gal.scrollLeft/gal.clientWidth); dots.forEach((d,n)=>d.classList.toggle('on',n===i)); },{passive:true});
  }
  updateTot(p);
}
function restoreSel(p){
  const ci = (p.couleurs||[]).findIndex(c=>c.nom===sel.color);
  if(ci<0) sel.color=''; else { $$('.sw').forEach((s,n)=>s.classList.toggle('on',n===ci)); const l=$('#colLab'); if(l) l.textContent=sel.color; }
  const sb = $$('.size').find(s=>s.dataset.v===sel.size);
  if(!sb) sel.size=''; else { sb.classList.add('on'); const l=$('#sizeLab'); if(l) l.textContent=sel.size; }
  const qv=$('#qv'); if(qv) qv.textContent=sel.qty;
}
function updateTot(p){
  const el=$('#tot'); if(!el||p.arrivage) return;
  el.innerHTML = p.prix>0 && sel.qty>1 ? `Total <span class="price">${fmt(p.prix*sel.qty)} GNF</span>` : '';
}
function goPhoto(i){ const g=$('#gal'); if(g) g.scrollTo({left:g.clientWidth*i,behavior:RM?'auto':'smooth'}); }

/* Panier : suppression par glissement */
function setupCart(){
  $$('.ci',view).forEach(row=>{
    const inn = $('.ci-in',row); let x0=0,y0=0,dx=0,drag=false,locked=false,id=null;
    inn.addEventListener('pointerdown',e=>{ if(e.target.closest('button,a')&&e.pointerType==='mouse') return; x0=e.clientX; y0=e.clientY; dx=0; drag=true; locked=false; id=e.pointerId; });
    inn.addEventListener('pointermove',e=>{ if(!drag) return; const mx=e.clientX-x0, my=e.clientY-y0;
      if(!locked){ if(Math.abs(mx)>10&&Math.abs(mx)>Math.abs(my)*1.4){ locked=true; inn.classList.add('drag'); try{inn.setPointerCapture(id)}catch(_){} } else if(Math.abs(my)>10){ drag=false; return; } }
      if(locked){ dx=Math.min(0,mx); inn.style.transform=`translateX(${dx}px)`; } });
    const end=()=>{ if(!drag) return; drag=false; inn.classList.remove('drag');
      if(locked&&dx<-90){ inn.style.transform='translateX(-110%)'; setTimeout(()=>removeItem(row.dataset.key),220); } else inn.style.transform=''; };
    inn.addEventListener('pointerup',end); inn.addEventListener('pointercancel',end);
  });
  const of=$('#orderForm'); if(of) of.addEventListener('submit',e=>{ e.preventDefault(); sendOrder(e.target); });
}
function removeItem(key){ cart = cart.filter(i=>i.key!==key); saveCart(); updateCount(); const y=scrollY; render(); window.scrollTo(0,y); }
function sendOrder(form){
  const f = new FormData(form); const nom=(f.get('nom')||'').trim(), tel=(f.get('tel')||'').trim(), quartier=(f.get('quartier')||'').trim();
  profile = {nom,tel,quartier}; store.set('amcs_profile_v1',profile);
  let bad=false;
  [['nom',nom],['quartier',quartier]].forEach(([k,v])=>{ const fld=form.elements[k].closest('.field'); fld.classList.toggle('err',!v); if(!v){ bad=true; fld.classList.remove('shake'); void fld.offsetWidth; fld.classList.add('shake'); } });
  if(bad){ toast('Merci d\'indiquer votre nom et votre quartier'); return; }
  const lines = cartLines(); if(!lines.length) return;
  const {t,ask} = cartTotal();
  const nums = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟'];
  let m = `🛍️ *NOUVELLE COMMANDE*\n✨ ${CFG.SHOP_NAME} ✨\n━━━━━━━━━━━━━━\n\n`;
  lines.forEach(({i,p},n)=>{
    m += `${nums[n]||'▪️'} *${p.nom}*\n`;
    if(p.ref) m += `   🔖 Réf : ${p.ref}\n`;
    const inf = optInfo(p,i);
    inf.chosen.forEach(l=>{ m += `   ${l}\n`; });
    m += inf.type==='appeler' ? `   📞 Merci de m'appeler pour les détails\n` : inf.type==='confirmer' ? `   ❓ À préciser : ${inf.missing.join(', ')}\n` : `   ✅ Complet\n`;
    m += `   🔢 Quantité : ${i.qty}\n`;
    m += `   💰 ${p.prix>0?fmtWa(p.prix*i.qty)+' GNF':'Prix à confirmer'}\n`;
    m += `   📷 ${photoUrl(p,i.color)}\n\n`;
  });
  m += `━━━━━━━━━━━━━━\n💎 *TOTAL : ${fmtWa(t)} GNF*${ask?` (+ ${ask} article${ask>1?'s':''} à confirmer)`:''}\n\n`;
  m += `👤 Nom : ${nom}\n`; if(tel) m += `📞 Téléphone : ${tel}\n`; m += `📍 Quartier : ${quartier}\n`;
  m += `🚚 Livraison à Conakry\n💳 Paiement par Orange Money\n\nMerci beaucoup 💖`;
  m = withSource(m);
  px('CommandeWhatsApp',{value:t,currency:'GNF',num_items:cartCount(),content_ids:lines.map(l=>l.p.id)},true);
  px('InitiateCheckout',{value:t,currency:'GNF',num_items:cartCount(),content_ids:lines.map(l=>l.p.id)});
  openWhatsAppAfterSave(waUrl(m),{nom,tel,quartier,source:sourceLabel(),items:lines.map(({i})=>({id:i.id,color:i.color,size:i.size,qty:i.qty}))},form);
}
/* Enregistre la commande, puis ouvre WhatsApp. Si l'enregistrement échoue, WhatsApp s'ouvre quand même. */
function openWhatsAppAfterSave(url,payload,el){
  const btn = el&&(el.tagName==='FORM' ? el.querySelector('button[type=submit]') : el); if(btn) btn.disabled = true;
  // On ouvre l'onglet tout de suite (pendant le geste de la cliente) pour que le navigateur ne le bloque pas.
  toast('Ouverture de WhatsApp… 💖');
  // Appli installée : WhatsApp s'ouvre tout de suite (la commande s'enregistre en arrière-plan).
  if(window.AMFeel && AMFeel.standalone && AMFeel.nativeUrl(url)){
    fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(()=>null);
    AMFeel.open(url); if(btn) setTimeout(()=>{ btn.disabled = false; },1500); return;
  }
  let w = null; try{ w = window.open('about:blank','_blank'); if(w) w.opener = null; }catch(_){ w = null; }
  const ctl = ('AbortController' in window) ? new AbortController() : null;
  const timer = setTimeout(()=>{ try{ctl&&ctl.abort()}catch(_){} },4000);
  const save = fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),keepalive:true,signal:ctl&&ctl.signal}).catch(()=>null);
  save.then(()=>{ clearTimeout(timer);
    if(w && !w.closed){ try{ w.location.href = url; }catch(_){ location.href = url; } } else { location.href = url; }
    if(btn) setTimeout(()=>{ btn.disabled = false; },1500);
  });
}
/* Commande en un geste (bouton « Commander » des cartes et de la fiche) */
const sizesOf = p => p.tailles&&p.tailles.length ? p.tailles : (p.longueurs||[]);
const sizeWord = p => p.tailles&&p.tailles.length ? 'Taille' : 'Longueur';
function photoUrl(p,color){ const c=(p.couleurs||[]).find(c=>c.nom===color); const ph = p.photos[c&&c.photo!=null?c.photo:0]||p.photos[0]||''; try{ return new URL(ph, location.origin+'/').href; }catch(_){ return ph; } }
/* Type de commande, calculé selon ce que la cliente a choisi (jamais bloquant) :
   appeler   = article avec options, rien choisi (bouton Commander d'une carte, ou fiche sans choix)
   confirmer = une partie des options choisies
   complete  = toutes les options choisies, ou article sans option */
function optInfo(p,o){
  const groups = [];
  if(sizesOf(p).length) groups.push({k:'size',lab:sizeWord(p),ico:'📏'});
  if((p.couleurs||[]).length) groups.push({k:'color',lab:'Couleur',ico:'🎨'});
  const chosen = groups.filter(g=>o[g.k]), missing = groups.filter(g=>!o[g.k]);
  const type = !groups.length || !missing.length ? 'complete' : chosen.length ? 'confirmer' : 'appeler';
  return {type, chosen:chosen.map(g=>`${g.ico} ${g.lab} : ${o[g.k]}`), missing:missing.map(g=>g.lab.toLowerCase())};
}
const TYPE_LAB = {appeler:'📞 À appeler', confirmer:'📝 À confirmer', complete:'✅ Complète'};
function orderMsg(p,o){
  const q = o.qty>1 ? o.qty : 1, inf = optInfo(p,o);
  const L = [];
  if(inf.type==='complete') L.push('✅ Commande complète');
  L.push('Bonjour 👋 Je veux commander cet article :', `🛍️ ${p.nom}`,
    p.prix>0 ? `💰 ${fmtWa(p.prix)} GNF${q>1?` × ${q} = ${fmtWa(p.prix*q)} GNF`:''}` : '💰 Prix sur WhatsApp');
  if(q>1 && !(p.prix>0)) L.push(`🔢 Quantité : ${q}`);
  if(p.ref) L.push(`🔖 Réf : ${p.ref}`);
  L.push(`📷 ${photoUrl(p,o.color)}`);
  if(inf.type==='appeler') L.push("📞 Merci de m'appeler pour les détails.");
  else { L.push(...inf.chosen); if(inf.type==='confirmer') L.push(`❓ À préciser : ${inf.missing.join(', ')}`); }
  return withSource(L.join('\n'));
}
function orderNow(p,o,btn){
  o = o||{}; const q = o.qty>1?o.qty:1;
  px('CommandeWhatsApp',{value:p.prix*q,currency:'GNF',num_items:q,content_ids:[p.id],type:'direct'},true);
  px('InitiateCheckout',{value:p.prix*q,currency:'GNF',num_items:q,content_ids:[p.id]});
  openWhatsAppAfterSave(waUrl(orderMsg(p,o)),{rapide:true,nom:profile.nom||'',tel:profile.tel||'',quartier:profile.quartier||'',source:sourceLabel(),
    items:[{id:p.id,color:o.color||'',size:o.size||'',qty:q}]},btn);
}

function reserve(p,o){
  const det = [o&&o.color?`Couleur : ${o.color}`:'',o&&o.size?`${(p.tailles&&p.tailles.length)?'Taille':'Longueur'} : ${o.size}`:''].filter(Boolean).join(' · ');
  const m = withSource(`Bonjour ${CFG.SHOP_NAME} 💖\nJe souhaite *réserver* ce modèle du prochain arrivage :\n\n✨ *${p.nom}*${det?`\n${det}`:''}\n\nJ'ai bien compris qu'*une avance par Orange Money confirme la réservation*. Pouvez-vous me donner le montant de l'avance et la date d'arrivée ? Merci !`);
  px('CommandeWhatsApp',{content_ids:[p.id],content_name:p.nom,type:'reservation'},true);
  if(window.AMFeel) AMFeel.open(waUrl(m)); else window.open(waUrl(m),'_blank','noopener');
}

/* ---------- Événements ---------- */
document.addEventListener('click',e=>{
  const b = e.target.closest('[data-act]'); if(!b) return;
  const act = b.dataset.act, r = current;
  const p = r.name==='produit' ? byId(r.arg) : null;
  if(act==='install'){ e.preventDefault(); window.AMInstall&&AMInstall.open(); return; }
  if(act==='back'){ if(navs>0) history.back(); else location.hash = r.name==='produit'&&p ? (p.arrivage?'#/arrivage':'#/categories/'+p.categorie) : (r.name==='arrivage'||r.name==='panier'?'#/':'#/categories'); return; }
  if(act==='reserve'){ e.preventDefault(); e.stopPropagation(); window.AMFeel&&AMFeel.buzz(10); const rp = byId(b.dataset.id); if(!rp||rp.epuise) return;
    if(b.dataset.detail) reserve(rp,sel); else reserve(rp); return; }
  if(act==='color'&&p){ const c=p.couleurs[+b.dataset.i]; const off = sel.color===c.nom; sel.color = off?'':c.nom; $$('.sw').forEach(s=>s.classList.toggle('on',!off&&s===b)); $('#colLab').textContent=off?'au choix':c.nom; if(!off&&c.photo!=null) goPhoto(c.photo); return; }
  if(act==='size'){ const off = sel.size===b.dataset.v; sel.size = off?'':b.dataset.v; $$('.size').forEach(s=>s.classList.toggle('on',!off&&s===b)); $('#sizeLab').textContent=off?'au choix':b.dataset.v; return; }
  if(act==='zoom'&&p){ openViewer(p,+b.dataset.i||0); return; }
  if(act==='order'){ e.preventDefault(); window.AMFeel&&AMFeel.buzz(10); const op = byId(b.dataset.id); if(!op) return; if(op.epuise){ toast('Cet article est épuisé'); return; }
    orderNow(op, b.dataset.detail&&p&&p.id===op.id ? sel : {}, b); return; }
  if(act==='q+'&&p){ sel.qty=Math.min(99,sel.qty+1); $('#qv').textContent=sel.qty; updateTot(p); return; }
  if(act==='q-'&&p){ sel.qty=Math.max(1,sel.qty-1); $('#qv').textContent=sel.qty; updateTot(p); return; }
  if(act==='add'&&p){
    window.AMFeel&&AMFeel.buzz(10);
    if(p.epuise){ toast('Cet article est épuisé'); return; }
    addToCart(p,sel,sel.qty); flyToCart(b); toast('Ajouté au panier ✨'); return; }
  if(act==='cq+'||act==='cq-'){ const it=cart.find(i=>i.key===b.dataset.key); if(!it) return; it.qty=Math.max(1,Math.min(99,it.qty+(act==='cq+'?1:-1))); saveCart(); updateCount(); const y=scrollY; render(); window.scrollTo(0,y); return; }
  if(act==='del'){ removeItem(b.dataset.key); return; }
  if(act==='clear'){ cart=[]; saveCart(); updateCount(); render(); return; }
});

/* Historique : au retour, on retrouve la page à l'endroit où on l'avait laissée */
const hstack = [location.hash||'#/'], scrollMem = {};
window.addEventListener('hashchange',e=>{
  navs++;
  const h = location.hash||'#/', old = (e.oldURL&&e.oldURL.split('#')[1]!=null) ? '#'+e.oldURL.split('#')[1] : '#/';
  scrollMem[old] = scrollY;
  closeViewer(true);
  let back = false;
  if(hstack.length>1 && hstack[hstack.length-2]===h){ hstack.pop(); back = true; } else hstack.push(h);
  if(hstack.length>60) hstack.splice(0,hstack.length-60);
  go(back ? (scrollMem[h]||0) : 0, back);
});
if('scrollRestoration' in history) history.scrollRestoration = 'manual';
// Clic sur un lien déjà actif
document.addEventListener('click',e=>{ const a=e.target.closest('a[href^="#/"]'); if(a && a.getAttribute('href')===location.hash) render(); });

/* ---------- Statistiques de visites (anonymes, légères) ---------- */
function beacon(o){ try{ const b = JSON.stringify(o); if(navigator.sendBeacon && navigator.sendBeacon('/api/visit',new Blob([b],{type:'application/json'}))) return; fetch('/api/visit',{method:'POST',headers:{'content-type':'application/json'},body:b,keepalive:true}).catch(()=>{}); }catch(_){} }
const seen = k => { try{ if(sessionStorage.getItem(k)) return true; sessionStorage.setItem(k,'1'); }catch(_){} return false; };
const isAdminDevice = () => { try{ return !!localStorage.getItem('amcs_admin'); }catch(_){ return false; } };
function trackSite(){ if(isAdminDevice()||seen('v_site')) return; beacon({s:true}); }
function trackProduct(id){ if(isAdminDevice()||seen('v_'+id)) return; beacon({p:id}); }

/* ---------- Démarrage ---------- */
/* Affichage immédiat : on dessine tout de suite avec les derniers produits connus (copie gardée dans le téléphone,
   sinon l'instantané intégré à la page au déploiement), puis on actualise en arrière-plan depuis /api/products. */
function hideLoader(){ const l=$('#loader'); if(!l) return; l.classList.add('off'); setTimeout(()=>l.remove(),400); }
if(window.AMInstall) AMInstall.init({banner:true,name:'AM Cosmetics',icon:'/icons/icon-192.png'});
const getJson = (u,ms) => { const c = ('AbortController' in window)?new AbortController():null; const t = c&&setTimeout(()=>c.abort(),ms); return fetch(u,{cache:'no-store',signal:c&&c.signal}).then(r=>{ if(!r.ok) throw 0; return r.json(); }).finally(()=>clearTimeout(t)); };
const LS_P = 'amcs_products_v2', LS_S = 'amcs_shop_v1';
/* Source de vérité : /api/products. Pour le tout premier affichage, on prend la copie la plus récente entre
   celle du téléphone et l'instantané intégré à la page au déploiement ; elle est remplacée dès que l'API répond. */
const SNAP = window.__SNAP && Array.isArray(window.__SNAP.produits) && window.__SNAP.produits.length ? window.__SNAP.produits : null;
const SNAP_T = (window.__SNAP && window.__SNAP.t) || 0;
const cachedP = store.get(LS_P,null);
const lsOk = !!(cachedP && Array.isArray(cachedP.produits) && cachedP.produits.length);
P = lsOk && (!SNAP || (cachedP.t||0) >= SNAP_T) ? cachedP.produits : (SNAP || (lsOk ? cachedP.produits : []));
if(window.__SHOP) Object.assign(SHOP,window.__SHOP);
{ const cs = store.get(LS_S,null); if(cs) Object.assign(SHOP,cs); }
let loadingData = !P.length;
function cleanCart(){ const before = cart.length; cart = cart.filter(i=>{ const p=byId(i.id); return p&&!p.epuise; }); saveCart();
  if(cart.length<before && P.length) setTimeout(()=>toast('Un article n\'est plus disponible : il a été retiré du panier'),900); updateCount(); }
const skeletons = () => `<div class="grid">${Array.from({length:6},()=>'<div class="card"><div class="card-in"><div class="ph skel"></div><div class="meta"><i class="sk-l"></i><i class="sk-l s"></i></div></div></div>').join('')}</div>`;
const offlineHtml = () => `<div class="empty offline reveal in"><svg><use href="#i-spark"/></svg><h2 style="margin-bottom:6px">Pas de connexion</h2><p>Vérifiez votre connexion internet, puis réessayez.</p><button class="btn btn-glow" type="button" data-act="retry" style="margin-top:12px">Réessayer</button></div>`;
const sig = o => JSON.stringify(o);

if(P.length){ cleanCart(); }
setWaLinks(); updateCount();
if(loadingData){ view.innerHTML = skeletons(); } else { render(); trackSite(); }
requestAnimationFrame(hideLoader);

/* Actualisation : au démarrage, à chaque retour dans l'appli, au retour du réseau, et toutes les 45 s si la page reste ouverte.
   Le paramètre v change toutes les 20 s : le CDN ne peut jamais servir une liste de plus de 20 s (et il est vidé à chaque enregistrement). */
const bucket = () => Math.floor(Date.now()/20000);
let lastRefresh = 0, refreshing = null;
function applyProducts(d){
  if(!d||!Array.isArray(d.produits)) return;
  const fresh = d.produits, changed = sig(fresh)!==sig(P);
  if(changed){ P = fresh; cleanCart(); }
  store.set(LS_P,{t:Date.now(),produits:fresh});
  if(loadingData){ loadingData=false; render(); trackSite(); } else if(changed){ softRender(); }
}
function applyShop(d){
  if(!d||!d.shop) return;
  const keys = ['adresse','maps','lat','lng','horaires','whatsapp'], pick = o => keys.map(k=>o[k]);
  const changed = sig(pick(d.shop))!==sig(pick(SHOP));
  Object.assign(SHOP,d.shop); store.set(LS_S,d.shop); setWaLinks();
  if(changed && !loadingData && current.name!=='recherche') softRender();
}
function refreshData(force){
  if(refreshing) return refreshing;
  if(!force && Date.now()-lastRefresh < 4000) return Promise.resolve();
  lastRefresh = Date.now();
  const v = bucket();
  const pp = getJson('/api/products?v='+v,8000).then(d=>{ if(!d||!Array.isArray(d.produits)||!d.produits.length) throw 0; return d; })
    .catch(()=>P.length?null:getJson('/products.json',8000))
    .then(applyProducts)
    .catch(()=>{ if(loadingData){ loadingData=false; view.innerHTML = offlineHtml(); } });
  const ps = getJson('/api/shop?v='+v,5000).then(applyShop).catch(()=>{});
  refreshing = Promise.all([pp,ps]).finally(()=>{ refreshing = null; });
  return refreshing;
}
window.AMRefresh = refreshData;
refreshData(true);
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') refreshData(true); });
window.addEventListener('pageshow',e=>{ if(e.persisted) refreshData(true); });
window.addEventListener('online',()=>refreshData(true));
window.addEventListener('focus',()=>refreshData());
setInterval(()=>{ if(document.visibilityState==='visible') refreshData(); },45000);
document.addEventListener('click',e=>{ if(e.target.closest('[data-act="retry"]')){ const b=e.target.closest('button'); b.disabled=true; b.textContent='Connexion…';
  loadingData = !P.length; refreshData(true).then(()=>{ if(!loadingData && view.querySelector('.offline')) render(); b.disabled=false; b.textContent='Réessayer'; }); } });

/* ---------- Visionneuse photo plein écran (pincer et double toucher pour zoomer la photo, glisser pour changer) ---------- */
let viewer = null;
function openViewer(p,start){
  if(!p||!p.photos||!p.photos.length) return;
  closeViewer(true);
  const v = document.createElement('div');
  v.className = 'viewer'; v.setAttribute('role','dialog'); v.setAttribute('aria-modal','true'); v.setAttribute('aria-label','Photos : '+p.nom);
  v.innerHTML = `<div class="vw-track">${p.photos.map((ph,i)=>`<div class="vw-slide"><img src="${esc(ph)}" alt="${esc(p.nom)} – photo ${i+1}" draggable="false"></div>`).join('')}</div>
    <button type="button" class="vw-x" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    ${p.photos.length>1?`<div class="vw-count"><span>${start+1}</span> / ${p.photos.length}</div><button type="button" class="vw-nav prev" aria-label="Photo précédente"><svg viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg></button><button type="button" class="vw-nav next" aria-label="Photo suivante"><svg viewBox="0 0 24 24"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg></button>`:''}`;
  document.body.appendChild(v);
  viewer = v; window.AMFeel && AMFeel.lock();
  const track = $('.vw-track',v), slides = $$('.vw-slide',v), count = $('.vw-count span',v);
  const idx = () => Math.round(track.scrollLeft/Math.max(1,track.clientWidth));
  requestAnimationFrame(()=>{ track.scrollLeft = track.clientWidth*start; v.classList.add('on'); });
  track.addEventListener('scroll',()=>{ if(count) count.textContent = idx()+1; },{passive:true});
  const goTo = i => { i = Math.max(0,Math.min(slides.length-1,i)); reset(); track.scrollTo({left:track.clientWidth*i,behavior:RM?'auto':'smooth'}); };
  // zoom de la photo affichée
  let s=1, tx=0, ty=0, img=null;
  const apply = () => { if(!img) return; img.style.transform = `translate(${tx}px,${ty}px) scale(${s})`; v.classList.toggle('zoomed',s>1.01); };
  const clamp = () => { if(!img) return; const r=img.parentNode.getBoundingClientRect(); const mx=r.width*(s-1)/2, my=r.height*(s-1)/2; tx=Math.max(-mx,Math.min(mx,tx)); ty=Math.max(-my,Math.min(my,ty)); };
  function reset(){ if(img){ img.style.transition='transform .2s'; s=1; tx=ty=0; apply(); const i0=img; setTimeout(()=>{ i0.style.transition=''; },220); } img=null; v.classList.remove('zoomed'); }
  const cur = () => slides[idx()] && slides[idx()].firstElementChild;
  function zoomAt(cx,cy,ns){
    img = img || cur(); if(!img) return;
    const r = img.parentNode.getBoundingClientRect(), ox = cx-(r.left+r.width/2), oy = cy-(r.top+r.height/2);
    tx = ox - (ox-tx)*ns/s; ty = oy - (oy-ty)*ns/s; s = ns; clamp();
  }
  let pinch=null, pan=null, lastTap=0, lastXY=[0,0];
  const dist = t => Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  track.addEventListener('touchstart',e=>{
    if(e.touches.length===2){ img = img || cur(); pinch = {d:dist(e.touches), s, cx:(e.touches[0].clientX+e.touches[1].clientX)/2, cy:(e.touches[0].clientY+e.touches[1].clientY)/2}; pan=null; e.preventDefault(); }
    else if(e.touches.length===1 && s>1.01){ pan = {x:e.touches[0].clientX-tx, y:e.touches[0].clientY-ty}; }
  },{passive:false});
  track.addEventListener('touchmove',e=>{
    if(pinch && e.touches.length===2){ e.preventDefault(); const ns = Math.max(1,Math.min(4,pinch.s*dist(e.touches)/pinch.d)); zoomAt(pinch.cx,pinch.cy,ns); apply(); }
    else if(pan && e.touches.length===1){ e.preventDefault(); tx = e.touches[0].clientX-pan.x; ty = e.touches[0].clientY-pan.y; clamp(); apply(); }
  },{passive:false});
  track.addEventListener('touchend',e=>{
    if(e.touches.length<2) pinch=null; if(!e.touches.length) pan=null;
    if(s<=1.01 && img){ reset(); }
    if(e.changedTouches.length===1 && !e.touches.length){
      const t = e.changedTouches[0], now = Date.now();
      if(now-lastTap<300 && Math.hypot(t.clientX-lastXY[0],t.clientY-lastXY[1])<40){ e.preventDefault(); if(s>1.01) reset(); else { zoomAt(t.clientX,t.clientY,2.5); apply(); } lastTap=0; }
      else { lastTap=now; lastXY=[t.clientX,t.clientY]; }
    }
  },{passive:false});
  // souris / ordinateur
  track.addEventListener('dblclick',e=>{ if(s>1.01) reset(); else { zoomAt(e.clientX,e.clientY,2.5); apply(); } });
  track.addEventListener('wheel',e=>{ if(!e.ctrlKey&&!img&&Math.abs(e.deltaY)<Math.abs(e.deltaX)) return; e.preventDefault(); const ns=Math.max(1,Math.min(4,s*(e.deltaY<0?1.15:1/1.15))); zoomAt(e.clientX,e.clientY,ns); apply(); if(ns<=1.01) reset(); },{passive:false});
  let md=null; track.addEventListener('mousedown',e=>{ if(s>1.01){ md={x:e.clientX-tx,y:e.clientY-ty}; e.preventDefault(); } });
  window.addEventListener('mousemove',v._mm=e=>{ if(md){ tx=e.clientX-md.x; ty=e.clientY-md.y; clamp(); apply(); } });
  window.addEventListener('mouseup',v._mu=()=>{ md=null; });
  $('.vw-x',v).addEventListener('click',()=>closeViewer());
  const pv=$('.vw-nav.prev',v), nx=$('.vw-nav.next',v);
  pv&&pv.addEventListener('click',()=>goTo(idx()-1)); nx&&nx.addEventListener('click',()=>goTo(idx()+1));
  v._key = e=>{ if(e.key==='Escape') closeViewer(); else if(e.key==='ArrowLeft') goTo(idx()-1); else if(e.key==='ArrowRight') goTo(idx()+1); };
  document.addEventListener('keydown',v._key);
  // bouton « retour » du téléphone : ferme la visionneuse au lieu de quitter la page
  try{ history.pushState({viewer:1},''); v._hist = true; }catch(_){}
  $('.vw-x',v).focus({preventScroll:true});
}
function closeViewer(silent){
  const v = viewer; if(!v) return; viewer = null;
  document.removeEventListener('keydown',v._key); window.removeEventListener('mousemove',v._mm); window.removeEventListener('mouseup',v._mu);
  window.AMFeel && AMFeel.unlock();
  v.classList.remove('on'); setTimeout(()=>v.remove(), silent?0:200);
  if(v._hist && !silent && history.state && history.state.viewer){ v._popping = true; history.back(); }
}
window.addEventListener('popstate',()=>{ if(viewer) closeViewer(true); });
// Service worker et mises à jour : voir /js/update.js
})();
