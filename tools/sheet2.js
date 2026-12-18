const sharp=require('sharp'),fs=require('fs');
const dir='images/produits';const files=fs.readdirSync(dir).filter(f=>/-t\.webp$/.test(f)).sort();
const W=300,H=450,C=5,R=2,per=C*R;
(async()=>{for(let s=0;s*per<files.length;s++){const comps=[];
for(let k=0;k<per;k++){const i=s*per+k;if(i>=files.length)break;
const b=await sharp(dir+'/'+files[i]).resize(W-6,H-6,{fit:'contain',background:'#9a9'}).toBuffer();
const x=(k%C)*W,y=Math.floor(k/C)*H;comps.push({input:b,left:x+3,top:y+3});
comps.push({input:Buffer.from('<svg width="290" height="22"><rect width="290" height="22" fill="#000" opacity=".7"/><text x="4" y="16" font-size="13" fill="#fff" font-family="Arial">'+files[i].replace('-t.webp','')+'</text></svg>'),left:x+3,top:y+3});}
await sharp({create:{width:W*C,height:H*R,channels:3,background:'#222'}}).composite(comps).jpeg({quality:80}).toFile('C:/Users/OmniBook5Flip/AppData/Local/Temp/claude/s/322718367213/scratchpad/out'+s+'.jpg');}})();
