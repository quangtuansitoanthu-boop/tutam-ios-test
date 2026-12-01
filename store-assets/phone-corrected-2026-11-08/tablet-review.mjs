import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
const base=path.resolve('store-assets/captioned-2026-11-08');
const root=path.resolve('store-assets/phone-corrected-2026-11-08');
const out=path.join(root,'review');
const records=JSON.parse(await fs.readFile(path.join(base,'final-manifest.json'),'utf8'));
const xml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const manifest=[];
for(const lang of ['vi','en'])for(const device of ['android-tablet','ipad']){
 const w=device==='ipad'?2064:1440,h=device==='ipad'?2752:2560,s=w/1080;
 const bh=Math.round(Math.min(w*.88*1.34,h*.74)),bw=Math.round(bh/1.34),x=Math.round((w-bw)/2),y=Math.round(h*.07),b=Math.round(15*s),sw=bw-2*b,sh=bh-2*b;
 const set=records.filter(e=>e.lang===lang&&e.target===device),folder=path.join(out,lang,device);await fs.mkdir(folder,{recursive:true});
 for(const [i,e] of set.entries()){
  let source=path.resolve(e.source),pic=sharp(source),title=e.title,lines=e.lines;
  if(lang==='vi'&&i<6){const m=await pic.metadata();pic=pic.extract({left:0,top:Math.round(m.height*.028125),width:m.width,height:m.height-Math.round(m.height*.05625)});}
  if(i===6){title=lang==='vi'?'Nhắc Thập trai & Thọ Khang':'Fasting and precept reminders';lines=lang==='vi'?['Thập trai · Thọ Khang Bảo Giám','Ngày vía Phật và Bồ Tát']:['Ten Fasting Days · Shou Kang Bao Jian','Buddha and Bodhisattva observances'];}
  if(i===7){source=path.join(root,`review-sources/${lang}-tablet-practice-fixed-light.jpg`);pic=sharp(source);title=lang==='vi'?'Công phu của tôi':'My Practice Journal';lines=lang==='vi'?['Theo dõi công phu theo','ngày, tuần, tháng, năm']:['Track your practice by','day, week, month and year.'];}
  const screen=await pic.resize(sw,sh,{fit:'contain',background:'#fafaf8'}).toBuffer();
  const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><text x="${w/2}" y="${h*.035}" text-anchor="middle" font-family="Segoe UI" font-size="${24*s}" fill="#6b4c2a">${lang==='vi'?'TU TẬP PHẬT PHÁP':'TU TAP · BUDDHIST PRACTICE'}</text><rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="${26*s}" fill="#1c1a15" stroke="#8a7b68" stroke-width="${3*s}"/><path d="M${w*.445} ${h*.828} H${w*.555}" stroke="#c8963e" stroke-width="${4*s}"/><text x="${w/2}" y="${h*.871}" text-anchor="middle" font-family="Segoe UI" font-size="${52*s}" font-weight="700" fill="#3e2c1a">${xml(title)}</text>${lines.map((l,j)=>`<text x="${w/2}" y="${h*(.907+j*.025)}" text-anchor="middle" font-family="Segoe UI" font-size="${32*s}" fill="#4a4033">${xml(l)}</text>`).join('')}${i===7?`<text x="${w/2}" y="${h*.955}" text-anchor="middle" font-family="Segoe UI" font-size="${20*s}" fill="#6b4c2a"></text>`:''}<text x="${w/2}" y="${h*.974}" text-anchor="middle" font-family="Segoe UI" font-size="${22*s}" fill="#6b4c2a">${String(i+1).padStart(2,'0')} / 08</text></svg>`);
  const dest=path.join(folder,`${String(i+1).padStart(2,'0')}-${i===7?'practice-journal':path.basename(e.file,'.png')}.jpg`);
  await sharp(path.join(base,'background.png')).resize(w,h).composite([{input:svg},{input:screen,left:x+b,top:y+b}]).flatten({background:'#fbf4e6'}).jpeg({quality:95}).toFile(dest);
  manifest.push({lang,device,file:dest,source,title,lines,width:w,height:h,bodyWidth:bw,bodyHeight:bh});
 }
 const th=Math.round(270*h/w),tiles=await Promise.all(manifest.filter(e=>e.lang===lang&&e.device===device).map(async(e,i)=>({input:await sharp(e.file).resize(270,th).toBuffer(),left:i%4*270,top:Math.floor(i/4)*th})));
 await sharp({create:{width:1080,height:2*th,channels:3,background:'#fbf4e6'}}).composite(tiles).png().toFile(path.join(out,`preview-${lang}-${device}.png`));
}
await fs.writeFile(path.join(out,'tablet-manifest.json'),JSON.stringify(manifest,null,2));
console.log('16 Vietnamese tablet review images generated; no uploads.');



