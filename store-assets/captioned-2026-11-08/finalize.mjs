import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
const base=path.resolve('store-assets/captioned-2026-11-08');
const original=JSON.parse(await fs.readFile(path.join(base,'manifest.json'),'utf8'));
const groups=[['android-phone','phone',1080,1920],['android-tablet','tablet',1440,2560],['iphone','phone',1206,2622],['ipad','tablet',2064,2752]];
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const all=[];
for(const lang of ['vi','en'])for(const [target,kind,w,h] of groups){
 const entries=original.filter(x=>x.file.replaceAll('\\','/').startsWith(`${lang}/${kind}/`));
 const dir=path.join(base,'final',lang,target);await fs.mkdir(dir,{recursive:true});
 for(const [i,e] of entries.entries()){
  let source=path.resolve(e.source),title=e.title,lines=[e.subtitle],crop=lang==='vi';
  if(lang==='vi'&&target==='iphone')source=source.replace('google-phone','apple-phone');
  if(i===6){source=path.join(base,'source-extra',`${lang}-${kind}-calendar.jpg`);crop=false;title=lang==='vi'?'Nhắc ngày hành trì':'Buddhist observance days';lines=lang==='vi'?['Thập trai · Thọ Khang Bảo Giám','Ngày vía chư Phật và Bồ Tát']:['Fasting days · Tho Khang Bao Giam','Buddha and Bodhisattva observances'];}
  if(i===7){source=path.join(base,'source-extra',`${lang}-${kind}-personal.jpg`);crop=false;title=lang==='vi'?'Ngày lễ cá nhân':'Personal anniversaries';lines=lang==='vi'?['Lưu ngày giỗ, ngày quy y và phát nguyện','Nhắc theo lịch âm hoặc lịch dương']:['Remember memorials, refuge days and vows','Set reminders by the lunar or solar calendar'];}
  const meta=await sharp(source).metadata();
  let pic=sharp(source);if(crop)pic=pic.extract({left:0,top:Math.round(meta.height*.028125),width:meta.width,height:meta.height-Math.round(meta.height*.05625)});
  const maxH=Math.round(h*.735),maxW=Math.round(w*(kind==='phone'?.78:.88));
  const screen=await pic.resize({width:maxW,height:maxH-72,fit:'inside'}).png().toBuffer();
  const m=await sharp(screen).metadata(),s=w/1080,edge=Math.round(16*s),topSpace=Math.round((target==='iphone'?72:34)*s),bottomSpace=Math.round(25*s);
  const fw=m.width+edge*2,fh=m.height+topSpace+bottomSpace;
  const x=Math.round((w-fw)/2),y=Math.round(h*.068+(maxH-fh)/2),sx=x+edge,sy=y+topSpace;
  const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><filter id="sh" x="-25%" y="-10%" width="150%" height="130%"><feDropShadow dx="0" dy="${8*s}" stdDeviation="${9*s}" flood-color="#1c1a15" flood-opacity=".22"/></filter></defs><rect x="${x}" y="${y}" width="${fw}" height="${fh}" rx="${kind==='phone'?44*s:30*s}" fill="#1c1a15" stroke="#8a7b68" stroke-width="${3*s}" filter="url(#sh)"/><rect x="${x+fw/2-25*s}" y="${y+12*s}" width="${50*s}" height="${5*s}" rx="${3*s}" fill="#4a4033"/><circle cx="${x+fw/2+40*s}" cy="${y+14*s}" r="${3*s}" fill="#4a4033"/><rect x="${x+fw/2-55*s}" y="${y+fh-13*s}" width="${110*s}" height="${4*s}" rx="${2*s}" fill="#8a7b68"/><text x="${w/2}" y="${h*.035}" text-anchor="middle" fill="#6b4c2a" font-family="Segoe UI" font-size="${24*s}" font-weight="600">${lang==='vi'?'TU TẬP PHẬT PHÁP':'TU TAP · BUDDHIST PRACTICE'}</text><path d="M${w*.445} ${h*.828} H${w*.555}" stroke="#c8963e" stroke-width="${4*s}"/><text x="${w/2}" y="${h*.871}" text-anchor="middle" fill="#3e2c1a" font-family="Segoe UI" font-size="${52*s}" font-weight="700">${esc(title)}</text>${lines.map((line,j)=>`<text x="${w/2}" y="${h*(.907+j*.025)}" text-anchor="middle" fill="#4a4033" font-family="Segoe UI" font-size="${32*s}">${esc(line)}</text>`).join('')}<text x="${w/2}" y="${h*.974}" text-anchor="middle" fill="#6b4c2a" font-family="Segoe UI" font-size="${22*s}">${String(i+1).padStart(2,'0')} / 08</text></svg>`);
  const file=`${String(i+1).padStart(2,'0')}-${['home-calendar','library','practice','talks','practice-tools','rosary','observance-reminders','personal-anniversaries'][i]}-${lang}-${target}.png`;
  const deviceDetails=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${target==='iphone'?`<rect x="${sx}" y="${y+edge}" width="${m.width}" height="${topSpace-edge+1}" rx="${20*s}" fill="#fafaf8"/><rect x="${w/2-92*s}" y="${y+27*s}" width="${184*s}" height="${25*s}" rx="${13*s}" fill="#1c1a15"/>`:`<rect x="${w/2-34*s}" y="${y+6*s}" width="${80*s}" height="${18*s}" fill="#1c1a15"/><circle cx="${w/2}" cy="${y+14*s}" r="${4*s}" fill="#4a4033"/>`}</svg>`);
  const result=await sharp(path.join(base,'background.png')).resize(w,h).composite([{input:svg},{input:deviceDetails},{input:screen,left:sx,top:sy}]).png().toBuffer();
  await sharp(result).flatten({background:'#fbf4e6'}).removeAlpha().png().toFile(path.join(dir,file));
  const check=await sharp(path.join(dir,file)).metadata(),stat=await fs.stat(path.join(dir,file));
  if(check.width!==w||check.height!==h||check.hasAlpha||stat.size>8*1024*1024)throw Error(file);
  all.push({lang,target,file:path.relative(base,path.join(dir,file)),source:path.relative(process.cwd(),source),title,lines,width:w,height:h,bytes:stat.size});
 }
 const files=all.filter(x=>x.lang===lang&&x.target===target);
 const thumbH=Math.round(270*h/w);
 const thumbnails=await Promise.all(files.map(async(e,i)=>({input:await sharp(path.join(base,e.file)).resize(270,thumbH).toBuffer(),left:i%4*270,top:Math.floor(i/4)*thumbH})));
 await sharp({create:{width:1080,height:thumbH*2,channels:3,background:'#fbf4e6'}}).composite(thumbnails).png().toFile(path.join(base,`final-preview-${lang}-${target}.png`));
}
await fs.writeFile(path.join(base,'final-manifest.json'),JSON.stringify(all,null,2));
console.log(`PASS ${all.length} device-specific assets; dimensions/RGB/<8MB validated.`);
