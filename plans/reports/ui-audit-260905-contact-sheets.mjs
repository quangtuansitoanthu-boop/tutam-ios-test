import sharp from 'sharp';
const dir = new URL(process.env.UI_AUDIT_OUTPUT ?? './ui-audit-260905/', import.meta.url);
const groups = [['home','phap-thoai','tu-tap','huong-dan'],['tien-do-tu-tap','trich-dan-cua-toi','admin','admin-settings'],['admin-practice','admin-books','admin-analytics','admin-community'],['admin-members']];
for (const [index,routes] of groups.entries()) {
  const layers = [];
  for (const [row,route] of routes.entries()) for (const [col,mode] of ['desktop-light','desktop-dark','mobile-light','mobile-dark'].entries()) {
    const file = new URL(`${mode}-${route}.png`,dir).pathname;
    const {width,height} = await sharp(file).metadata();
    const buffer = await sharp(file).extract({left:0,top:0,width,height:Math.min(height,mode.startsWith('mobile')?1100:1000)}).resize({width:420,height:470,fit:'contain',background:'#808080'}).toBuffer();
    layers.push({input:buffer,left:col*420,top:row*500+30});
    const text=Buffer.from(`<svg width="420" height="30"><rect width="420" height="30" fill="white"/><text x="8" y="21" font-size="15">${mode}: ${route}</text></svg>`);
    layers.push({input:text,left:col*420,top:row*500});
  }
  await sharp({create:{width:1680,height:routes.length*500,channels:3,background:'#808080'}}).composite(layers).png().toFile(new URL(`contact-sheet-${index+1}.png`,dir).pathname);
}
