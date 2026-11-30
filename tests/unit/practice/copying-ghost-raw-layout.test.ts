import { describe, expect, it } from 'vitest';
import diaTang from '../../../src/lib/data/scripture-copying/dia-tang.json';
import { copySourceLayoutLines } from '../../../src/lib/domain/practice/copying-formatting';
import { copyingSentences } from '../../../src/lib/domain/practice/copying-follow';
import { alignGhostRuns, clipGhostRuns, formatGhostRuns } from '../../../src/lib/domain/practice/copying-ghost-format';
import type { TypedRun } from '../../../src/lib/domain/practice/copying-typed-format';

const text = (runs: TypedRun[]) => runs.map(run => run.text).join('');
const lineText = (runs: TypedRun[], line: number) => text(runs.filter(run => run.line === line));
const ink = (runs: TypedRun[], raw: string) => clipGhostRuns(runs, 0, raw.length);
const reference = (source: string) => formatGhostRuns(copyingSentences([source], 0));

describe('Ghost layout of existing raw drafts', () => {
  it.each(['NFC', 'NFD'] as const)('keeps the actual extra heading fragment and three raw newlines on their source paragraphs (%s)', normalization => {
    const block = diaTang.chapters[0].blocks[0];
    const runs = formatGhostRuns(copyingSentences([block], 0, copySourceLayoutLines(block, diaTang.layouts[0][0])));
    const canonical = text(runs), original = JSON.stringify(runs);
    const heading = canonical.indexOf('TỊNH PHÁP GIỚI CHÂN NGÔN');
    expect(heading).toBeGreaterThan(0);
    const raw = (canonical.slice(0, heading) + 'Tinh PHAP GIOI CHAN NG ngon\u00a0\nan lam toa ha\n\n\n').normalize(normalization);
    const aligned = alignGhostRuns(runs, raw)!;
    expect(text(ink(aligned, raw))).toBe(raw);
    expect(lineText(ink(aligned, raw), 4)).toContain('Tinh PHAP GIOI CHAN NG ngon'.normalize(normalization));
    expect(lineText(ink(aligned, raw), 5)).toContain('an lam toa ha');
    expect(ink(aligned, raw).every(run => run.line <= 5)).toBe(true);
    expect(text(aligned).slice(raw.length)).toBe(canonical.slice(canonical.indexOf('AN THỔ ĐỊA CHÂN NGÔN')));
    expect(JSON.stringify(runs)).toBe(original);
  });

  it.each(['NFC', 'NFD'] as const)('keeps an unequal-length raw Telex word whole before the next source paragraph (%s)', normalization => {
    const runs = reference('{align:center|**TỊNH KHẨU NGHIỆP CHƠN NGÔN**}\n{align:justify|Con thành tâm đảnh lễ.}');
    const original = JSON.stringify(runs), raw = 'tịnh khẩu nghieepj chơn ngôn\nCon'.normalize(normalization);
    const aligned = alignGhostRuns(runs, raw)!;
    expect(text(ink(aligned, raw))).toBe(raw);
    expect(lineText(ink(aligned, raw), 0)).toBe('tịnh khẩu nghieepj chơn ngôn\n'.normalize(normalization));
    expect(lineText(ink(aligned, raw), 1)).toBe('Con');
    expect(text(aligned).slice(raw.length)).toBe(' thành tâm đảnh lễ.');
    expect(JSON.stringify(runs)).toBe(original);
  });

  it.each(['NFC', 'NFD'] as const)('keeps optional instructions and raw paragraph breaks without shifting the following words (%s)', normalization => {
    const runs = reference('{align:center|**LỜI NGUYỆN**}\n{align:justify|Con thành tâm đảnh lễ.}');
    const raw = 'lời nguyện (3 lần (đọc chậm))\r\n\nCon thành'.normalize(normalization);
    const aligned = alignGhostRuns(runs, raw)!;
    expect(text(ink(aligned, raw))).toBe(raw);
    expect(lineText(ink(aligned, raw), 0)).toBe('lời nguyện (3 lần (đọc chậm))\r\n\n'.normalize(normalization));
    expect(lineText(ink(aligned, raw), 1)).toBe('Con thành'.normalize(normalization));
    expect(text(aligned).slice(raw.length)).toBe(' tâm đảnh lễ.');
    expect(ink(aligned, raw).filter(run => run.line === 1).every(run => !run.uppercase && !run.bold)).toBe(true);
  });

  it('retains fixed source casing metadata when aligning an already aligned raw model again', () => {
    const runs = reference('{align:center|**LỜI NGUYỆN**}\n{align:justify|Con thành tâm đảnh lễ.}');
    const raw = 'lời nguyện\nCON', once = alignGhostRuns(runs, raw)!, twice = alignGhostRuns(once, raw)!;
    for (const aligned of [once, twice]) {
      expect(text(ink(aligned, raw))).toBe(raw);
      expect(ink(aligned, raw).filter(run => run.line === 0).every(run => run.uppercase === true)).toBe(true);
      expect(ink(aligned, raw).filter(run => run.line === 1).every(run => !run.uppercase)).toBe(true);
      expect(text(aligned).slice(raw.length)).toBe(' thành tâm đảnh lễ.');
    }
  });

  it('retains completely unmatched and overlong draft text without mutating the source', () => {
    const runs = reference('{align:center|**NAM MÔ**}\n{align:justify|Phật.}');
    const original = JSON.stringify(runs);
    for (const raw of ['X', 'văn bản tự do dài hơn toàn bộ mẫu\n\n\n']) {
      const aligned = alignGhostRuns(runs, raw)!;
      expect(text(ink(aligned, raw))).toBe(raw);
      expect(text(aligned).startsWith(raw)).toBe(true);
    }
    expect(JSON.stringify(runs)).toBe(original);
    expect(alignGhostRuns([], 'văn bản tự do')).toBeNull();
    expect(alignGhostRuns([], '')).toEqual([]);
  });
});
