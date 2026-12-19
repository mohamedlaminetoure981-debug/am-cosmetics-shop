const pp=require('puppeteer-core');const U='https://am-cosmetics-shop.netlify.app/';const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await pp.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:'new'});
for(const [name,vp] of [['mobile',{width:390,height:844,isMobile:true,hasTouch:true}],['desktop',{width:1366,height:800}]]){
const p=await b.newPage();await p.setViewport(vp);const errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url())});
await p.goto(U,{waitUntil:'domcontentloaded'});await w(2500);
const info=await p.evaluate(()=>({imgs:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length,cards:document.querySelectorAll('.card').length,sw:!!navigator.serviceWorker.controller||'reg'}));
console.log(name,'home',JSON.stringify(info));
// onglets / navigation
for(const h of ['categories','categories/robes','arrivage','recherche','panier']){await p.evaluate(h=>location.hash='#/'+h,h);await w(800);
 console.log(name,h,'->',await p.evaluate(()=>document.querySelector('#view h1,#view h2')?.textContent.slice(0,30)));}
// recherche
await p.evaluate(()=>location.hash='#/recherche');await w(600);await p.type('#q','perr');await w(500);
console.log(name,'search perr =',await p.evaluate(()=>document.querySelectorAll('#results .card').length));
await p.evaluate(()=>{document.querySelector('#q').value='';});await p.type('#q','creme');await w(400);
console.log(name,'search creme =',await p.evaluate(()=>document.querySelectorAll('#results .card').length));
// panier : robe, couleur, taille, ajouter
await p.evaluate(()=>location.hash='#/produit/robe-sirene-dentelle');await w(1000);
await p.evaluate(()=>{window.__o=[];window.open=u=>window.__o.push(u)});
await p.click('[data-act=color][data-i="2"]');await p.click('[data-act=size][data-v=M]');await p.click('#addBtn');await w(900);
console.log(name,'badge',await p.evaluate(()=>[...document.querySelectorAll('[data-count]')].map(e=>e.textContent)));
await p.evaluate(()=>location.hash='#/produit/perruque-lisse-noire-longue');await w(900);
await p.click('[data-act=size]');await p.click('#addBtn');await w(500);
await p.evaluate(()=>location.hash='#/panier');await w(1000);
await p.evaluate(()=>document.querySelectorAll('.reveal').forEach(e=>e.classList.add('in')));await w(600);
await p.type('[name=nom]','Cliente Test');await p.type('[name=quartier]','Kipé');await p.type('[name=tel]','620000000');
await p.screenshot({path:'C:/Users/OmniBook5Flip/AppData/Local/Temp/claude/s/322718367213/scratchpad/live-'+name+'-cart.png'});
await p.click('button[type=submit]');await w(400);
const u=await p.evaluate(()=>window.__o[0]);console.log(name,'wa',u&&u.startsWith('https://wa.me/224663153378?text='),decodeURIComponent(u||'').split('\n').filter(l=>/Couleur|Taille|Longueur|TOTAL|Quartier/.test(l)).join(' | '));
await p.goto(U,{waitUntil:'domcontentloaded'});await w(2000);await p.evaluate(()=>document.querySelectorAll('.reveal').forEach(e=>e.classList.add('in')));await w(700);
await p.screenshot({path:'C:/Users/OmniBook5Flip/AppData/Local/Temp/claude/s/322718367213/scratchpad/live-'+name+'-home.png'});
await p.evaluate(()=>location.hash='#/categories/robes');await w(1200);await p.evaluate(()=>document.querySelectorAll('.reveal').forEach(e=>e.classList.add('in')));await w(900);
await p.screenshot({path:'C:/Users/OmniBook5Flip/AppData/Local/Temp/claude/s/322718367213/scratchpad/live-'+name+'-robes.png'});
console.log(name,'errors:',errs.join(' | ')||'aucune');await p.close();}
await b.close();})();
