import type { CopySourceLine } from './copying-formatting';
import { withoutCopyNotes } from './scripture-copying';

export interface TypedRun { text: string; bold: boolean; italic?: boolean; align: CopySourceLine['align']; line: number; uppercase?: true }

export interface UserFormatSpan {
  start: number;
  end: number;
  bold: boolean;
  italic: boolean;
}

function normalizeSpans(spans: UserFormatSpan[]): UserFormatSpan[] {
  const sorted = spans
    .filter(s => s.end > s.start && (s.bold || s.italic))
    .sort((a, b) => a.start - b.start);
  const merged: UserFormatSpan[] = [];
  for (const s of sorted) {
    const prev = merged[merged.length - 1];
    if (prev && prev.end >= s.start && prev.bold === s.bold && prev.italic === s.italic) {
      prev.end = Math.max(prev.end, s.end);
    } else {
      merged.push({ ...s });
    }
  }
  return merged;
}

export function formatAtCursor(spans: UserFormatSpan[], cursor: number): { bold: boolean; italic: boolean } {
  const probe = cursor > 0 ? cursor - 1 : 0;
  for (const s of spans) {
    if (probe >= s.start && probe < s.end) return { bold: s.bold, italic: s.italic };
  }
  return { bold: false, italic: false };
}

export function toggleFormatSpansRange(
  spans: UserFormatSpan[],
  rangeStart: number,
  rangeEnd: number,
  field: 'bold' | 'italic',
  value: boolean
): UserFormatSpan[] {
  if (rangeEnd <= rangeStart) return spans;
  const cuts = new Set<number>([rangeStart, rangeEnd]);
  for (const s of spans) {
    cuts.add(s.start);
    cuts.add(s.end);
  }
  const points = [...cuts].sort((a, b) => a - b);
  const next: UserFormatSpan[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    const existing = spans.find(s => s.start <= a && s.end >= b);
    let bold = existing?.bold ?? false;
    let italic = existing?.italic ?? false;
    if (a >= rangeStart && b <= rangeEnd) {
      if (field === 'bold') bold = value;
      else italic = value;
    }
    if (bold || italic) next.push({ start: a, end: b, bold, italic });
  }
  return normalizeSpans(next);
}

export function updateFormatSpansOnEdit(
  spans: UserFormatSpan[],
  prevText: string,
  nextText: string,
  activeBold: boolean,
  activeItalic: boolean
): UserFormatSpan[] {
  if (prevText === nextText) return spans;
  let prefix = 0;
  while (prefix < prevText.length && prefix < nextText.length && prevText[prefix] === nextText[prefix]) prefix++;
  let prevSuffix = prevText.length;
  let nextSuffix = nextText.length;
  while (prevSuffix > prefix && nextSuffix > prefix && prevText[prevSuffix - 1] === nextText[nextSuffix - 1]) {
    prevSuffix--;
    nextSuffix--;
  }
  const delta = nextSuffix - prevSuffix;
  const result: UserFormatSpan[] = [];
  for (const s of spans) {
    if (s.end <= prefix) {
      result.push(s);
    } else if (s.start >= prevSuffix) {
      result.push({ ...s, start: s.start + delta, end: s.end + delta });
    } else {
      if (s.start < prefix) result.push({ ...s, end: prefix });
      if (s.end > prevSuffix) result.push({ ...s, start: nextSuffix, end: s.end + delta });
    }
  }
  if (nextSuffix > prefix && (activeBold || activeItalic)) {
    result.push({ start: prefix, end: nextSuffix, bold: activeBold, italic: activeItalic });
  }
  return normalizeSpans(result);
}

export function overlayUserFormatRuns(baseRuns: TypedRun[], spans: UserFormatSpan[]): TypedRun[] {
  if (!spans.length) return baseRuns;
  const result: TypedRun[] = [];
  let offset = 0;
  for (const run of baseRuns) {
    const runStart = offset;
    const runEnd = offset + run.text.length;
    offset = runEnd;
    if (!run.text) continue;
    const cuts = new Set<number>([runStart, runEnd]);
    for (const s of spans) {
      if (s.end > runStart && s.start < runEnd) {
        cuts.add(Math.max(runStart, s.start));
        cuts.add(Math.min(runEnd, s.end));
      }
    }
    const points = [...cuts].sort((a, b) => a - b);
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i], b = points[i + 1];
      const match = spans.find(s => s.start <= a && s.end >= b);
      result.push({
        ...run,
        text: run.text.slice(a - runStart, b - runStart),
        bold: match ? match.bold : run.bold,
        ...(match?.italic ? { italic: true } : {}),
      });
    }
  }
  return result;
}
const words = (text: string) => [...text.matchAll(/[\p{L}\p{M}\p{N}]+/gu)];
// Styling follows position even before the IME commits accents; spelling review stays separate.
const key = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('vi').replace(/đ/gu, 'd');

/** Chỉ lấy kiểu chữ của cả đoạn nguồn, bỏ hướng dẫn kể cả khi trải qua nhiều phần/câu. */
export function copyingUppercaseParagraphs(source: CopySourceLine[]): Set<number> {
  const texts = source.map(line => line.parts.map(part => part.text).join(''));
  const visible = withoutCopyNotes(texts.join(''));
  const paragraphs = new Map<number, string>();
  let offset = 0;
  source.forEach((line, index) => {
    const paragraph = line.paragraph ?? index;
    paragraphs.set(paragraph, (paragraphs.get(paragraph) ?? '') + visible.slice(offset, offset + texts[index].length));
    offset += texts[index].length;
  });
  return new Set([...paragraphs].filter(([, text]) => text === text.toLocaleUpperCase('vi') && text !== text.toLocaleLowerCase('vi')).map(([paragraph]) => paragraph));
}

/** Formatting follows source words; the user's spelling, case and whitespace stay untouched. */
export function formatTypedCopy(source: CopySourceLine[], typed: string): TypedRun[] {
  const expected: Array<Omit<TypedRun, 'text'> & { key: string }> = [];
  const uppercase = copyingUppercaseParagraphs(source);
  let depth = 0;
  source.forEach((line, index) => {
    for (const part of line.parts) {
      const visible = [...part.text].map(char => {
        if (char === '(' || char === '（') { depth++; return ' '; }
        if ((char === ')' || char === '）') && depth) { depth--; return ' '; }
        return depth ? ' ' : char;
      }).join('');
      for (const word of words(visible)) expected.push({ key: key(word[0]), bold: part.bold, align: line.align, line: line.paragraph ?? index,
        ...(uppercase.has(line.paragraph ?? index) ? { uppercase: true as const } : {}) });
    }
  });
  const result: TypedRun[] = [];
  let cursor = 0, position = 0, typedNoteDepth = 0;
  let style: Omit<TypedRun, 'text'> = expected[0] ?? { bold: false, align: 'justify', line: 0 };
  const append = (text: string, format = style) => {
    if (!text) return;
    const last = result[result.length - 1];
    if (last && last.bold === format.bold && last.line === format.line && last.uppercase === format.uppercase) last.text += text;
    else result.push({ text, bold: format.bold, align: format.align, line: format.line, ...(format.uppercase ? { uppercase: true as const } : {}) });
  };
  const typedWords = words(typed);
  for (const [wordIndex, word] of typedWords.entries()) {
    const gap = typed.slice(position, word.index);
    append(gap);
    for (const character of gap) {
      if (character === '(' || character === '（') typedNoteDepth++;
      else if ((character === ')' || character === '）') && typedNoteDepth) typedNoteDepth--;
    }
    if (typedNoteDepth) {
      append(word[0]); position = word.index! + word[0].length; continue;
    }
    const wordKey = key(word[0]);
    const currentKey = expected[cursor]?.key;
    const partial = wordIndex === typedWords.length - 1 && word.index! + word[0].length === typed.length
      && currentKey !== undefined && wordKey.length < currentKey.length && currentKey.startsWith(wordKey);
    let found = partial ? cursor : expected.findIndex((item, index) => index >= cursor && index < cursor + 8 && item.key === wordKey);
    const next = typedWords[wordIndex + 1];
    // Từ kế tiếp giúp phân biệt từ lặp ở ranh giới đoạn mà không sửa bản chép.
    if (found >= 0 && next && !/[.!?…。！？()（）]/u.test(typed.slice(word.index! + word[0].length, next.index))) {
      const nextKey = key(next[0]);
      const continued = expected.findIndex((item, index) => index >= found && index < cursor + 8
        && item.key === wordKey && expected[index + 1]?.key.startsWith(nextKey));
      if (continued >= 0) found = continued;
    }
    if (found >= 0) cursor = found;
    style = expected[Math.min(cursor, expected.length - 1)] ?? style;
    append(word[0]);
    if (found >= 0 && cursor < expected.length - 1) cursor++;
    position = word.index! + word[0].length;
  }
  append(typed.slice(position));
  return result;
}
