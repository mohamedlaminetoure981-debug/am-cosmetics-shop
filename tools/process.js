// Traitement des photos : recadrage auto des captures + WebP 900px (q75) + miniature 400px
const sharp = require('sharp'), fs = require('fs'), path = require('path');
const SRC = 'photos', OUT = 'images/produits';
const files = fs.readdirSync(SRC).filter(f => /\.jpe?g$/i.test(f)).sort();
// i = index dans la liste triée ; auto = retire barres noires/heure/"x sur y" ; trim = [g,h,d,b] fractions retirées ensuite ;
// box = rectangle px dans l'original (prioritaire) ; tile = [col,ligne,cols,lignes] pour découper un collage ; patches = [[sx,sy,w,h,dx,dy]] fractions (clone)
const JOBS = [
 {i:0,n:'perruque-lisse-miel-frange'},
 {i:1,n:'perruque-kinky-noire'},
 {i:2,n:'perruque-ondulee-miel'},
 {i:3,n:'perruque-afro-cuivree'},
 {i:4,n:'perruque-ondulee-noir-chatain'},
 {i:5,n:'perruque-lisse-noire-longue',box:[180,425,620,630]},
 {i:6,n:'perruque-boucles-caramel'},
 {i:7,n:'robe-bordeaux-decollete'},
 {i:8,n:'robe-rose-drapee',trim:[0,.012,0,.02]},
 {i:9,n:'robe-rose-manches-bouffantes',auto:1},
 {i:10,n:'robe-sirene-bustier-rose',auto:1,fills:[[.01,.60,.36,.12]]},
 {i:11,n:'robe-rouge-carmin',auto:1},
 {i:12,n:'robe-verte-voile',auto:1},
 {i:13,n:'robe-sirene-dentelle-chocolat',auto:1,trim:[0,.1,0,0],fills:[[.03,.24,.18,.15]]},
 {i:14,n:'robe-sirene-dentelle-collage',auto:1},
 {i:15,n:'robe-imprimee-violette',auto:1,trim:[.37,0,0,.03]},
 {i:16,n:'robe-sirene-bustier-rouge',auto:1,fills:[[.01,.60,.36,.12]]},
 {i:17,n:'robe-noire-col-montant',box:[2,200,588,882]},
 {i:18,n:'robe-peche-epaules',trim:[0,0,.03,0]},
 {i:19,n:'robe-voile-creme',box:[0,0,298,538]},
 {i:19,n:'robe-voile-rouge',box:[352,0,266,538]},
 {i:19,n:'robe-voile-rouge-2',box:[670,0,272,538]},
 {i:19,n:'robe-voile-noire',box:[0,542,298,536]},
 {i:19,n:'robe-voile-noire-2',box:[352,542,266,536]},
 {i:19,n:'robe-voile-marron',box:[670,542,272,536]},
 {i:20,n:'robe-rose-halter',auto:1},
 {i:21,n:'robe-imprimee-tropicale',trim:[0,.09,0,0]},
 {i:22,n:'gummies-bbl'},
 {i:23,n:'creme-anti-taches',auto:1,trim:[0,0,.6,0],fills:[[.2,.12,.62,.1]]},
 {i:24,n:'ecouteurs-sans-fil',trim:[0,.245,0,0]},
];
async function autoBox(buf, w, h){
  const {data,info}=await sharp(buf).greyscale().raw().toBuffer({resolveWithObject:true});
  const T=22;
  const run=(arr)=>{let best=[0,0],s=-1;for(let k=0;k<=arr.length;k++){const ok=k<arr.length&&arr[k];if(ok&&s<0)s=k;if(!ok&&s>=0){if(k-s>best[1]-best[0])best=[s,k];s=-1;}}return best;};
  const rows=[];for(let y=0;y<h;y++){let s=0;for(let x=0;x<w;x++)s+=data[y*w+x];rows.push(s/w>T);}
  // lisser : combler les trous de 3px
  const [y0,y1]=run(rows);
  const cols=[];for(let x=0;x<w;x++){let s=0;for(let y=y0;y<y1;y++)s+=data[y*w+x];cols.push(s/(y1-y0)>T);}
  const [x0,x1]=run(cols);
  return {left:x0+2,top:y0+2,width:x1-x0-4,height:y1-y0-4};
}
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  for(const j of JOBS){
    const file=path.join(SRC,files[j.i]);
    let img=sharp(file).rotate();
    let buf=await img.toBuffer();let m=await sharp(buf).metadata();
    let box={left:0,top:0,width:m.width,height:m.height};
    if(j.auto){box=await autoBox(buf,m.width,m.height);}
    if(j.box&&j.box[2]){box={left:j.box[0],top:j.box[1],width:j.box[2],height:j.box[3]};}
    if(j.tile){const [c,r,C,R]=j.tile;const tw=Math.floor(m.width/C),th=Math.floor(m.height/R);box={left:c*tw+3,top:r*th+3,width:tw-6,height:th-6};}
    if(j.trim){const [g,h,d,b]=j.trim;box={left:box.left+Math.round(box.width*g),top:box.top+Math.round(box.height*h),width:box.width-Math.round(box.width*(g+d)),height:box.height-Math.round(box.height*(h+b))};}
    buf=await sharp(buf).extract(box).toBuffer();
    if(j.fills){for(const f of j.fills){const mm=await sharp(buf).metadata();const W=mm.width,H=mm.height;
      const {data,info}=await sharp(buf).removeAlpha().raw().toBuffer({resolveWithObject:true});const ch=info.channels;
      const x0=Math.round(f[0]*W),x1=Math.round((f[0]+f[2])*W),y0=Math.max(1,Math.round(f[1]*H)),y1=Math.min(H-2,Math.round((f[1]+f[3])*H));
      for(let x=x0;x<x1;x++){for(let c=0;c<ch;c++){const a=data[(y0-1)*W*ch+x*ch+c],b=data[(y1+1)*W*ch+x*ch+c];
        for(let y=y0;y<=y1;y++){const t=(y-y0+1)/(y1-y0+2);data[y*W*ch+x*ch+c]=Math.round(a+(b-a)*t);}}}
      buf=await sharp(data,{raw:{width:W,height:H,channels:ch}}).png().toBuffer();
      // re-appliquer le flou seulement sur la zone : on recompose l'original hors zone
    }}
    if(j.patches){for(const p of j.patches){const mm=await sharp(buf).metadata();const W=mm.width,H=mm.height;
      const P=await sharp(buf).extract({left:Math.round(p[0]*W),top:Math.round(p[1]*H),width:Math.round(p[2]*W),height:Math.round(p[3]*H)}).toBuffer();
      buf=await sharp(buf).composite([{input:P,left:Math.round(p[4]*W),top:Math.round(p[5]*H),blend:'over'}]).toBuffer();}}
    await sharp(buf).resize({width:900,withoutEnlargement:true}).webp({quality:75}).toFile(path.join(OUT,j.n+'.webp'));
    await sharp(buf).resize({width:400,withoutEnlargement:true}).webp({quality:72}).toFile(path.join(OUT,j.n+'-t.webp'));
    console.log(j.n,JSON.stringify(box));
  }
})();
