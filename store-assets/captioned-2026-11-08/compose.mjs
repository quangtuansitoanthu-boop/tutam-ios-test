import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const out = path.join(root, 'store-assets/captioned-2026-11-08');
const names = ['01-home-calendar','02-library','03-practice','04-talks','05-practice-tools','06-rosary','07-personal','08-guide'];
const captions = {
 vi: [
  ['Lịch Phật giáo mỗi ngày','Tra cứu lịch âm, ngày trai và ngày lễ'],
  ['Kho kinh sách','Tìm đọc kinh điển và sách Phật pháp'],
  ['Đồng hành tu tập','Nghi thức và hướng dẫn thực hành hằng ngày'],
  ['Nghe pháp thoại','Chọn bài giảng và âm thanh tu tập'],
  ['Công cụ tu tập','Thiền định, lễ Phật, chép kinh và danh hiệu'],
  ['Lần tràng hạt','Đếm câu niệm Phật theo từng hạt'],
  ['Góc cá nhân','Theo dõi công phu và tiếp tục nội dung đang đọc'],
  ['Hướng dẫn thực hành','Tìm hiểu tụng kinh, trì chú và niệm Phật']
 ],
 en: [
  ['Your Buddhist calendar','Explore lunar dates, fasting days and festivals'],
  ['Sutras and books','Find Buddhist scriptures and Dharma readings'],
  ['Daily Dharma practice','Rituals and guidance for your daily practice'],
  ['Listen to Dharma talks','Explore teachings and practice audio'],
  ['Tools for your practice','Meditation, prostrations and mindful copying'],
  ['Digital rosary beads','Count Buddha recitations bead by bead'],
  ['Your personal space','Follow your practice and continue reading'],
  ['Practical guidance','Learn sutra chanting, mantras and recitation']
 ]
};
const xml = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const manifest = [];
for (const lang of ['vi','en']) {
 for (const device of ['phone','tablet']) {
  const folder = path.join(out,lang,device);
  await fs.mkdir(folder,{recursive:true});
  for (const [i,name] of names.entries()) {
   const source = lang === 'vi'
    ? path.join(root,'store-assets/native-2026-11-04',device==='phone'?'google-phone':'google-tablet',`${device==='tablet'?'tablet-':''}${name}.png`)
    : path.join(root,'store-assets/english-2026-11-07',device==='phone'?'source-iphone':'source-ipad',`${name}.jpg`);
   const meta = await sharp(source).metadata();
   // VI legacy capture includes synthetic OS chrome. Keep only app pixels.
   const crop = lang === 'vi' ? {left:0,top:Math.round(meta.height*.028125),width:meta.width,height:meta.height-Math.round(meta.height*.05625)} : {left:0,top:0,width:meta.width,height:meta.height};
   const screen = await sharp(source).extract(crop).resize({width:device==='phone'?830:920,height:1430,fit:'inside'}).png().toBuffer();
   const size = await sharp(screen).metadata();
   const x = Math.round((1080-size.width)/2), y = 110;
   const [title,subtitle] = captions[lang][i];
   const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><rect x="${x-10}" y="${y-10}" width="${size.width+20}" height="${size.height+20}" rx="28" fill="#6b4c2a"/><text x="540" y="64" text-anchor="middle" fill="#6b4c2a" font-family="Segoe UI" font-size="24" font-weight="600">${lang==='vi'?'TU TẬP PHẬT PHÁP':'TU TAP · BUDDHIST PRACTICE'}</text><path d="M480 1602 H600" stroke="#c8963e" stroke-width="4"/><text x="540" y="1690" text-anchor="middle" fill="#3e2c1a" font-family="Segoe UI" font-size="54" font-weight="700">${xml(title)}</text><text x="540" y="1760" text-anchor="middle" fill="#4a4033" font-family="Segoe UI" font-size="34">${xml(subtitle)}</text><text x="540" y="1855" text-anchor="middle" fill="#6b4c2a" font-family="Segoe UI" font-size="22">${String(i+1).padStart(2,'0')} / 08</text></svg>`);
   const file = path.join(folder,`${lang}-${device}-${name}.png`);
   const composed = await sharp(path.join(out,'background.png')).resize(1080,1920).composite([{input:svg},{input:screen,left:x,top:y}]).png().toBuffer();
   await sharp(composed).flatten({background:'#fbf4e6'}).removeAlpha().png().toFile(file);
   const final = await sharp(file).metadata();
   const stat = await fs.stat(file);
   if(final.width!==1080||final.height!==1920||final.hasAlpha||stat.size>8*1024*1024) throw Error(`Invalid ${file}`);
   manifest.push({file:path.relative(out,file),source:path.relative(root,source),title,subtitle,width:1080,height:1920,bytes:stat.size});
  }
  const previews = await Promise.all(names.map(async name=>({input:await sharp(path.join(folder,`${lang}-${device}-${name}.png`)).resize(270,480).toBuffer()})));
  await sharp({create:{width:1080,height:960,channels:3,background:'#fbf4e6'}}).composite(previews.map((p,i)=>({...p,left:(i%4)*270,top:Math.floor(i/4)*480}))).png().toFile(path.join(out,`preview-${lang}-${device}.png`));
 }
}
await fs.writeFile(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));
console.log(`PASS: ${manifest.length} captioned PNGs, 1080x1920, RGB, each <8MB; 4 contact sheets.`);
