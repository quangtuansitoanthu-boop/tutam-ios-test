import { beforeAll, describe, expect, it } from 'vitest';
import { copyBookEditionKeys, loadCopyBook } from '../../../src/lib/browser/scripture-copying-sources';
import layouts from '../../../src/lib/data/scripture-copying/layouts.json';
import { copySourceLayoutLines, type CopySourceLine } from '../../../src/lib/domain/practice/copying-formatting';
import { copyingSentences } from '../../../src/lib/domain/practice/copying-follow';
import {
  alignGhostRuns, clipGhostRuns, formatGhostRuns, nextGhostTraceText, reconcileGhostTyping,
} from '../../../src/lib/domain/practice/copying-ghost-format';
import { formatTypedCopy, type TypedRun } from '../../../src/lib/domain/practice/copying-typed-format';
import { COPYING_BOOKS, withoutCopyNotes, type CopyBook } from '../../../src/lib/domain/practice/scripture-copying';

type Style = { line: number; align: CopySourceLine['align']; bold: boolean; uppercase: boolean };
type Word = Style & { text: string; start: number; end: number };
type Span = { start: number; end: number; line: number; align: CopySourceLine['align']; bold: boolean };
const wordPattern = /[\p{L}\p{M}\p{N}]+/gu;
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/gu, 'd');
const mixedCase = (text: string) => Array.from(text).map((character, index) => index % 2
  ? character.toLocaleUpperCase('vi') : character.toLocaleLowerCase('vi')).join('');
const variants = [
  { name: 'NFC', apply: (text: string) => text.normalize('NFC') },
  { name: 'NFD', apply: (text: string) => text.normalize('NFD') },
  { name: 'accentless mixed case', apply: (text: string) => mixedCase(plain(text)) },
] as const;
const style = ({ line, align, bold, uppercase }: Style): Style => ({ line, align, bold, uppercase });
const signature = (word: Word) => ({ text: word.text, ...style(word) });

/** Structural source projection only: no search, matching, or cursor advancement. */
function sourceWordOracle(source: CopySourceLine[]): Array<Omit<Word, 'start' | 'end'>> {
  let text = '', previousParagraph: number | undefined;
  const spans: Span[] = [];
  for (const [index, sentence] of source.entries()) {
    const line = sentence.paragraph ?? index;
    if (previousParagraph !== undefined && previousParagraph !== line) text += '\n';
    for (const part of sentence.parts) {
      spans.push({ start: text.length, end: text.length + part.text.length, line, align: sentence.align, bold: part.bold });
      text += part.text;
    }
    previousParagraph = line;
  }
  const visible = withoutCopyNotes(text);
  const paragraphs = new Map<number, string>();
  for (const span of spans) paragraphs.set(span.line,
    (paragraphs.get(span.line) ?? '') + visible.slice(span.start, span.end));
  let spanIndex = 0;
  return [...visible.matchAll(wordPattern)].map(match => {
    while (spans[spanIndex].end <= match.index!) spanIndex++;
    const span = spans[spanIndex], paragraph = paragraphs.get(span.line)!;
    return { text: match[0], line: span.line, align: span.align, bold: span.bold,
      uppercase: paragraph === paragraph.toLocaleUpperCase('vi') && paragraph !== paragraph.toLocaleLowerCase('vi') };
  });
}

function wordsInRuns(runs: TypedRun[]): Word[] {
  const spans = runs.map(run => ({ ...run, uppercase: run.uppercase === true, start: 0, end: 0 }));
  let text = '';
  for (const span of spans) {
    span.start = text.length; text += span.text; span.end = text.length;
  }
  let spanIndex = 0;
  return [...text.matchAll(wordPattern)].map(match => {
    while (spans[spanIndex].end <= match.index!) spanIndex++;
    return { text: match[0], start: match.index!, end: match.index! + match[0].length, ...style(spans[spanIndex]) };
  });
}

function projection(source: CopySourceLine[]) {
  const original = JSON.stringify(source);
  const runs = formatGhostRuns(source), canonical = runs.map(run => run.text).join(''), words = wordsInRuns(runs);
  // Ghost removes optional instructions, preserving source words and their presentation.
  const body = withoutCopyNotes(source.map(sentence => sentence.parts.map(part => part.text).join('')).join(''));
  expect(canonical.replace(/\s/gu, '')).toBe(body.replace(/\s/gu, ''));
  expect(words.map(signature)).toEqual(sourceWordOracle(source));
  expect(JSON.stringify(source)).toBe(original);
  return { source, original, runs, canonical, words };
}

function blockProjection(book: CopyBook, chapter: number, block: number) {
  const blocks = book.chapters[chapter].blocks;
  const layout = book.layouts?.[chapter]?.[block]
    ?? (layouts as Record<string, number[][][][]>)[book.id]?.[chapter]?.[block];
  return projection(copyingSentences(blocks, block, layout ? copySourceLayoutLines(blocks[block], layout) : undefined));
}

function assertTypedPrefix(projected: ReturnType<typeof projection>, typed: string, lastWord: number, label: string) {
  const runs = formatTypedCopy(projected.source, typed), words = wordsInRuns(runs);
  expect(runs.map(run => run.text).join(''), label).toBe(typed);
  expect(words.length, label).toBe(lastWord + 1);
  expect(words.at(-1) && style(words.at(-1)!), label).toEqual(style(projected.words[lastWord]));
}

function paragraphStarts(words: Word[]) {
  return words.flatMap((word, index) => index > 0 && word.line !== words[index - 1].line ? [index] : []);
}

function samples(length: number) {
  return [...new Set([0, Math.floor(length / 2), length - 1])].filter(index => index >= 0 && index < length);
}

for (const descriptor of COPYING_BOOKS) describe(`${descriptor.id}: registered current and bundled legacy formatting`, () => {
  let editions: CopyBook[];
  beforeAll(async () => {
    const current = await loadCopyBook(descriptor.id);
    expect(current?.id).toBe(descriptor.id);
    editions = await Promise.all(copyBookEditionKeys(current!).map(async edition => {
      const book = await loadCopyBook(descriptor.id, edition.version);
      expect(book?.version).toBe(edition.version);
      expect(book?.chapters.length).toBe(descriptor.count);
      return book!;
    }));
  });

  it.each(variants)('preserves every source word, paragraph, style and raw $name draft in every block', variant => {
    for (const book of editions) for (const [chapter, item] of book.chapters.entries()) {
      for (const block of item.blocks.keys()) {
        const projected = blockProjection(book, chapter, block);
        const label = `${book.id}/${book.version}/${chapter + 1}/${block}/${variant.name}`;
        const typed = variant.apply(projected.canonical), runs = formatTypedCopy(projected.source, typed);
        expect(runs.map(run => run.text).join(''), label).toBe(typed);
        expect(wordsInRuns(runs).map(style), label).toEqual(projected.words.map(style));
        expect(JSON.stringify(projected.source), label).toBe(projected.original);
      }
    }
  });

  // All paragraph boundaries, not every character of every prefix. Bundled blocks have <=258 words.
  it.each(Array.from({ length: descriptor.count }, (_, chapter) => chapter))(
    'keeps completed and partial typing at every paragraph boundary in chapter %i', chapter => {
      for (const book of editions) for (const block of book.chapters[chapter].blocks.keys()) {
        const projected = blockProjection(book, chapter, block);
        for (const index of paragraphStarts(projected.words)) {
          const word = projected.words[index], previous = projected.words[index - 1];
          const prefixes = [
            { text: projected.canonical.slice(0, previous.end), last: index - 1 },
            { text: projected.canonical.slice(0, word.start) + Array.from(word.text)[0], last: index },
            { text: projected.canonical.slice(0, word.end), last: index },
          ];
          for (const variant of variants) for (const prefix of prefixes) assertTypedPrefix(projected,
            variant.apply(prefix.text), prefix.last, `${book.version}/${chapter + 1}/${block}/line${word.line}/${variant.name}`);
        }
        expect(JSON.stringify(projected.source)).toBe(projected.original);
      }
    },
  );

  // alignGhostRuns uses edit distance. Bound deeper tracing to first/middle/last blocks of every chapter.
  it.each(Array.from({ length: descriptor.count }, (_, chapter) => chapter))(
    'keeps Ghost alignment and accepted keyboard words on the source paragraphs in chapter %i', chapter => {
      for (const book of editions) for (const block of samples(book.chapters[chapter].blocks.length)) {
        const projected = blockProjection(book, chapter, block), originalRuns = JSON.stringify(projected.runs);
        const boundaries = paragraphStarts(projected.words);
        const targets = boundaries.length ? samples(boundaries.length).map(index => boundaries[index]) : samples(projected.words.length);
        for (const variant of variants) {
          for (const index of targets) {
            const word = projected.words[index];
            for (const end of [word.start + Array.from(word.text)[0].length, word.end]) {
              const typed = variant.apply(projected.canonical.slice(0, end));
              const aligned = alignGhostRuns(projected.runs, typed);
              const label = `${book.version}/${chapter + 1}/${block}/${index}/${variant.name}`;
              expect(aligned, label).not.toBeNull();
              expect(aligned!.map(run => run.text).join(''), label).toBe(typed + projected.canonical.slice(end));
              const ink = clipGhostRuns(aligned!, 0, typed.length);
              expect(ink.map(run => run.text).join(''), label).toBe(typed);
              expect(wordsInRuns(ink).map(style), label).toEqual(projected.words.slice(0, index + 1).map(style));
            }
          }

          let text = '', offset = 0, state: Parameters<typeof reconcileGhostTyping>[3];
          for (const [index, word] of projected.words.entries()) {
            const gap = projected.canonical.slice(offset, word.start);
            if (gap) {
              const result = reconcileGhostTyping(projected.canonical, text, { incoming: gap, inputType: 'insertText' }, state);
              expect(result.mismatch).toBe(false);
              expect(result.text).toBe(projected.canonical.slice(0, word.start));
              text = result.text; state = result.state;
            }
            const result = reconcileGhostTyping(projected.canonical, text,
              { incoming: variant.apply(word.text), inputType: 'insertText' }, state);
            const label = `${book.version}/${chapter + 1}/${block}/word${index}/${variant.name}`;
            expect(result.mismatch, label).toBe(false);
            // Ghost intentionally accepts canonical glyphs; it must not preserve raw key spelling here.
            expect(result.text, label).toBe(projected.canonical.slice(0, word.end));
            assertTypedPrefix(projected, result.text, index, label);
            const first = Array.from(word.text)[0];
            expect(nextGhostTraceText(projected.canonical, projected.canonical.slice(0, word.start),
              { key: mixedCase(plain(first)) }), label).toBe(projected.canonical.slice(0, word.start + first.length));
            text = result.text; state = result.state; offset = word.end;
          }
        }
        expect(JSON.stringify(projected.runs)).toBe(originalRuns);
        expect(JSON.stringify(projected.source)).toBe(projected.original);
      }
    },
  );
});

describe('formatting repeated words with different Vietnamese accents across paragraph styles', () => {
  it.each(variants)('keeps raw $name prefixes and accepted Ghost words on their own paragraph', variant => {
    for (const [heading, body] of [['ĐẠO', 'Đào'], ['TỰ', 'Từ'], ['HÀNH', 'Hạnh'], ['AN', 'Án']]) {
      const source = copyingSentences([
        `{align:center|**${heading} TÂM**}\n{align:justify|${body} tâm an lành.}\n{align:center|**${heading} TÂM**}\n{align:left|${body} tâm an lành.}`,
      ], 0);
      const projected = projection(source);
      for (const [index, word] of projected.words.entries()) {
        for (const end of [word.start + Array.from(word.text)[0].length, word.end]) {
          assertTypedPrefix(projected, variant.apply(projected.canonical.slice(0, end)), index, `${heading}/${variant.name}/${index}`);
        }
      }
      const typed = variant.apply(projected.canonical), accepted = reconcileGhostTyping(projected.canonical, '', { incoming: typed });
      expect(accepted.mismatch).toBe(false);
      expect(accepted.text).toBe(projected.canonical);
      expect(formatTypedCopy(source, accepted.text).map(run => run.text).join('')).toBe(projected.canonical);
    }
  });
});
