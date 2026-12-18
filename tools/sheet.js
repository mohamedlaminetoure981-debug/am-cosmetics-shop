const sharp=require('sharp'),fs=require('fs');
const dir='photos';const files=fs.readdirSync(dir).filter(f=>/\.jpe?g$/i.test(f)).sort();
const W=300,H=520,C=5,R=2,per=C*R;
(async()=>{for(let s=0;s*per<files.length;s++){const comps=[];
for(let k=0;k<per;k++){const i=s*per+k;if(i>=files.length)break;
const b=await sharp(dir+'/'+files[i]).resize(W-6,H-6,{fit:'contain',background:'#333'}).toBuffer();
const x=(k%C)*W,y=Math.floor(k/C)*H;comps.push({input:b,left:x+3,top:y+3});
comps.push({input:Buffer.from('<svg width="70" height="40"><rect width="70" height="40" fill="red"/><text x="8" y="30" font-size="30" fill="white" font-family="Arial">'+i+'</text></svg>'),left:x+3,top:y+3});}
await sharp({create:{width:W*C,height:H*R,channels:3,background:'#222'}}).composite(comps).jpeg({quality:80}).toFile('C:/Users/OmniBook5Flip/AppData/Local/Temp/claude/s/322718367213/scratchpad/sheet'+s+'.jpg');}})();


