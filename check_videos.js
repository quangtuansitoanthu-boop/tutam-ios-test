import fs from 'fs';

const chaps = JSON.parse(fs.readFileSync('static/offline-data/chapters/tuyen-tap-phap-facebook-quang-tu.json', 'utf8'));
const list = [];
for (const c of chaps) {
  const content = c.noi_dung || '';
  const mp4 = content.match(/https?:\/\/[^\s"'<>]+\.(?:mp4|webm)/gi);
  if (mp4) {
    mp4.forEach(u => {
      if (!list.includes(u)) list.push(u);
    });
  }
}

console.log('Unique video URLs:', list.length);
console.log(list);
