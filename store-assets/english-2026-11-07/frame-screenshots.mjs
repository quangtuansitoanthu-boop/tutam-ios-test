import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.dirname(fileURLToPath(import.meta.url));
const background = '#fafaf8';
const records = [];
for (const device of ['iphone', 'ipad']) {
  const phone = device === 'iphone';
  const width = phone ? 1206 : 2064;
  const height = phone ? 2622 : 2752;
  const body = phone ? { x: 68, y: 121, w: 1070, h: 2380, r: 148 }
    : { x: 82, y: 126, w: 1900, h: 2500, r: 92 };
  const screen = phone ? { x: 92, y: 145, w: 1022, h: 2332, r: 126 }
    : { x: 132, y: 176, w: 1800, h: 2400, r: 48 };
  const content = phone ? { x: 92, y: 223, w: 1022, h: 2222 } : screen;
  const files = (await fs.readdir(path.join(root, `source-${device}`))).filter(f => f.endsWith('.jpg')).sort();
  await fs.mkdir(path.join(root, device), { recursive: true });
  for (const file of files) {
    const raster = await sharp(path.join(root, `source-${device}`, file))
      .resize(content.w, content.h, { fit: 'contain', background }).flatten({ background }).png().toBuffer();
    const png = raster.toString('base64');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="metal" x2="1" y2=".3"><stop stop-color="#67686b"/><stop offset=".18" stop-color="#b9babd"/><stop offset=".48" stop-color="#77787b"/><stop offset="1" stop-color="#b6b7ba"/></linearGradient>
        <filter id="shadow" x="-20%" y="-10%" width="140%" height="125%"><feDropShadow dx="0" dy="24" stdDeviation="24" flood-color="#25221c" flood-opacity=".22"/></filter>
        <clipPath id="screen"><rect x="${screen.x}" y="${screen.y}" width="${screen.w}" height="${screen.h}" rx="${screen.r}"/></clipPath>
      </defs>
      <rect width="100%" height="100%" fill="${background}"/>
      ${phone ? `<rect x="62" y="505" width="10" height="130" rx="5" fill="#77787b"/><rect x="62" y="665" width="10" height="180" rx="5" fill="#77787b"/><rect x="1134" y="640" width="10" height="245" rx="5" fill="#77787b"/>` : ''}
      <rect x="${body.x}" y="${body.y}" width="${body.w}" height="${body.h}" rx="${body.r}" fill="url(#metal)" filter="url(#shadow)"/>
      <rect x="${body.x + 5}" y="${body.y + 5}" width="${body.w - 10}" height="${body.h - 10}" rx="${body.r - 5}" fill="#111214"/>
      <g clip-path="url(#screen)">
        <rect x="${screen.x}" y="${screen.y}" width="${screen.w}" height="${screen.h}" fill="${background}"/>
        <image x="${content.x}" y="${content.y}" width="${content.w}" height="${content.h}" xlink:href="data:image/png;base64,${png}"/>
      </g>
      ${phone ? `<rect x="436" y="164" width="334" height="47" rx="24" fill="#111214"/><circle cx="735" cy="187" r="9" fill="#1b2030"/><rect x="431" y="2457" width="344" height="11" rx="6" fill="#111214"/>`
        : `<circle cx="1032" cy="151" r="9" fill="#242b3c"/><circle cx="1032" cy="151" r="4" fill="#0b1220"/>`}
    </svg>`;
    const destination = path.join(root, device, file.replace('.jpg', '.png'));
    await sharp(Buffer.from(svg)).flatten({ background }).removeAlpha().png().toFile(destination);
    const metadata = await sharp(destination).metadata();
    if (metadata.width !== width || metadata.height !== height || metadata.hasAlpha) throw new Error(destination);
    records.push({ device, file: path.relative(root, destination).replaceAll('\\', '/'), width, height, alpha: false });
  }
  const tileW = phone ? 200 : 240;
  const tileH = phone ? 435 : 320;
  await sharp({ create: { width: tileW * 4, height: tileH * 2, channels: 3, background } })
    .composite(await Promise.all(files.map(async (file, i) => ({
      input: await sharp(path.join(root, device, file.replace('.jpg', '.png'))).resize(tileW, tileH, { fit: 'contain', background }).toBuffer(),
      left: (i % 4) * tileW, top: Math.floor(i / 4) * tileH,
    })))).png().toFile(path.join(root, `preview-${device}.png`));
}
await fs.writeFile(path.join(root, 'image-manifest.json'), JSON.stringify(records, null, 2) + '\n');
console.log(`Verified ${records.length} device-framed PNGs, exact App Store sizes, no alpha.`);
