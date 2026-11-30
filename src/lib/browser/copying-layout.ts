import { withoutCopyNotes } from '../domain/practice/scripture-copying';
import type { TypedRun } from '../domain/practice/copying-typed-format';
import { copyingPageStarts } from '../domain/practice/copying-pages';

function appendInkText(target: HTMLElement, text: string, noteMask: string): void {
  if (!noteMask.includes('\0')) {
    target.append(document.createTextNode(text));
    return;
  }
  let start = 0;
  for (const note of noteMask.matchAll(/\0+/gu)) {
    const left = note.index;
    const right = left + note[0].length;
    if (left > start) target.append(text.slice(start, left));
    const emphasis = document.createElement('em');
    emphasis.style.textTransform = 'none';
    emphasis.textContent = text.slice(left, right);
    target.append(emphasis);
    start = right;
  }
  if (start < text.length) target.append(text.slice(start));
}

export function renderCopyRuns(target: HTMLElement, runs: TypedRun[], start = 0, end = Infinity): void {
  const fragment = document.createDocumentFragment();
  const manuscript = runs.map(run => run.text).join('');
  const noteMask = /[(（]/u.test(manuscript) ? withoutCopyNotes(manuscript, '\0') : '';
  let group: HTMLDivElement | undefined, previousLine = -1, offset = 0;
  for (const run of runs) {
    const left = Math.max(start, offset), right = Math.min(end, offset + run.text.length);
    const text = right > left ? run.text.slice(left - offset, right - offset) : '';
    offset += run.text.length;
    if (!text) continue;
    if (!group || previousLine !== run.line) {
      group = document.createElement('div'); group.dataset.copyLine = String(run.line);
      group.style.textAlign = run.align; fragment.append(group); previousLine = run.line;
    }
    const span = document.createElement(run.bold ? 'strong' : 'span');
    if (run.italic) span.style.fontStyle = 'italic';
    if (run.uppercase) span.style.textTransform = 'uppercase';
    appendInkText(span, text, noteMask.slice(left, right));
    group.append(span);
  }
  target.replaceChildren(fragment);
}

export function renderGhostRuns(target: HTMLElement, runs: TypedRun[], typedLength = 0): void {
  renderReferenceRuns(target, runs, typedLength, false);
}

/** Future glyphs reserve layout through CSS only; they never become editable/saved text. */
export function renderTracedCopyRuns(target: HTMLElement, runs: TypedRun[], typedLength: number): void {
  renderReferenceRuns(target, runs, typedLength, true);
}

/** Update only non-editable [data-copy-future] placeholders during IME composition so
 *  centered/justified line widths match the ghost underlay without touching live IME ranges. */
export function syncComposingFutureRuns(target: HTMLElement, runs: TypedRun[], typedLength: number): void {
  const futureByLine = new Map<number, Array<{ text: string; bold: boolean; uppercase?: true }>>();
  let offset = 0;
  for (const run of runs) {
    if (!run.text) continue;
    const length = Math.max(0, Math.min(run.text.length, typedLength - offset));
    if (length < run.text.length) {
      const list = futureByLine.get(run.line) ?? [];
      list.push({ text: run.text.slice(length), bold: run.bold, uppercase: run.uppercase });
      futureByLine.set(run.line, list);
    }
    offset += run.text.length;
  }
  for (const lineEl of target.querySelectorAll<HTMLElement>('[data-copy-line]')) {
    const lineNum = Number(lineEl.dataset.copyLine);
    const desired = futureByLine.get(lineNum) ?? [];
    const existing = Array.from(lineEl.querySelectorAll<HTMLElement>(':scope > [data-copy-future]'));
    for (let i = 0; i < Math.max(desired.length, existing.length); i++) {
      const spec = desired[i];
      const node = existing[i];
      if (!spec) {
        node?.remove();
      } else if (node && node.tagName === (spec.bold ? 'STRONG' : 'SPAN')) {
        if (node.dataset.copyFuture !== spec.text) node.dataset.copyFuture = spec.text;
        node.style.textTransform = spec.uppercase ? 'uppercase' : '';
      } else {
        const replacement = document.createElement(spec.bold ? 'strong' : 'span');
        if (spec.uppercase) replacement.style.textTransform = 'uppercase';
        replacement.dataset.copyFuture = spec.text;
        replacement.setAttribute('contenteditable', 'false');
        replacement.setAttribute('aria-hidden', 'true');
        if (node) node.replaceWith(replacement);
        else lineEl.append(replacement);
      }
    }
  }
}

function renderReferenceRuns(target: HTMLElement, runs: TypedRun[], typedLength: number, ink: boolean): void {
  const fragment = document.createDocumentFragment();
  const manuscript = typedLength ? runs.map(run => run.text).join('').slice(0, typedLength) : '';
  const noteMask = /[(（]/u.test(manuscript) ? withoutCopyNotes(manuscript, '\0') : '';
  let group: HTMLDivElement | undefined, previousLine = -1, offset = 0;
  for (const run of runs) {
    if (!run.text) continue;
    if (!group || previousLine !== run.line) {
      group = document.createElement('div'); group.dataset.copyLine = String(run.line);
      group.style.textAlign = run.align; fragment.append(group); previousLine = run.line;
    }
    const length = Math.max(0, Math.min(run.text.length, typedLength - offset));
    const nextParagraph = ink && typedLength > 0 && offset === typedLength
      && /\n[ \t]*$/u.test(manuscript) && !group.hasChildNodes();
    if (length || (ink && offset === 0) || nextParagraph) {
      const typed = document.createElement(run.bold ? 'strong' : 'span');
      if (run.uppercase) typed.style.textTransform = 'uppercase';
      const text = run.text.slice(0, length);
      appendInkText(typed, text, noteMask.slice(offset, offset + length));
      if (!ink) typed.style.visibility = 'hidden';
      else typed.dataset.copyTyped = '';
      if (nextParagraph) typed.dataset.copyParagraphStart = '';
      group.append(typed);
    }
    if (length < run.text.length) {
      const future = document.createElement(run.bold ? 'strong' : 'span');
      if (run.uppercase) future.style.textTransform = 'uppercase';
      if (ink) {
        future.dataset.copyFuture = run.text.slice(length);
        future.setAttribute('contenteditable', 'false'); future.setAttribute('aria-hidden', 'true');
      } else future.textContent = run.text.slice(length);
      group.append(future);
    }
    offset += run.text.length;
  }
  target.replaceChildren(fragment);
}
/** Measure in a hidden sibling without moving focus or changing the saved text. */
export function measureCopyPages(editor: HTMLElement, text: string, runs: TypedRun[]): number[] {
  if (!text || !editor.clientWidth || !editor.clientHeight) return [0];
  const style = getComputedStyle(editor), line = parseFloat(style.lineHeight) || 36;
  const padding = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
  // Tiny keyboard/landscape viewports use internal scrolling until there is room
  // for a writing page; never create hundreds of one-word pages.
  if (editor.clientHeight - padding < line * 2) return [0];
  const mirror = editor.cloneNode(false) as HTMLElement;
  mirror.removeAttribute('id'); mirror.removeAttribute('tabindex');
  mirror.setAttribute('aria-hidden', 'true'); mirror.setAttribute('contenteditable', 'false');
  Object.assign(mirror.style, { position: 'fixed', left: '-100000px', top: '0', visibility: 'hidden',
    pointerEvents: 'none', width: editor.clientWidth + 'px', height: 'auto', minHeight: '0',
    maxHeight: 'none', flex: 'none', overflow: 'visible', boxSizing: 'border-box', fontSize: style.fontSize });
  editor.parentElement!.append(mirror);
  try {
    const maximum = editor.clientHeight - Math.min(line, editor.clientHeight / 6);
    return copyingPageStarts(text, (start, end) => {
      renderCopyRuns(mirror, runs, start, end);
      return mirror.getBoundingClientRect().height <= maximum + 1;
    });
  } finally { mirror.remove(); }
}
