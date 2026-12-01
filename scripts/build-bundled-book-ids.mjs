import fs from 'node:fs';
import path from 'node:path';

const INPUT_PATH = path.resolve('src/lib/data/offline-bundled-articles.json');
const OUTPUT_PATH = path.resolve('src/lib/data/bundled-book-ids.json');

const raw = fs.readFileSync(INPUT_PATH, 'utf8');
const parsed = JSON.parse(raw);
const articles = Array.isArray(parsed) ? parsed : [];

const ids = Array.from(
  new Set(
    articles
      .filter((a) => Boolean(a?.has_muc_luc || Number(a?.so_tap || 0) > 0))
      .map((a) => String(a?.id || '').trim())
      .filter(Boolean)
  )
).sort((a, b) => a.localeCompare(b, 'en'));

fs.writeFileSync(OUTPUT_PATH, JSON.stringify(ids, null, 2) + '\n', 'utf8');
console.log(`✓ Wrote ${ids.length} bundled book IDs to ${path.relative(process.cwd(), OUTPUT_PATH)}`);
