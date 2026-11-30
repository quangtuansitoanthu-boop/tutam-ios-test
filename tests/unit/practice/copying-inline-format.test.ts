import { describe, expect, it } from 'vitest';
import {
  formatAtCursor,
  overlayUserFormatRuns,
  toggleFormatSpansRange,
  updateFormatSpansOnEdit,
  type TypedRun,
  type UserFormatSpan,
} from '$lib/domain/practice/copying-typed-format';

describe('copying inline bold/italic formatting', () => {
  it('applies bold/italic only to newly typed characters from cursor onward', () => {
    let spans: UserFormatSpan[] = [];
    // User types "Nam mo " without bold/italic
    spans = updateFormatSpansOnEdit(spans, '', 'Nam mo ', false, false);
    expect(spans).toEqual([]);

    // User clicks B and I, then types "A Di Da"
    spans = updateFormatSpansOnEdit(spans, 'Nam mo ', 'Nam mo A Di Da', true, true);
    expect(spans).toEqual([{ start: 7, end: 14, bold: true, italic: true }]);

    // User turns off B and I, then types " Phat"
    spans = updateFormatSpansOnEdit(spans, 'Nam mo A Di Da', 'Nam mo A Di Da Phat', false, false);
    expect(spans).toEqual([{ start: 7, end: 14, bold: true, italic: true }]);

    const base: TypedRun[] = [{ text: 'Nam mo A Di Da Phat', line: 0, align: 'left', bold: false }];
    const runs = overlayUserFormatRuns(base, spans);
    expect(runs.map(r => ({ text: r.text, bold: r.bold, italic: Boolean(r.italic) }))).toEqual([
      { text: 'Nam mo ', bold: false, italic: false },
      { text: 'A Di Da', bold: true, italic: true },
      { text: ' Phat', bold: false, italic: false },
    ]);
  });

  it('toggles bold/italic on a selected range without affecting surrounding text', () => {
    let spans: UserFormatSpan[] = [];
    spans = toggleFormatSpansRange(spans, 4, 8, 'bold', true);
    spans = toggleFormatSpansRange(spans, 6, 10, 'italic', true);
    expect(spans).toEqual([
      { start: 4, end: 6, bold: true, italic: false },
      { start: 6, end: 8, bold: true, italic: true },
      { start: 8, end: 10, bold: false, italic: true },
    ]);
    expect(formatAtCursor(spans, 7)).toEqual({ bold: true, italic: true });
    expect(formatAtCursor(spans, 2)).toEqual({ bold: false, italic: false });
  });
});
