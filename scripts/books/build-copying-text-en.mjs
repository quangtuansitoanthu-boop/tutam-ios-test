/**
 * Build immutable English copying editions from the checked-in English sutra files
 * (static/offline-data/chapters-en/*.json and static/offline-data/articles-en.json).
 *
 * Preserves centered headings/verses ({align:center|...}), bold titles (**...**),
 * and parenthetical guidance while keeping block sizes bounded (<= 155 words)
 * and chapter counts aligned with COPYING_BOOKS (13, 28, 10, 1).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DEST = path.join(ROOT, 'src/lib/data/scripture-copying');

const HTML_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
};

function decodeEntities(text) {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, entity) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : full;
    }
    if (entity.startsWith('#')) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : full;
    }
    return HTML_ENTITIES[entity] ?? full;
  });
}

function cleanPlainText(text) {
  return decodeEntities(text)
    // Remove bell markers (C) per presentation rules
    .replace(/\(\s*C\s*\)/g, '')
    // Clean stray markdown italics around parentheses like *(...)*
    .replace(/\*\(([^)]+)\)\*/g, '($1)')
    // Avoid stray braces/asterisks colliding with copying markup
    .replace(/[{}]/g, (ch) => (ch === '{' ? '(' : ')'))
    .replace(/\*{2,}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractStyledParagraphs(html) {
  const normalized = html
    .replace(/\r\n?/g, '\n')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<hr\b[^>]*\/?>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n');

  const paragraphs = [];
  const blockRe = /<(p|h2|h3|h4)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = blockRe.exec(normalized)) !== null) {
    const tag = match[1].toLowerCase();
    const attrs = match[2] || '';
    const inner = match[3] || '';
    const isHeading = tag === 'h2' || tag === 'h3' || tag === 'h4';
    const isCenter = isHeading || /text-align\s*:\s*center/i.test(attrs);
    const lines = inner.split('\n');
    for (const rawLine of lines) {
      const stripped = rawLine
        .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, '')
        .replace(/<\/?(?:span|em|i|div|a)\b[^>]*>/gi, '');
      const hasStrong = /<strong\b/i.test(stripped);
      const plain = cleanPlainText(stripped.replace(/<[^>]+>/g, ''));
      if (!plain) continue;
      // Wrap bold headings/titles cleanly without nested **
      const boldOnly = isHeading || (hasStrong && cleanPlainText(stripped.replace(/<strong\b[^>]*>[\s\S]*?<\/strong>/gi, '').replace(/<[^>]+>/g, '')) === '');
      const formattedText = boldOnly ? `**${plain}**` : plain;
      const wrapped = isCenter ? `{align:center|${formattedText}}` : formattedText;
      const wordCount = plain.split(/\s+/).filter(Boolean).length;
      paragraphs.push({ text: wrapped, plain, isCenter, boldOnly, wordCount });
    }
  }
  return paragraphs;
}

function packParagraphsToBlocks(paragraphs, maxWords = 155) {
  const blocks = [];
  let pending = [];
  let pendingWords = 0;

  const flush = () => {
    if (!pending.length) return;
    blocks.push(pending.join('\n'));
    pending = [];
    pendingWords = 0;
  };

  for (const para of paragraphs) {
    if (para.wordCount <= maxWords) {
      if (pendingWords > 0 && pendingWords + para.wordCount > maxWords) {
        flush();
      }
      pending.push(para.text);
      pendingWords += para.wordCount;
      continue;
    }

    // Split oversized single paragraph on word boundaries while keeping formatting balanced
    flush();
    const words = para.plain.split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i += maxWords) {
      const chunk = words.slice(i, i + maxWords).join(' ');
      const formatted = para.boldOnly ? `**${chunk}**` : chunk;
      blocks.push(para.isCenter ? `{align:center|${formatted}}` : formatted);
    }
  }
  flush();
  return blocks;
}

function buildMultiChapterBook({ id, title, articleId, mergeOpeningAndClosing = false }) {
  const sourcePath = path.join(ROOT, 'static/offline-data/chapters-en', `${articleId}.json`);
  const rows = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
  const sorted = [...rows].sort((a, b) => a.so_thu_tu - b.so_thu_tu);

  let chapters = [];
  if (mergeOpeningAndClosing) {
    const openingRow = sorted.find((row) => row.so_thu_tu === -1);
    const closingRow = sorted.find((row) => row.so_thu_tu === 13);
    const bodyRows = sorted.filter((row) => row.so_thu_tu >= 0 && row.so_thu_tu <= 12);
    const openingBlocks = openingRow ? packParagraphsToBlocks(extractStyledParagraphs(openingRow.noi_dung)) : [];
    const closingBlocks = closingRow ? packParagraphsToBlocks(extractStyledParagraphs(closingRow.noi_dung)) : [];

    chapters = bodyRows.map((row, index) => {
      const bodyBlocks = packParagraphsToBlocks(extractStyledParagraphs(row.noi_dung));
      let blocks = bodyBlocks;
      if (index === 0 && openingBlocks.length) {
        blocks = [...openingBlocks, ...bodyBlocks];
      } else if (index === bodyRows.length - 1 && closingBlocks.length) {
        blocks = [...bodyBlocks, ...closingBlocks];
      }
      if (!blocks.length) throw new Error(`Empty blocks for ${id} chapter ${index + 1}`);
      return {
        number: index + 1,
        title: cleanPlainText(row.tieu_de),
        blocks,
      };
    });
  } else {
    chapters = sorted.map((row, index) => {
      const blocks = packParagraphsToBlocks(extractStyledParagraphs(row.noi_dung));
      if (!blocks.length) throw new Error(`Empty blocks for ${id} chapter ${index + 1}`);
      return {
        number: index + 1,
        title: cleanPlainText(row.tieu_de),
        blocks,
      };
    });
  }

  const canonical = JSON.stringify(chapters);
  const version = 'en-v1-' + crypto.createHash('sha256').update(canonical).digest('hex').slice(0, 20);
  const payload = { id, title, articleId, version, chapters };
  fs.writeFileSync(path.join(DEST, `${id}-en.json`), JSON.stringify(payload) + '\n', 'utf8');
  const totalBlocks = chapters.reduce((sum, ch) => sum + ch.blocks.length, 0);
  console.log(`${id}-en.json: ${chapters.length} chapters, ${totalBlocks} blocks, version=${version}`);
  if (mergeOpeningAndClosing) {
    const openingRow = sorted.find((row) => row.so_thu_tu === -1);
    const closingRow = sorted.find((row) => row.so_thu_tu === 13);
    const openingCount = openingRow ? packParagraphsToBlocks(extractStyledParagraphs(openingRow.noi_dung)).length : 0;
    const closingCount = closingRow ? packParagraphsToBlocks(extractStyledParagraphs(closingRow.noi_dung)).length : 0;
    console.log(`  dia-tang-en boundaries: openingBlocks=${openingCount}, ch13TotalBlocks=${chapters[12].blocks.length}, closingStartBlock=${chapters[12].blocks.length - closingCount}`);
  }
}

function buildSingleArticleBook({ id, title, articleId }) {
  const articles = JSON.parse(fs.readFileSync(path.join(ROOT, 'static/offline-data/articles-en.json'), 'utf8'));
  const article = articles[articleId];
  if (!article?.noi_dung) throw new Error(`Missing English article ${articleId}`);
  const blocks = packParagraphsToBlocks(extractStyledParagraphs(article.noi_dung));
  const chapters = [{ number: 1, title: cleanPlainText(article.tieu_de || title), blocks }];
  const canonical = JSON.stringify(chapters);
  const version = 'en-v1-' + crypto.createHash('sha256').update(canonical).digest('hex').slice(0, 20);
  const payload = { id, title, articleId, version, chapters };
  fs.writeFileSync(path.join(DEST, `${id}-en.json`), JSON.stringify(payload) + '\n', 'utf8');
  console.log(`${id}-en.json: 1 chapter, ${blocks.length} blocks, version=${version}`);
}

buildMultiChapterBook({
  id: 'dia-tang',
  title: 'Ksitigarbha Bodhisattva Past Vows Sutra',
  articleId: 'tt_1780910773084',
  mergeOpeningAndClosing: true,
});
buildMultiChapterBook({
  id: 'phap-hoa',
  title: 'Lotus Sutra',
  articleId: 'book_1787189827026_8b568f64',
});
buildMultiChapterBook({
  id: 'lang-nghiem',
  title: 'Shurangama Sutra',
  articleId: 'book_1788482371938_34f43522',
});
buildSingleArticleBook({
  id: 'duoc-su',
  title: 'MEDICINE MASTER BUDDHA SUTRA',
  articleId: 'tt_kinh_duoc_su',
});
