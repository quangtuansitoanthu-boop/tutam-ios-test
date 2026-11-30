// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import Harness from './copying-editor-harness.svelte';
import type { TypedRun } from '../../../src/lib/domain/practice/copying-typed-format';
import { richCopySelection, richCopyText, setRichCopySelection } from '../../../src/lib/browser/copying-rich-text';
import { alignGhostRuns, formatGhostRuns } from '../../../src/lib/domain/practice/copying-ghost-format';
import { copySourceLayoutLines } from '../../../src/lib/domain/practice/copying-formatting';
import { copyingSentences } from '../../../src/lib/domain/practice/copying-follow';
import diaTang from '../../../src/lib/data/scripture-copying/dia-tang.json';

const reference: TypedRun[] = [
  { text: 'Nam mô.\n', bold: true, align: 'center', line: 0 },
  { text: 'Tâm an.', bold: false, align: 'left', line: 1 },
];
let instance: ReturnType<typeof Harness> | undefined;
afterEach(async () => {
  if (instance) await unmount(instance);
  instance = undefined;
  document.body.replaceChildren();
});
function setup(props: { initial?: string; showGhost?: boolean; ghostRuns?: TypedRun[]; readonly?: boolean; allowPaste?: boolean } = {}) {
  instance = mount(Harness, { target: document.body, props: { ghostRuns: reference, ...props } });
  flushSync();
  const editor = document.getElementById('copy-text')!;
  editor.focus();
  const text = () => instance!.text();
  setRichCopySelection(editor, text().length, text().length);
  return { editor, text };
}
// Perform only the native contenteditable mutation omitted by jsdom, after the actual beforeinput handler.
function edit(editor: HTMLElement, inputType: string, data: string | null = null, cancelable = true, isComposing = false) {
  const event = new InputEvent('beforeinput', { inputType, data, bubbles: true, cancelable, isComposing });
  editor.dispatchEvent(event);
  if (!event.defaultPrevented) {
    const current = richCopyText(editor);
    const [start, end] = richCopySelection(editor) ?? [current.length, current.length];
    const incoming = data ?? (inputType === 'insertParagraph' || inputType === 'insertLineBreak' ? '\n' : '');
    editor.textContent = current.slice(0, start) + incoming + current.slice(end);
    setRichCopySelection(editor, start + incoming.length, start + incoming.length);
    editor.dispatchEvent(new InputEvent('input', { inputType, data, bubbles: true, isComposing }));
  }
  flushSync();
  return event;
}
const settledComposition = async () => { await new Promise(resolve => setTimeout(resolve, 0)); flushSync(); };

// A native IME replaces its marked range with the whole current word, rather
// than appending only its latest key as the ordinary edit helper does.
function markedText(editor: HTMLElement, data: string, prefix = '') {
  editor.dispatchEvent(new InputEvent('beforeinput', {
    inputType: 'insertCompositionText', data, bubbles: true, cancelable: false, isComposing: true,
  }));
  editor.textContent = prefix + data;
  setRichCopySelection(editor, prefix.length + data.length, prefix.length + data.length);
  editor.dispatchEvent(new InputEvent('input', {
    inputType: 'insertCompositionText', data, bubbles: true, isComposing: true,
  }));
  flushSync();
}

it.each(['editor', 'future'])('continues Ghost after a native refocus click on %s with a root caret at zero', target => {
  const view = setup({ initial: 'TỊNH KHẨU', showGhost: true, ghostRuns: [
    { text: 'TỊNH KHẨU NGHIỆP CHƠN NGÔN', bold: true, align: 'center', line: 0 },
  ] });
  view.editor.blur(); view.editor.focus();
  // iOS native QA: tapping the ink/faint boundary after resume inserted NGHIEP before TỊNH KHẨU.
  // Model the collapsed container caret supplied by WebKit, then use the real click/input handlers.
  const range = document.createRange(); range.setStart(view.editor, 0); range.collapse(true);
  window.getSelection()!.removeAllRanges(); window.getSelection()!.addRange(range);
  (target === 'editor' ? view.editor : view.editor.querySelector('[data-copy-future]')!)
    .dispatchEvent(new MouseEvent('click', { bubbles: true }));
  edit(view.editor, 'insertText', 'nghiep');
  expect(view.text()).toBe('TỊNH KHẨU NGHIỆP ');
  expect(richCopySelection(view.editor)).toEqual([view.text().length, view.text().length]);
});

it('keeps deliberate edits inside Ghost ink and freeform Normal caret positions', async () => {
  const traced = setup({ initial: 'Nam mô', showGhost: true });
  setRichCopySelection(traced.editor, 1, 1);
  traced.editor.querySelector('[data-copy-typed]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  edit(traced.editor, 'insertText', 'X');
  expect(traced.text()).toBe('NXam mô');
  await unmount(instance!); instance = undefined; document.body.replaceChildren();
  const normal = setup({ initial: 'my OWN', showGhost: false });
  setRichCopySelection(normal.editor, 0, 0);
  normal.editor.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  edit(normal.editor, 'insertText', 'new ');
  expect(normal.text()).toBe('new my OWN');
});

it('does not move an active Ghost text selection when faint text receives a click', () => {
  const view = setup({ initial: 'Nam mô', showGhost: true });
  setRichCopySelection(view.editor, 0, 3);
  view.editor.querySelector('[data-copy-future]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  expect(richCopySelection(view.editor)).toEqual([0, 3]);
});

it.each([
  ['insertText', ' '], ['insertText', '\t\n '], ['insertText', '\u00a0'],
  ['insertParagraph', null], ['insertLineBreak', null],
  ['insertCompositionText', ' '], ['insertFromComposition', '\n'], ['insertReplacementText', ' '],
])('ignores a manual Ghost separator %s %j without text, caret or undo changes', (inputType, data) => {
  const view = setup({ initial: 'Nam', showGhost: true });
  const commits = instance!.committedValues();
  expect(edit(view.editor, inputType!, data).defaultPrevented).toBe(true);
  expect(view.text()).toBe('Nam');
  expect(richCopyText(view.editor)).toBe('Nam');
  expect(richCopySelection(view.editor)).toEqual([3, 3]);
  expect(instance!.committedValues()).toEqual(commits);
  expect(instance!.mismatchWords()).toEqual([]);
});

it.each([' ', 'Spacebar', 'Enter'])('blocks the actual Ghost key %j before a native edit', key => {
  const view = setup({ initial: 'Nam', showGhost: true });
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  view.editor.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  expect(view.text()).toBe('Nam');
  expect(richCopySelection(view.editor)).toEqual([3, 3]);
});

it('rolls back a noncancelable Gboard whitespace commit without adding a paragraph or an undo step', async () => {
  const view = setup({ initial: 'Nam', showGhost: true });
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  edit(view.editor, 'insertCompositionText', ' \n', false, true);
  view.editor.dispatchEvent(new CompositionEvent('compositionend', { data: ' \n', bubbles: true }));
  edit(view.editor, 'insertFromComposition', '\u00a0', false);
  await settledComposition();
  expect(view.text()).toBe('Nam');
  expect(richCopyText(view.editor)).toBe('Nam');
  expect(richCopySelection(view.editor)).toEqual([3, 3]);
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe('Nam');
  expect(instance!.mismatchWords()).toEqual([]);
});

it('ignores a noncancelable paragraph insertion inside an existing Ghost draft and restores its caret', () => {
  const initial = 'nAm mo';
  const view = setup({ initial, showGhost: true });
  setRichCopySelection(view.editor, 2, 2);
  edit(view.editor, 'insertParagraph', null, false);
  expect(view.text()).toBe(initial);
  expect(richCopyText(view.editor)).toBe(initial);
  expect(richCopySelection(view.editor)).toEqual([2, 2]);
});

it.each(['mo phat', ' mo phat', ' mô Phật', ' mô Phật'.normalize('NFD')])('keeps letters in a mixed Gboard commit %j and preserves the original raw prefix', async incoming => {
  const initial = 'nAm';
  const view = setup({ initial, showGhost: true, ghostRuns: [
    { text: 'Nam mô Phật.\n', bold: true, align: 'center', line: 0 },
    { text: 'Tâm an.', bold: false, align: 'left', line: 1 },
  ] });
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  edit(view.editor, 'insertCompositionText', incoming, false, true);
  view.editor.dispatchEvent(new CompositionEvent('compositionend', { data: incoming, bubbles: true }));
  await settledComposition();
  expect(view.text()).toBe(initial + ' mô Phật.\n');
  expect(richCopyText(view.editor)).toBe(view.text());
  expect(richCopySelection(view.editor)).toEqual([view.text().length, view.text().length]);
  expect(instance!.mismatchWords()).toEqual([]);
});

it.each(['keydown', 'beforeinput'])('commits a pending NFD word before ignoring a Ghost separator from %s', path => {
  const view = setup({ initial: 'Nam ', showGhost: true, ghostRuns: [
    { text: 'Nam Phật.\n', bold: true, align: 'center', line: 0 },
    { text: 'Tâm an.', bold: false, align: 'left', line: 1 },
  ] });
  const incoming = 'phật'.normalize('NFD');
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  edit(view.editor, 'insertCompositionText', incoming, false, true);
  view.editor.dispatchEvent(new CompositionEvent('compositionend', { data: incoming, bubbles: true }));
  const separator = path === 'keydown'
    ? new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    : new InputEvent('beforeinput', { inputType: 'insertText', data: ' ', bubbles: true, cancelable: true });
  view.editor.dispatchEvent(separator);
  flushSync();
  expect(separator.defaultPrevented).toBe(true);
  expect(instance!.isComposing()).toBe(false);
  expect(view.text()).toBe('Nam Phật.\n');
  expect(richCopyText(view.editor)).toBe('Nam Phật.\n');
  expect(richCopySelection(view.editor)).toEqual([10, 10]);
  edit(view.editor, 'insertText', 't');
  expect(view.text()).toBe('Nam Phật.\nT');
  expect(richCopyText(view.editor)).toBe(view.text());
  expect(richCopySelection(view.editor)).toEqual([view.text().length, view.text().length]);
  expect(instance!.mismatchWords()).toEqual([]);
});

it.each([
  ['nam mo', 't', 'nam mo.\nT'],
  ['Nam\n\n\nmo', 't', 'Nam\n\n\nmo.\nT'],
  ['Na\u0301m', 'm', 'Na\u0301m m'],
])('continues the canonical model after the exact restored raw prefix %j', (initial, incoming, expected) => {
  const view = setup({ initial, showGhost: true });
  expect(view.text()).toBe(initial);
  expect(richCopyText(view.editor)).toBe(initial);
  edit(view.editor, 'insertText', incoming);
  expect(view.text()).toBe(expected);
  expect(view.text().startsWith(initial)).toBe(true);
  expect(richCopyText(view.editor)).toBe(expected);
  expect(richCopySelection(view.editor)).toEqual([expected.length, expected.length]);
  expect(instance!.mismatchWords()).toEqual([]);
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe(initial);
});

it('preserves Normal freeform case, arbitrary words, manual whitespace, paragraphs and composition', async () => {
  const view = setup({ initial: 'my OWN (note)', showGhost: false });
  for (const key of [' ', 'Enter']) {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    view.editor.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  }
  edit(view.editor, 'insertText', '  not A sutra (gõ thêm)\t');
  edit(view.editor, 'insertParagraph');
  edit(view.editor, 'insertLineBreak');
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  edit(view.editor, 'insertCompositionText', 'tự DO'.normalize('NFD'), false, true);
  view.editor.dispatchEvent(new CompositionEvent('compositionend', { data: 'tự DO'.normalize('NFD'), bubbles: true }));
  await settledComposition();
  const expected = 'my OWN (note)  not A sutra (gõ thêm)\t\n\n' + 'tự DO'.normalize('NFD');
  expect(view.text()).toBe(expected);
  expect(richCopyText(view.editor)).toBe(expected);
  expect(richCopySelection(view.editor)).toEqual([expected.length, expected.length]);
  expect(instance!.mismatchWords()).toEqual([]);
});

it('retains raw Telex modifier handling while ignored spaces stay out of Ghost undo history', () => {
  const view = setup({ showGhost: true, ghostRuns: [{ text: 'Đà Phật.', bold: false, align: 'left', line: 0 }] });
  for (const key of 'ddaf phaatj') edit(view.editor, 'insertText', key);
  expect(view.text()).toBe('Đà Phật.');
  edit(view.editor, 'insertText', ' ');
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe('Đà Phậ');
  expect(instance!.mismatchWords()).toEqual([]);
});

it('formats every completed plain word and advances spaces, punctuation and source lines without manual separators', () => {
  const view = setup({ showGhost: true, ghostRuns: [
    { text: 'TỊNH KHẨU NGHIỆP\n', bold: true, align: 'center', line: 0 },
    { text: 'Án lam, tóa ha.', bold: false, align: 'left', line: 1 },
  ] });
  for (const [keys, expected] of [
    ['tinh', 'TỊNH '], ['khau', 'TỊNH KHẨU '], ['nghiep', 'TỊNH KHẨU NGHIỆP\n'],
    ['an', 'TỊNH KHẨU NGHIỆP\nÁn '], ['lam', 'TỊNH KHẨU NGHIỆP\nÁn lam, '],
    ['toa', 'TỊNH KHẨU NGHIỆP\nÁn lam, tóa '], ['ha', 'TỊNH KHẨU NGHIỆP\nÁn lam, tóa ha.'],
  ]) {
    for (const key of keys) edit(view.editor, 'insertText', key);
    expect(view.text()).toBe(expected);
    expect(richCopyText(view.editor)).toBe(expected);
    expect(richCopySelection(view.editor)).toEqual([expected.length, expected.length]);
  }
  expect(instance!.mismatchWords()).toEqual([]);
});

it.each(['\n', '\n ', '\n\t  '])('places the caret on the next source line immediately after the automatic separator %j', separator => {
  const view = setup({ initial: 'TỊN', showGhost: true, ghostRuns: [
    { text: 'TỊNH' + separator, bold: true, align: 'center', line: 0 },
    { text: 'Tu tập.', bold: false, align: 'left', line: 1 },
  ] });
  edit(view.editor, 'insertText', 'h');
  const boundary = 'TỊNH' + separator;
  expect(view.text()).toBe(boundary);
  expect(richCopyText(view.editor)).toBe(boundary);
  expect(richCopySelection(view.editor)).toEqual([boundary.length, boundary.length]);
  expect(window.getSelection()!.anchorNode!.parentElement!.closest('[data-copy-line]')?.getAttribute('data-copy-line')).toBe('1');
  expect(view.editor.querySelector('[data-copy-paragraph-start]')).not.toBeNull();
  edit(view.editor, 'insertText', 't');
  expect(view.text()).toBe(boundary + 'T');
  expect(richCopyText(view.editor)).toBe(boundary + 'T');
  expect(window.getSelection()!.anchorNode!.parentElement!.closest('[data-copy-line]')?.getAttribute('data-copy-line')).toBe('1');
  expect(instance!.mismatchWords()).toEqual([]);
});

it('moves the live caret past the actual aligned Địa Tạng heading indentation without changing its saved prefix or undo', () => {
  const blocks = diaTang.chapters[0].blocks;
  const source = copyingSentences(blocks, 0, copySourceLayoutLines(blocks[0], diaTang.layouts[0][0]));
  const runs = formatGhostRuns(source), canonical = runs.map(run => run.text).join('');
  const boundary = canonical.slice(0, canonical.indexOf('Tu'));
  expect(boundary).toBe('TỊNH KHẨU NGHIỆP CHƠN NGÔN\n ');
  const aligned = alignGhostRuns(runs, boundary)!;
  expect(aligned.filter(run => run.line === 0).map(run => run.text).join('')).toBe(boundary);
  const initial = 'TỊNH KHẨU NGHIỆP CHƠN ';
  const view = setup({ initial, showGhost: true, ghostRuns: aligned });
  edit(view.editor, 'insertText', 'ngon');
  expect(view.text()).toBe(boundary);
  expect(richCopyText(view.editor)).toBe(boundary);
  expect(richCopySelection(view.editor)).toEqual([28, 28]);
  expect(window.getSelection()!.anchorNode!.parentElement!.closest('[data-copy-line]')?.getAttribute('data-copy-line')).toBe('1');
  edit(view.editor, 'insertText', 't');
  expect(view.text()).toBe(boundary + 'T');
  expect(richCopyText(view.editor)).toBe(boundary + 'T');
  expect(window.getSelection()!.anchorNode!.parentElement!.closest('[data-copy-line]')?.getAttribute('data-copy-line')).toBe('1');
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe(boundary);
  expect(richCopySelection(view.editor)).toEqual([28, 28]);
  expect(window.getSelection()!.anchorNode!.parentElement!.closest('[data-copy-line]')?.getAttribute('data-copy-line')).toBe('1');
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe(initial);
  expect(instance!.mismatchWords()).toEqual([]);
});

it.each([
  ['NFC', 'insertText'], ['NFD', 'insertText'],
  ['NFC', 'insertFromComposition'], ['NFD', 'insertFromComposition'],
] as const)('renders completed %s IME words immediately and deduplicates late %s', async (normalization, inputType) => {
  const view = setup({ showGhost: true, ghostRuns: [
    { text: 'TỊNH KHẨU NGHIỆP', bold: true, align: 'center', line: 0 },
  ] });
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  markedText(view.editor, 'tịnh'.normalize(normalization));
  expect(view.text()).toBe('TỊNH ');
  expect(richCopyText(view.editor)).toBe('TỊNH ');
  expect(instance!.isComposing()).toBe(true);
  markedText(view.editor, 'tịnhk'.normalize(normalization));
  expect(view.text()).toBe('TỊNH K');
  const raw = 'tịnhkhẩu'.normalize(normalization);
  markedText(view.editor, raw);
  expect(view.text()).toBe('TỊNH KHẨU ');
  view.editor.dispatchEvent(new CompositionEvent('compositionend', { data: raw, bubbles: true }));
  edit(view.editor, inputType, raw, false);
  await settledComposition();
  expect(view.text()).toBe('TỊNH KHẨU ');
  expect(richCopyText(view.editor)).toBe(view.text());
  expect(richCopySelection(view.editor)).toEqual([view.text().length, view.text().length]);
  expect(instance!.isComposing()).toBe(false);
  expect(instance!.mismatchWords()).toEqual([]);
});

it('preserves native marked nodes and future attributes through an unfinished word, then renders its completed boundary', () => {
  const view = setup({ showGhost: true, ghostRuns: [
    { text: 'TỊNH KHẨU NGHIỆP', bold: true, align: 'center', line: 0, uppercase: true },
  ] });
  const typed = view.editor.querySelector('[data-copy-typed]')!;
  const futures = [...view.editor.querySelectorAll('[data-copy-future]')];
  const futureHtml = futures.map(node => node.outerHTML);
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  const marked = document.createTextNode('');
  typed.before(marked);
  for (const data of ['t', 'ti', 'tin', 'tinh']) {
    view.editor.dispatchEvent(new InputEvent('beforeinput', {
      inputType: 'insertCompositionText', data, bubbles: true, cancelable: false, isComposing: true,
    }));
    marked.data = data;
    setRichCopySelection(view.editor, data.length, data.length);
    view.editor.dispatchEvent(new InputEvent('input', {
      inputType: 'insertCompositionText', data, bubbles: true, isComposing: true,
    }));
    flushSync();
    if (data === 'tinh') break;
    expect(instance!.isComposing()).toBe(true);
    expect(view.text()).toBe(data);
    expect(richCopyText(view.editor)).toBe(data);
    expect(marked.isConnected).toBe(true);
    expect(view.editor.querySelector('[data-copy-typed]')).toBe(typed);
    const currentFutures = [...view.editor.querySelectorAll('[data-copy-future]')];
    expect(currentFutures).toHaveLength(futures.length);
    currentFutures.forEach((node, index) => expect(node).toBe(futures[index]));
    expect(currentFutures.map(node => node.outerHTML)).toEqual(futureHtml);
  }
  expect(view.text()).toBe('TỊNH ');
  expect(richCopyText(view.editor)).toBe('TỊNH ');
  expect(marked.isConnected).toBe(false);
  expect(richCopySelection(view.editor)).toEqual([5, 5]);
  edit(view.editor, 'insertText', 'k');
  expect(instance!.isComposing()).toBe(false);
  expect(view.text()).toBe('TỊNH K');
  expect(richCopyText(view.editor)).toBe('TỊNH K');
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe('TỊNH ');
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe('');
  expect(instance!.mismatchWords()).toEqual([]);
});

it('keeps a genuinely new repeated-word composition and its undo snapshot after an automatic boundary', async () => {
  const view = setup({ showGhost: true, ghostRuns: [
    { text: 'Nam Nam.\n', bold: true, align: 'center', line: 0 },
    { text: 'Tâm an.', bold: false, align: 'left', line: 1 },
  ] });
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  markedText(view.editor, 'nam');
  expect(view.text()).toBe('Nam ');
  view.editor.dispatchEvent(new CompositionEvent('compositionend', { data: 'nam', bubbles: true }));
  await settledComposition();
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  markedText(view.editor, 'nam', 'Nam ');
  expect(view.text()).toBe('Nam Nam.\n');
  view.editor.dispatchEvent(new CompositionEvent('compositionend', { data: 'nam', bubbles: true }));
  await settledComposition();
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe('Nam ');
  expect(instance!.mismatchWords()).toEqual([]);
});

it.each([
  [true, 'insertText', 'NFC'], [false, 'insertText', 'NFC'],
  [true, 'insertFromComposition', 'NFD'], [false, 'insertFromComposition', 'NFD'],
] as const)('finishes a detached Ghost word without compositionend and deduplicates its late commit (%s, %s, %s)', (cancelable, inputType, normalization) => {
  const initial = 'NGHI ';
  const view = setup({ initial, showGhost: true, ghostRuns: [
    { text: 'NGHI THỨC CHÉP KINH', bold: true, align: 'center', line: 0 },
  ] });
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  for (const data of ['t', 'th', 'thu', 'thuc']) markedText(view.editor, data, initial);
  expect(view.text()).toBe('NGHI THỨC ');
  expect(instance!.isComposing()).toBe(true);
  // A detached native composing range can leave the live selection outside the accepted boundary.
  setRichCopySelection(view.editor, 0, 0);
  edit(view.editor, inputType, 'thức'.normalize(normalization), cancelable);
  expect(instance!.isComposing()).toBe(false);
  expect(view.text()).toBe('NGHI THỨC ');
  expect(richCopyText(view.editor)).toBe(view.text());
  expect(richCopySelection(view.editor)).toEqual([10, 10]);
  edit(view.editor, 'insertText', 'c');
  expect(view.text()).toBe('NGHI THỨC C');
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe('NGHI THỨC ');
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe(initial);
  expect(instance!.mismatchWords()).toEqual([]);
});

it.each([true, false])('accepts a fresh first letter when compositionend is missing (%s)', cancelable => {
  const initial = 'nAm ';
  const view = setup({ initial, showGhost: true, ghostRuns: [
    { text: 'Nam mô Phật.', bold: false, align: 'left', line: 0 },
  ] });
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  markedText(view.editor, 'mo', initial);
  expect(view.text()).toBe('nAm mô ');
  edit(view.editor, 'insertText', 'p', cancelable);
  expect(instance!.isComposing()).toBe(false);
  expect(view.text()).toBe('nAm mô P');
  expect(richCopyText(view.editor)).toBe(view.text());
  expect(richCopySelection(view.editor)).toEqual([8, 8]);
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe('nAm mô ');
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe(initial);
  expect(instance!.mismatchWords()).toEqual([]);
});

it.each(['space', 'enter', 'beforeinput', 'native-space', 'blur'])('finishes an automatically advanced Ghost word on %s without compositionend', path => {
  const view = setup({ showGhost: true });
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  markedText(view.editor, 'nam');
  if (path === 'blur') { view.editor.blur(); view.editor.focus(); }
  else if (path === 'beforeinput' || path === 'native-space') edit(view.editor, 'insertText', ' ', path !== 'native-space');
  else {
    const separator = new KeyboardEvent('keydown', { key: path === 'enter' ? 'Enter' : ' ', bubbles: true, cancelable: true });
    view.editor.dispatchEvent(separator);
    expect(separator.defaultPrevented).toBe(true);
  }
  flushSync();
  expect(instance!.isComposing()).toBe(false);
  expect(view.text()).toBe('Nam ');
  expect(richCopyText(view.editor)).toBe('Nam ');
  expect(richCopySelection(view.editor)).toEqual([4, 4]);
  edit(view.editor, 'insertText', 'm');
  expect(view.text()).toBe('Nam m');
  expect(instance!.mismatchWords()).toEqual([]);
});

it('deduplicates only one retired commit and accepts another repeated word', () => {
  const view = setup({ showGhost: true, ghostRuns: [
    { text: 'Nam Nam.', bold: false, align: 'left', line: 0 },
  ] });
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  markedText(view.editor, 'nam');
  edit(view.editor, 'insertText', 'nam');
  expect(view.text()).toBe('Nam ');
  edit(view.editor, 'insertText', 'nam');
  expect(view.text()).toBe('Nam Nam.');
  expect(instance!.mismatchWords()).toEqual([]);
});

it('starts a fresh repeated-word composition even when the previous compositionend is missing', async () => {
  const view = setup({ showGhost: true, ghostRuns: [
    { text: 'Nam Nam.', bold: false, align: 'left', line: 0 },
  ] });
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  markedText(view.editor, 'nam');
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  markedText(view.editor, 'nam', 'Nam ');
  expect(view.text()).toBe('Nam Nam.');
  view.editor.dispatchEvent(new CompositionEvent('compositionend', { data: 'nam', bubbles: true }));
  await settledComposition();
  expect(instance!.isComposing()).toBe(false);
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe('Nam ');
  expect(instance!.mismatchWords()).toEqual([]);
});

it('keeps a late raw Telex tone key out of the next word after retiring a completed composition', () => {
  const view = setup({ showGhost: true, ghostRuns: [
    { text: 'TỊNH KHẨU', bold: true, align: 'center', line: 0 },
  ] });
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  markedText(view.editor, 'tinh');
  edit(view.editor, 'insertText', 'j');
  expect(instance!.isComposing()).toBe(false);
  expect(view.text()).toBe('TỊNH ');
  edit(view.editor, 'insertText', 'k');
  expect(view.text()).toBe('TỊNH K');
  expect(instance!.mismatchWords()).toEqual([]);
});

it.each([true, false])('keeps unfinished Ghost and Normal composition active when only a separator key arrives (%s)', showGhost => {
  const view = setup({ showGhost });
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  markedText(view.editor, showGhost ? 'na' : 'nam');
  const separator = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
  view.editor.dispatchEvent(separator);
  flushSync();
  expect(separator.defaultPrevented).toBe(false);
  expect(instance!.isComposing()).toBe(true);
  expect(view.text()).toBe(showGhost ? 'na' : 'nam');
  expect(instance!.mismatchWords()).toEqual([]);
});

it('rolls back a wrong continued native word after automatic spacing and accepts its correction', async () => {
  const view = setup({ showGhost: true });
  view.editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  markedText(view.editor, 'nam');
  markedText(view.editor, 'namx');
  expect(view.text()).toBe('Nam ');
  expect(richCopyText(view.editor)).toBe('Nam ');
  expect(instance!.mismatchWords()).toEqual(['mô']);
  markedText(view.editor, 'nammo');
  expect(view.text()).toBe('Nam mô.\n');
  view.editor.dispatchEvent(new CompositionEvent('compositionend', { data: 'nammo', bubbles: true }));
  await settledComposition();
  expect(view.text()).toBe('Nam mô.\n');
});

it('allows backspace, retyping and undo/redo after a newly inserted automatic separator', () => {
  const view = setup({ showGhost: true });
  for (const key of 'nam') edit(view.editor, 'insertText', key);
  expect(view.text()).toBe('Nam ');
  edit(view.editor, 'deleteContentBackward');
  expect(view.text()).toBe('Na');
  edit(view.editor, 'insertText', 'm');
  expect(view.text()).toBe('Nam ');
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe('Na');
  view.editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
  flushSync();
  expect(view.text()).toBe('Nam ');
  expect(instance!.mismatchWords()).toEqual([]);
});

it('does not treat separators in an untouched restored draft as newly generated text on backspace', () => {
  const view = setup({ initial: 'Nam ', showGhost: true });
  edit(view.editor, 'deleteContentBackward');
  expect(view.text()).toBe('Nam');
  expect(richCopyText(view.editor)).toBe('Nam');
});

it('keeps the existing read-only and disallowed-paste policies', () => {
  const view = setup({ initial: 'Draft', showGhost: true, readonly: true });
  expect(edit(view.editor, 'insertText', 'x').defaultPrevented).toBe(true);
  const paste = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(paste, 'clipboardData', { value: { getData: () => 'replacement' } });
  view.editor.dispatchEvent(paste);
  expect(paste.defaultPrevented).toBe(true);
  expect(view.text()).toBe('Draft');
  expect(richCopyText(view.editor)).toBe('Draft');
});
