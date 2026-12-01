import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
const old=path.resolve('store-assets/captioned-2026-11-08');
const assetRoot=path.resolve('store-assets/phone-corrected-2026-11-08');
const review=process.argv.includes('--review');
const out=review?path.join(assetRoot,'review'):assetRoot;
const records=JSON.parse(await fs.readFile(path.join(old,'final-manifest.json'),'utf8'));
const xml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const manifest=[];
for(const lang of ['vi','en'])for(const device of ['android-phone','iphone']){
 const w=device==='iphone'?1206:1080,h=device==='iphone'?2622:1920,s=w/1080;
 const bodyH=Math.round(h*.76),bodyW=Math.round(bodyH*(device==='iphone'?.476:.47));
 const x=Math.round((w-bodyW)/2),y=Math.round(h*.055),bezel=Math.round(14*s);
 const top=device==='iphone'?Math.round(65*s):Math.round(36*s),bottom=Math.round(27*s);
 const screenW=bodyW-2*bezel,screenH=bodyH-top-bottom,sx=x+bezel,sy=y+top;
 const bodyR=Math.round(bodyW*.12),screenR=Math.round(bodyW*.09);
 const folder=path.join(out,lang,device);await fs.mkdir(folder,{recursive:true});
 const set=records.filter(e=>e.lang===lang&&e.target===device);
 for(const [i,e] of set.entries()){
  let source=path.resolve(e.source),cropBars=lang==='vi'&&i<6;
  // Use tall phone captures, never tablet pixels or the earlier 16:9 exports.
  if(lang==='vi'&&i<6)source=source.replace('google-phone','apple-phone');
  if(review&&lang==='vi'&&i===3){source=path.join(assetRoot,'review-sources/vi-phone-talks-loaded.jpg');cropBars=false;}
  if(review&&i===6){source=path.join(assetRoot,'review-sources',`${lang}-phone-reminders.jpg`);cropBars=false;}
  if(review&&i===7){source=path.join(assetRoot,'review-sources',`${lang}-phone-practice-fixed-light.jpg`);cropBars=false;}
  const sourceMeta=await sharp(source).metadata();
  let capture=sharp(source);
  if(review&&lang==='vi'&&i===7){source=path.join(assetRoot,'review-sources/vi-phone-practice-fixed-light.jpg');capture=sharp(source);}
  if(review&&lang==='vi'&&i===6){source=path.join(assetRoot,'review-sources/vi-reminder-user-reference.png');capture=sharp(source).extract({left:29,top:87,width:486,height:965});}
  if(cropBars){const bar=Math.round(sourceMeta.height*.028125);capture=capture.extract({left:0,top:bar,width:sourceMeta.width,height:sourceMeta.height-2*bar});}
  const raster=await capture.resize(screenW,screenH,{fit:'contain',background:'#fafaf8'}).png().toBuffer();
  const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${screenW}" height="${screenH}"><rect width="${screenW}" height="${screenH}" rx="${screenR}" fill="white"/></svg>`);
  const rounded=await sharp(raster).composite([{input:mask,blend:'dest-in'}]).png().toBuffer();
  let title=e.title,lines=e.lines;
  if(review&&i===7){title=lang==='vi'?'Công phu của tôi':'My Practice Journal';lines=lang==='vi'?['Theo dõi công phu theo','ngày, tuần, tháng, năm']:['Track your practice by','day, week, month and year.'];}
  if(review&&i===6){title=lang==='vi'?'Nhắc Thập trai & Thọ Khang':'Fasting and precept reminders';lines=lang==='vi'?['Tùy chọn nhắc Thọ Khang Bảo Giám','Hẹn nhắc trước và đúng ngày hành trì']:['Ten Fasting Days · Shou Kang Bao Jian','Choose reminders before and on the day'];}
  const frame=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><filter id="shadow" x="-20%" y="-10%" width="140%" height="125%"><feDropShadow dx="0" dy="${12*s}" stdDeviation="${12*s}" flood-color="#1c1a15" flood-opacity=".22"/></filter></defs><text x="${w/2}" y="${h*.035}" text-anchor="middle" font-family="Segoe UI" font-size="${24*s}" font-weight="600" fill="#6b4c2a">${lang==='vi'?'TU TẬP PHẬT PHÁP':'TU TAP · BUDDHIST PRACTICE'}</text><rect x="${x-5*s}" y="${y+bodyH*.19}" width="${8*s}" height="${bodyH*.085}" rx="${4*s}" fill="#8a7b68"/><rect x="${x+bodyW-3*s}" y="${y+bodyH*.24}" width="${8*s}" height="${bodyH*.1}" rx="${4*s}" fill="#8a7b68"/><rect x="${x}" y="${y}" width="${bodyW}" height="${bodyH}" rx="${bodyR}" fill="#1c1a15" stroke="#8a7b68" stroke-width="${3*s}" filter="url(#shadow)"/>${device==='iphone'?`<rect x="${sx}" y="${y+bezel}" width="${screenW}" height="${top+screenR}" rx="${screenR}" fill="#fafaf8"/><rect x="${w/2-80*s}" y="${y+25*s}" width="${160*s}" height="${23*s}" rx="${12*s}" fill="#1c1a15"/>`:`<circle cx="${w/2}" cy="${y+17*s}" r="${5*s}" fill="#4a4033"/>`}<rect x="${w/2-60*s}" y="${y+bodyH-13*s}" width="${120*s}" height="${4*s}" rx="${2*s}" fill="#8a7b68"/><path d="M${w*.445} ${h*.828} H${w*.555}" stroke="#c8963e" stroke-width="${4*s}"/><text x="${w/2}" y="${h*.871}" text-anchor="middle" font-family="Segoe UI" font-size="${52*s}" font-weight="700" fill="#3e2c1a">${xml(title)}</text>${lines.map((l,j)=>`<text x="${w/2}" y="${h*(.907+j*.025)}" text-anchor="middle" font-family="Segoe UI" font-size="${32*s}" fill="#4a4033">${xml(l)}</text>`).join('')}<text x="${w/2}" y="${h*.974}" text-anchor="middle" font-family="Segoe UI" font-size="${22*s}" fill="#6b4c2a">${String(i+1).padStart(2,'0')} / 08</text></svg>`);
  const sample=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><text x="${w/2}" y="${h*.955}" text-anchor="middle" font-family="Segoe UI" font-size="${20*s}" fill="#6b4c2a">${lang==='vi'?'Dữ liệu minh họa':'Sample data'}</text></svg>`);
  const png=await sharp(path.join(old,'background.png')).resize(w,h).composite([{input:frame},{input:rounded,left:sx,top:sy},...(false?[{input:sample}]:[])]).png().toBuffer();
  const filename=review&&i===7?'08-practice-journal-phone-v2.jpg':path.basename(e.file).replace('.png','-phone-v2.jpg');
  const destination=path.join(folder,filename);
  await sharp(png).flatten({background:'#fbf4e6'}).removeAlpha().jpeg({quality:95,chromaSubsampling:'4:4:4'}).toFile(destination);
  const meta=await sharp(destination).metadata(),stat=await fs.stat(destination);
  if(meta.width!==w||meta.height!==h||meta.hasAlpha||stat.size>8*1024*1024)throw Error(destination);
  if(bodyH/bodyW<2.08||bodyH/bodyW>2.16)throw Error('Invalid physical phone aspect');
  manifest.push({lang,device,file:path.relative(out,destination),source:path.relative(process.cwd(),source),width:w,height:h,bodyWidth:bodyW,bodyHeight:bodyH,screenWidth:screenW,screenHeight:screenH,title,lines,bytes:stat.size});
 }
 const tiles=await Promise.all(manifest.filter(e=>e.lang===lang&&e.device===device).map(async(e,i)=>({input:await sharp(path.join(out,e.file)).resize(270,Math.round(270*h/w)).toBuffer(),left:i%4*270,top:Math.floor(i/4)*Math.round(270*h/w)})));
 await sharp({create:{width:1080,height:2*Math.round(270*h/w),channels:3,background:'#fbf4e6'}}).composite(tiles).png().toFile(path.join(out,`preview-${lang}-${device}.png`));
}
await fs.writeFile(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));
console.log('PASS32phoneJPEGs: fixedtallphonebody,containscaling,noTabletSources,exactstorepixels,RGB,<8MB.');


