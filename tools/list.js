const sharp=require('sharp'),fs=require('fs'),path=require('path');
(async()=>{
const dir='photos';const files=fs.readdirSync(dir).filter(f=>/\.jpe?g$/i.test(f)).sort();
for(const [i,f] of files.entries()){const m=await sharp(path.join(dir,f)).metadata();console.log(i,f.replace('WhatsApp Image 2026-12-18 at ',''),m.width+'x'+m.height);}
})();
