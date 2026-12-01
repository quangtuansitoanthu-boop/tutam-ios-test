import fs from 'fs';

const chaps = JSON.parse(fs.readFileSync('static/offline-data/chapters/tuyen-tap-phap-facebook-quang-tu.json', 'utf8'));
const urls = [];
for (const c of chaps) {
  const m = (c.noi_dung || '').match(/https:\/\/media\.quangtu\.vn\/videos\/[^\s"'<>]+\.mp4/gi);
  if (m) m.forEach(u => { if (!urls.includes(u)) urls.push(u); });
}

let total = 0;
for (const u of urls) {
  try {
    const r = await fetch(u, { method: 'HEAD' });
    const sz = Number(r.headers.get('content-length') || 0);
    console.log(u.split('/').pop(), (sz / 1024 / 1024).toFixed(2), 'MB');
    total += sz;
  } catch (e) {
    console.error('Failed', u, e.message);
  }
}
console.log('TOTAL:', (total / 1024 / 1024).toFixed(2), 'MB');
