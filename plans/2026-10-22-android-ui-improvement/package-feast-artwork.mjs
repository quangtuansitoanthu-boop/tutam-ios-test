import fs from 'node:fs';
import sharp from 'sharp';
const research=JSON.parse(fs.readFileSync(new URL('./feast-image-research.json',import.meta.url)));
const selections={
  'chuan-de':'File:Cundi Bodhisattva - Small.jpeg',
  'nhien-dang':"File:'Dipankara Buddha', Nepal, Norton Simon Museum (cropped).JPG",
  'ca-diep':'File:China, Hebei province, Southern Xiangtangshan caves, Northern Qi dynasty - Standing Disciple Mahakasyapa Holding a Cylindrical Reliquary - 1972.166 - Cleveland Museum of Art.tif',
  'a-nan':'File:Northern Qi Statue of Ananda.jpg',
  'bo-de-dat-ma':'File:Hakuin Ekaku - Half-length Portrait of Bodhidharma - 2018.66.1 - Minneapolis Institute of Art.jpg',
  'tran-nhan-tong':'File:Trần Nhân Tông.jpg',
  'thich-quang-duc':'File:Thích Quảng Đức cropped.jpg',
  'ho-phap':'File:SZ 深圳 Shenzhen 龍崗 Longgang 雅寶公園 Yabao Park 般若禪寺 Prajna Temple 天王殿 Hall of Heavenly Kings Skanda Buddhism holding weapon March 2025 R12S 01.jpg',
  'gia-lam':'File:Sitting statues of Guan Yu, Kaifu Temple.jpg',
};
const credits=[];
fs.mkdirSync('static/images/calendar/feasts',{recursive:true});
for(const [id,title] of Object.entries(selections)){
 const file=research.find(row=>row.id===id)?.files.find(row=>row.title===title);
 if(!file)throw new Error(`Missing metadata ${id}`);
 const license=file.extmetadata?.LicenseShortName?.value;
 if(!['CC0','Public domain'].includes(license) && !(id==='thich-quang-duc' && license==='CC BY 3.0'))throw new Error(`Review license ${id}: ${license}`);
 const response=await fetch(file.thumburl||file.url,{headers:{'User-Agent':'TuTamCalendarAssetResearch/1.0'}});
 if(!response.ok)throw new Error(`${id} download ${response.status}`);
 const buffer=Buffer.from(await response.arrayBuffer());
 const path=`static/images/calendar/feasts/${id}.webp`;
 await sharp(buffer,{animated:false}).resize({width:600,height:900,fit:'inside',withoutEnlargement:true}).webp({quality:78,effort:6}).toFile(path);
 credits.push({id,path:path.replace('static',''),title,source:file.descriptionurl,author:file.extmetadata?.Artist?.value,license,description:file.extmetadata?.ImageDescription?.value,bytes:fs.statSync(path).size});
 console.log(id,fs.statSync(path).size);
}
fs.writeFileSync('static/images/calendar/feast-credits.json',JSON.stringify(credits,null,2));
