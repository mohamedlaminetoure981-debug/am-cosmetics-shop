const pp=require('puppeteer-core');
const URL=process.argv[2]||'http://127.0.0.1:8765/';
(async()=>{
const b=await pp.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:'new'});
const p=await b.newPage();const errs=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
p.on('requestfailed',r=>errs.push('FAIL '+r.url()));
await p.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
const go=async(h,n,scroll)=>{await p.goto(URL+h,{waitUntil:'domcontentloaded'});await p.reload({waitUntil:'domcontentloaded'});await new Promise(r=>setTimeout(r,1500));
 await p.evaluate(()=>document.querySelectorAll('.reveal').forEach(e=>e.classList.add('in')));
 if(scroll)await p.evaluate(y=>scrollTo(0,y),scroll);await new Promise(r=>setTimeout(r,700));await p.screenshot({path:'C:/Users/OmniBook5Flip/AppData/Local/Temp/claude/s/322718367213/scratchpad/'+n+'.png'});};
await go('#/','m-home');await go('#/','m-home2',700);
await go('#/categories','m-cat');
await go('#/produit/robe-sirene-dentelle','m-pdp');
await go('#/panier','m-cart0');
await go('#/arrivage','m-arr');
await go('#/recherche','m-search');
console.log(errs.join('\n')||'no errors');
await b.close();})();
