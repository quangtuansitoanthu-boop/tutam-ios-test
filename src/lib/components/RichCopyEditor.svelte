<script lang="ts">
  import { flushSync, onMount, untrack } from 'svelte';
  import { measureCopyPages, renderCopyRuns, renderGhostRuns, renderTracedCopyRuns } from '$lib/browser/copying-layout';
  import type { TypedRun } from '$lib/domain/practice/copying-typed-format';
  import { advanceGhostWord, alignGhostRuns, canonicalizeGhostPrefix, nextExpectedGhostWord, reconcileGhostInput, reconcileGhostTyping, type GhostTypingState } from '$lib/domain/practice/copying-ghost-format';
  import { richCopyText, richCopySelection, setRichCopySelection } from '$lib/browser/copying-rich-text';
  let { value, runs, label, placeholder, invalid, maxlength, font, size = 20, scale = 1, allowPaste = false, readonly = false, ghostRuns = [], canonicalGhostRuns = [], showGhost = false, traceCanonical = true, mismatch = false, editingContext = '', onlayout, onreferencepaste, onvalue, onbeforeinput, ondisallow, oncaret, oncomposing, onmismatch }:
    { value: string; runs: TypedRun[]; label: string; placeholder: string; invalid: boolean; maxlength: number; font: string; size?: number; scale?: number; allowPaste?: boolean; readonly?: boolean;
      ghostRuns?: TypedRun[]; canonicalGhostRuns?: TypedRun[]; showGhost?: boolean; traceCanonical?: boolean; mismatch?: boolean; editingContext?: string;
      onvalue: (value: string, inputType: string) => void; onbeforeinput: (event: InputEvent) => void;
      ondisallow: (event: Event) => void; oncaret: () => void; oncomposing: (active: boolean) => void; onlayout?: () => void; onreferencepaste?: (text: string) => Promise<boolean>; onmismatch?: (expectedWord: string) => void } = $props();
  let element = $state<HTMLDivElement>();
  let ghostElement = $state<HTMLDivElement>();
  let paperScrollTop = $state(0);
  let composing = $state(false);
  let compositionReference = '';
  const compositionKey = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');
  let compositionCommitTimer: ReturnType<typeof setTimeout> | undefined;
  let compositionTrace: { base: string; reference: string; raw: string; accepted: string; advanced: boolean } | undefined;
  let retiredComposition: typeof compositionTrace;
  let compositionRenderRevision = $state(0);
  let renderedCompositionRevision = 0;
  let selecting = $state(false);
  let pendingSelection: [number, number] | null = null;
  let rememberedSelection: [number, number] | null = null;
  let renderedRuns = '';
  let traceTyping: GhostTypingState | undefined;
  let nativeEditRevision = $state(0);
  let renderedGhostRuns = '';
  const canonicalGhostSource = $derived(canonicalGhostRuns.length > 0 ? canonicalGhostRuns : ghostRuns);
  const canonicalGhost = $derived(showGhost && canonicalGhostSource.length > 0 ? canonicalGhostSource.map(r => r.text).join('') : '');
  const alignedGhost = $derived(
    !showGhost
      ? null
      : canonicalGhostRuns.length > 0
        ? ghostRuns
        : canonicalGhost.startsWith(value) ? canonicalGhostSource : alignGhostRuns(canonicalGhostSource, value)
  );
  const alignedGhostText = $derived(alignedGhost?.map(run => run.text).join('') ?? '');
  function ghostReference(current: string) {
    if (!showGhost) return '';
    // The aligned model contains the exact saved prefix, including spelling and line breaks.
    if (alignedGhostText.startsWith(current)) return alignedGhostText;
    return traceCanonical && canonicalGhost.startsWith(current) ? canonicalGhost : '';
  }
  const unmodeledNote = (reference: string, current: string, incoming: string) => /^[(（]/u.test(incoming)
    && !/^\s*[(（]/u.test(reference.slice(current.length));
  const whitespaceInput = (event: InputEvent) => event.inputType === 'insertParagraph' || event.inputType === 'insertLineBreak'
    || (event.inputType.startsWith('insert') && event.data !== null && /^\s+$/u.test(event.data));
  function ghostBackspace(reference: string, current: string) {
    const completed = traceTyping?.text === current ? traceTyping.completedWord : undefined;
    const beforeSeparator = completed ? current.replace(/[\s\p{P}]+$/u, '') : current;
    const previous = completed && beforeSeparator.endsWith(completed) ? beforeSeparator : current;
    return reconcileGhostInput(reference, previous, { isBackspace: true });
  }
  function whitespaceEdit(previous: string, next: string): [number, number] | null {
    let start = 0, previousEnd = previous.length, nextEnd = next.length;
    while (start < previousEnd && start < nextEnd && previous[start] === next[start]) start++;
    while (previousEnd > start && nextEnd > start && previous[previousEnd - 1] === next[nextEnd - 1]) { previousEnd--; nextEnd--; }
    return /^\s+$/u.test(next.slice(start, nextEnd)) ? [start, previousEnd] : null;
  }
  function focused() {
    if (element && !selecting) {
      const selection = rememberedSelection ?? [value.length, value.length];
      setRichCopySelection(element, Math.min(selection[0], value.length), Math.min(selection[1], value.length));
    }
    oncaret();
  }
  type Snapshot = { value: string; selection: [number, number] };
  let undoStack: Snapshot[] = [], redoStack: Snapshot[] = [];
  let beforeEdit: Snapshot | null = null;
  let lastCommitted: string | undefined;
  let previousEditingContext = untrack(() => editingContext);
  $effect(() => {
    const context = editingContext;
    if (context === previousEditingContext) return;
    previousEditingContext = context;
    undoStack = []; redoStack = []; beforeEdit = null; lastCommitted = undefined; compositionReference = '';
    traceTyping = undefined;
    compositionTrace = undefined;
    retiredComposition = undefined;
    pendingSelection = null; rememberedSelection = null;
    if (compositionCommitTimer !== undefined) {
      clearTimeout(compositionCommitTimer); compositionCommitTimer = undefined;
    }
    if (composing) { composing = false; oncomposing(false); }
  });
  const snapshot = (): Snapshot => ({ value, selection: element && richCopySelection(element) || [value.length, value.length] });
  function commit(next: string, type: string) {
    if (!composing && next !== (beforeEdit?.value ?? value)) {
      undoStack.push(beforeEdit ?? snapshot());
      if (undoStack.length > 100) undoStack.shift();
      redoStack = [];
    }
    if (!composing) beforeEdit = null;
    lastCommitted = next; onvalue(next, type);
  }
  function history(redo = false) {
    if (composing) return;
    const from = redo ? redoStack : undoStack, to = redo ? undoStack : redoStack;
    const saved = from.pop();
    if (!saved) return;
    traceTyping = undefined;
    retiredComposition = undefined;
    to.push(snapshot()); pendingSelection = saved.selection; lastCommitted = saved.value;
    onvalue(saved.value, redo ? 'historyRedo' : 'historyUndo');
  }
  function keys(event: KeyboardEvent) {
    if (!readonly && showGhost && !event.isComposing && !(event.ctrlKey || event.metaKey || event.altKey)
      && (event.key === ' ' || event.key === 'Spacebar' || event.key === 'Enter')) {
      flushPendingComposition(true);
      if (!composing) { event.preventDefault(); return; }
    }
    if (readonly || composing || event.isComposing || !(event.ctrlKey || event.metaKey) || event.altKey) return;
    if (event.key.toLowerCase() === 'z' || event.key.toLowerCase() === 'y') {
      event.preventDefault(); history(event.shiftKey || event.key.toLowerCase() === 'y');
    }
  }
  export function focus(options?: FocusOptions) { element?.focus(options); }
  export function blur() { element?.blur(); }
  export function getValue() { return element ? richCopyText(element) : value; }
  export function getSelectionEnd() { return pendingSelection?.[1] ?? (element ? richCopySelection(element)?.[1] ?? value.length : value.length); }
  export function getSelection(): [number, number] | null { return pendingSelection ?? (element ? richCopySelection(element) : null); }
  export function hasFocus() { return element === document.activeElement; }
  export function pageStarts(text: string, allRuns: TypedRun[]) { return element ? measureCopyPages(element, text, allRuns) : [0]; }
  export function setSelectionRange(start: number, end: number) { if (element) setRichCopySelection(element, start, end); }
  export function resetScroll() {
    if (element) element.scrollTop = 0;
    if (ghostElement) ghostElement.scrollTop = 0;
    paperScrollTop = 0;
  }
  function handleScroll() {
    paperScrollTop = element?.scrollTop ?? 0;
    if (ghostElement && element) ghostElement.scrollTop = element.scrollTop;
  }
  function caretRect() {
    const selection = window.getSelection();
    if (!element || document.activeElement !== element || !selection?.rangeCount || !selection.isCollapsed) return null;
    const range = selection.getRangeAt(0).cloneRange();
    let rect: DOMRect | undefined = range.getClientRects()[0];
    if (!rect && range.startContainer.nodeType === 3 && range.startOffset) {
      range.setStart(range.startContainer, range.startOffset - 1); rect = range.getBoundingClientRect();
    }
    if (!rect) {
      const host = range.startContainer instanceof HTMLElement ? range.startContainer : range.startContainer.parentElement;
      rect = host?.getClientRects()[0] ?? host?.closest('[data-copy-line]')?.getBoundingClientRect();
    }
    return rect;
  }
  export function needsPage() {
    if (!element) return false;
    const selection = richCopySelection(element), rect = caretRect();
    if (!selection || selection[0] !== selection[1] || selection[1] !== getValue().length || !rect) return false;
    const style = getComputedStyle(element), line = parseFloat(style.lineHeight);
    return rect.bottom - element.getBoundingClientRect().top + element.scrollTop > element.clientHeight - parseFloat(style.paddingBottom) - Math.min(line, element.clientHeight / 6);
  }
  export function followCaret() {
    const rect = caretRect();
    if (!element || !rect) return;
    const bounds = element.getBoundingClientRect(), line = parseFloat(getComputedStyle(element).lineHeight);
    if (rect.bottom > bounds.bottom - line) element.scrollTop += rect.bottom - bounds.bottom + line;
    else if (rect.top < bounds.top + line / 2) element.scrollTop -= bounds.top + line / 2 - rect.top;
    handleScroll();
  }
  $effect(() => {
    const target = ghostElement, ghostList = alignedGhost ?? ghostRuns, enabled = showGhost, typedLen = value.length;
    if (!target || !enabled) { renderedGhostRuns = ''; return; }
    untrack(() => {
      const signature = JSON.stringify(ghostList) + ':' + typedLen;
      if (signature === renderedGhostRuns) return;
      renderedGhostRuns = signature;
      renderGhostRuns(target, ghostList, typedLen);
      if (element) target.scrollTop = element.scrollTop;
    });
  });
  $effect(() => {
    void nativeEditRevision;
    const boundaryRender = compositionRenderRevision !== renderedCompositionRevision;
    const target = element, content = value, formatted = runs, reference = alignedGhost ?? ghostRuns;
    const tracing = showGhost && canonicalGhost && alignedGhost !== null;
    if (!target || selecting) return;
    // WebView có thể kết thúc IME khi cả thuộc tính của future sibling đổi.
    // Giữ DOM nguyên trong từ đang gõ; cập nhật bố cục ở ranh giới hoàn tất.
    if (composing && !boundaryRender) return;
    untrack(() => {
      renderedCompositionRevision = compositionRenderRevision;
      if (content !== lastCommitted) { undoStack = []; redoStack = []; lastCommitted = content; traceTyping = undefined; }
      const selection = pendingSelection ?? (document.activeElement === target ? richCopySelection(target) : null);
      pendingSelection = null;
      const signature = JSON.stringify(tracing ? reference : formatted) + ':' + content.length + ':' + Boolean(tracing);
      if (signature === renderedRuns && richCopyText(target) === content) return;
      renderedRuns = signature;
      const scrollTop = target.scrollTop;
      if (tracing) renderTracedCopyRuns(target, reference, content.length);
      else renderCopyRuns(target, formatted);
      // A zero-width placeholder is structural, never part of the user's saved string.
      if ((!content || content.endsWith('\n')) && (!tracing || content.length === canonicalGhost.length)) {
        const br = document.createElement('br'); br.dataset.copyPlaceholder = '';
        const typed = target.querySelectorAll('[data-copy-typed]');
        (tracing ? typed.item(typed.length - 1)?.parentElement ?? target : target.lastElementChild ?? target).append(br);
      }
      if (selection) setRichCopySelection(target, Math.min(selection[0], content.length), Math.min(selection[1], content.length));
      target.scrollTop = scrollTop;
    });
  });
  function normalizeTracingCaret(hit?: EventTarget | null) {
    if (!element || document.activeElement !== element || composing || !showGhost || !canonicalGhost || alignedGhost === null) return;
    const selection = window.getSelection();
    if (!selection?.rangeCount || !selection.isCollapsed) return;
    const anchor = selection.anchorNode;
    if (!anchor || !element.contains(anchor)) return;
    const host = anchor instanceof HTMLElement ? anchor : anchor.parentElement;
    const outsideInk = hit instanceof Element && element.contains(hit)
      && !hit.closest('[data-copy-typed], [data-copy-paragraph-start]');
    if (!outsideInk && host?.closest('[data-copy-typed], [data-copy-paragraph-start]')) return;
    const offsets = richCopySelection(element);
    // iOS đặt caret về đầu khi chạm ranh giới chữ mờ. Sửa sau click mặc định,
    // vẫn giữ vị trí sửa khi người dùng chạm vào chữ đã gõ hoặc chọn một vùng.
    if (outsideInk || !offsets || offsets[0] >= value.length) {
      setRichCopySelection(element, value.length, value.length);
    }
  }
  function clicked(event: MouseEvent) { normalizeTracingCaret(event.target); oncaret(); }
  onMount(() => {
    if (!element) return;
    const pointerDown = () => { selecting = true; };
    const pointerUp = () => { if (selecting) { selecting = false; normalizeTracingCaret(); oncaret(); } };
    const selectionChanged = () => {
      if (element === document.activeElement && element && richCopySelection(element)) oncaret();
    };
    element.addEventListener('pointerdown', pointerDown);
    document.addEventListener('selectionchange', selectionChanged);
    window.addEventListener('pointerup', pointerUp);
    window.addEventListener('pointercancel', pointerUp);
    window.addEventListener('blur', pointerUp);
    let width = 0, height = 0;
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => {
      if (!element || (width === element.clientWidth && height === element.clientHeight)) return;
      width = element.clientWidth; height = element.clientHeight; onlayout?.();
    });
    observer?.observe(element);
    const fontsChanged = () => onlayout?.();
    document.fonts?.addEventListener('loadingdone', fontsChanged);
    return () => {
      if (compositionCommitTimer !== undefined) clearTimeout(compositionCommitTimer);
      compositionTrace = undefined;
      retiredComposition = undefined;
      if (composing) { composing = false; oncomposing(false); }
      element?.removeEventListener('pointerdown', pointerDown);
      document.removeEventListener('selectionchange', selectionChanged);
      window.removeEventListener('pointerup', pointerUp);
      window.removeEventListener('pointercancel', pointerUp);
      window.removeEventListener('blur', pointerUp);
      observer?.disconnect(); document.fonts?.removeEventListener('loadingdone', fontsChanged);
    };
  });
  function retireGhostComposition() {
    const tracing = compositionTrace;
    if (!composing || !showGhost || !tracing?.advanced) return false;
    if (compositionCommitTimer !== undefined) clearTimeout(compositionCommitTimer);
    compositionCommitTimer = undefined;
    composing = false;
    pendingSelection = [tracing.accepted.length, tracing.accepted.length];
    commit(tracing.accepted, 'insertFromComposition');
    compositionReference = '';
    compositionTrace = undefined;
    retiredComposition = tracing;
    const result = reconcileGhostTyping(tracing.reference, tracing.base, { incoming: tracing.raw, autoAdvance: true });
    traceTyping = !result.mismatch && result.text === tracing.accepted ? result.state : undefined;
    oncomposing(false);
    return true;
  }
  function replayRetiredComposition(event: InputEvent) {
    const tracing = retiredComposition;
    retiredComposition = undefined;
    if (!tracing || event.isComposing || !event.data
      || !/^(insertText|insertFromComposition|insertReplacementText)$/u.test(event.inputType)) return;
    const rawKey = compositionKey(tracing.raw), incomingKey = compositionKey(event.data);
    // Sau khi DOM ranh giới thay thế marked range, WebView có thể bỏ compositionend.
    // Chỉ nhận lại một full-word commit; chữ đầu của từ mới vẫn phải được chép.
    if (!rawKey || !incomingKey.startsWith(rawKey)) return;
    const result = reconcileGhostTyping(tracing.reference, tracing.base, { incoming: event.data, autoAdvance: true });
    if (!result.mismatch) traceTyping = result.state;
    return result.mismatch ? tracing.accepted : result.text;
  }
  function flushPendingComposition(forceAdvanced = false) {
    if ((forceAdvanced || compositionCommitTimer !== undefined) && retireGhostComposition()) {
      flushSync();
      return;
    }
    if (compositionCommitTimer === undefined) return;
    clearTimeout(compositionCommitTimer);
    compositionCommitTimer = undefined;
    composing = false;
    changed(new Event('compositionend'));
    // Lượt IME mới phải nhận DOM/caret đã rollback, không kế thừa chữ vừa bị từ chối.
    flushSync();
    compositionReference = '';
    compositionTrace = undefined;
    oncomposing(false);
  }
  function changed(event: Event) {
    if (!element) return;
    const nativeText = richCopyText(element);
    const inputEvent = event as InputEvent;
    if (!inputEvent.isComposing && inputEvent.inputType && inputEvent.inputType !== 'insertCompositionText'
      && retireGhostComposition()) {
      const current = lastCommitted ?? value;
      beforeEdit = { value: current, selection: [current.length, current.length] };
    }
    if (composing) traceTyping = undefined;
    let next = nativeText;
    let rejectedWord: string | undefined;
    const previous = beforeEdit?.value ?? lastCommitted ?? value;
    const accepted = lastCommitted ?? value;
    const ignoredWhitespace = showGhost ? whitespaceEdit(accepted, nativeText) : null;
    if (ignoredWhitespace) {
      next = accepted;
      pendingSelection = ignoredWhitespace;
      renderedRuns = '';
    }
    const liveSelection = richCopySelection(element);
    if (!showGhost && !composing && !inputEvent.isComposing && inputEvent.inputType === 'deleteContentBackward'
      && beforeEdit && next.endsWith('\n\n')) {
      const candidate = next.slice(0, -1), removed = previous.slice(candidate.length);
      const [start, end] = beforeEdit.selection;
      let tail = element.lastChild;
      while (tail?.lastChild) tail = tail.lastChild;
      // WebView thêm BR giữ caret khi xóa chữ cuối sau Enter. Chỉ bỏ ký tự
      // do BR đó sinh ra khi prefix, vùng xóa và caret đều khớp bản trước sửa.
      if (end === previous.length && previous.startsWith(candidate)
        && (start === end ? Boolean(removed) && !/[\r\n]/u.test(removed) : start === candidate.length)
        && liveSelection?.every(offset => offset === candidate.length)
        && tail instanceof HTMLBRElement && !tail.hasAttribute('data-copy-placeholder')
        && tail.previousSibling?.nodeType === Node.TEXT_NODE && tail.previousSibling.textContent?.endsWith('\n')) {
        next = candidate;
        pendingSelection = [next.length, next.length];
        renderedRuns = '';
      }
    }
    const atEnd = beforeEdit
      ? beforeEdit.selection.every(offset => offset >= Math.min(previous.length, next.length))
      : !liveSelection || liveSelection.every(offset => offset >= next.length);
    const reference = compositionReference || (atEnd ? ghostReference(previous) : '');
    const replayedComposition = !composing && inputEvent.inputType ? replayRetiredComposition(inputEvent) : undefined;
    if (replayedComposition !== undefined) {
      next = replayedComposition;
      pendingSelection = [next.length, next.length];
      renderedRuns = '';
    }
    if (!composing && showGhost && reference && atEnd && (event as InputEvent).inputType === 'deleteContentBackward'
      && traceTyping?.text === accepted && traceTyping.completedWord) {
      next = ghostBackspace(reference, accepted).text;
      traceTyping = undefined;
      pendingSelection = [next.length, next.length];
      renderedRuns = '';
    }
    const refKey = compositionKey(reference);
    if (refKey && next.startsWith(previous) && !refKey.startsWith(compositionKey(next))) {
      // Some mobile IMEs/WebViews wrap a word fragment in a DIV or stray newline.
      // Remove the resulting separator only when the appended text still traces the same reference.
      const joined = previous + next.slice(previous.length).replace(/\n/gu, '');
      if (joined !== next && refKey.startsWith(compositionKey(joined))) {
        next = joined;
        if (!composing) pendingSelection = [next.length, next.length];
      }
    }
    if (composing && showGhost && compositionTrace && atEnd) {
      const tracing = compositionTrace;
      let candidate = next.normalize('NFC').replace(/\u00a0/gu, ' ');
      const data = (event as InputEvent | CompositionEvent).data;
      if (tracing.advanced && data && (event.type === 'compositionend'
        || /^(insertCompositionText|insertFromComposition|insertReplacementText)$/u.test((event as InputEvent).inputType ?? ''))) {
        const incomingKey = compositionKey(data);
        const rawKey = compositionKey(tracing.raw);
        // Gboard/WebKit may replace or commit the whole marked word after the
        // boundary render removed its DOM range. Replay that native fragment once.
        if (rawKey && (incomingKey.startsWith(rawKey) || rawKey.startsWith(incomingKey))) candidate = tracing.base + data.normalize('NFC');
      }
      if (candidate.startsWith(tracing.base)) {
        const incoming = candidate.slice(tracing.base.length);
        const result = reconcileGhostInput(tracing.reference, tracing.base, { incoming });
        const advanced = result.mismatch || result.text.length <= tracing.base.length
          ? result.text : advanceGhostWord(tracing.reference, result.text);
        const complete = result.text === tracing.reference && result.text.length > tracing.base.length;
        if (!result.mismatch && (tracing.advanced || advanced !== result.text || complete)) {
          next = advanced;
          tracing.raw = incoming;
          tracing.accepted = next;
          tracing.advanced = true;
          pendingSelection = [next.length, next.length];
          renderedRuns = '';
          compositionRenderRevision++;
        } else if (tracing.advanced && result.mismatch) {
          next = tracing.accepted;
          pendingSelection = [next.length, next.length];
          renderedRuns = '';
          compositionRenderRevision++;
          rejectedWord = nextExpectedGhostWord(tracing.reference, next.length);
        } else {
          tracing.raw = incoming;
        }
      }
    }
    if (!composing && replayedComposition === undefined && showGhost && reference && reference.startsWith(previous) && atEnd) {
      const prevNfc = previous.normalize('NFC').replace(/\u00a0/gu, ' ');
      const nextNfc = next.normalize('NFC').replace(/\u00a0/gu, ' ');
      if (nextNfc.startsWith(prevNfc) && nextNfc.length > prevNfc.length) {
        const incoming = nextNfc.slice(prevNfc.length);
        const res = unmodeledNote(reference, previous, incoming)
          ? { text: previous, mismatch: true, expectedWord: nextExpectedGhostWord(reference, previous.length), state: traceTyping }
          : reconcileGhostTyping(reference, previous, { incoming, autoAdvance: true }, traceTyping);
        traceTyping = res.state;
        if (res.mismatch) {
          next = previous;
          renderedRuns = '';
          pendingSelection = [next.length, next.length];
          rejectedWord = res.expectedWord ?? '';
        } else {
          next = res.text;
          renderedRuns = '';
          pendingSelection = [next.length, next.length];
        }
      } else if (nextNfc !== prevNfc) {
        traceTyping = undefined;
        // Handles mobile IME re-composition, case changes, NFD/NFC shifts,
        // or rapid consecutive words before DOM flush.
        const full = canonicalizeGhostPrefix(reference, nextNfc);
        if (full.matched) {
          next = nextNfc.length > prevNfc.length ? advanceGhostWord(reference, full.text) : full.text;
          renderedRuns = '';
          pendingSelection = [next.length, next.length];
        } else if (nextNfc.length >= prevNfc.length) {
          next = previous;
          renderedRuns = '';
          pendingSelection = [next.length, next.length];
          rejectedWord = nextExpectedGhostWord(reference, previous.length);
        }
      }
    }
    if (!composing && next.length > maxlength) {
      next = next.slice(0, maxlength);
    }
    // A rejected native edit may leave the state unchanged while the DOM and caret changed.
    if (!composing && nativeText !== next && next === value) nativeEditRevision++;
    if (!composing && compositionCommitTimer === undefined) { compositionReference = ''; compositionTrace = undefined; }
    commit(next, (event as InputEvent).inputType ?? '');
    if (rejectedWord !== undefined) onmismatch?.(rejectedWord);
    oncaret();
  }
  function startComposition() {
    flushPendingComposition(true);
    retiredComposition = undefined;
    traceTyping = undefined;
    const effectiveValue = lastCommitted ?? value;
    const currentSelection = pendingSelection ?? (element ? richCopySelection(element) : null);
    beforeEdit = { value: effectiveValue, selection: currentSelection ?? [effectiveValue.length, effectiveValue.length] };
    const domLen = element ? richCopyText(element).length : effectiveValue.length;
    const atEnd = beforeEdit.selection.every(offset => offset >= Math.min(effectiveValue.length, domLen));
    compositionReference = atEnd ? ghostReference(effectiveValue) : '';
    compositionTrace = showGhost && compositionReference && atEnd
      ? { base: effectiveValue, reference: compositionReference, raw: '', accepted: effectiveValue, advanced: false }
      : undefined;
    composing = true; oncomposing(true);
  }
  function endComposition(event: CompositionEvent) {
    if (!composing) return;
    // Chromium can send its final replacement input after compositionend.
    // Keep the composing DOM/range alive until that native commit has finished.
    changed(event);
    if (compositionCommitTimer !== undefined) clearTimeout(compositionCommitTimer);
    compositionCommitTimer = setTimeout(() => {
      flushPendingComposition();
    }, 0);
  }
  function before(event: InputEvent) {
    onbeforeinput(event);
    if (event.defaultPrevented || !element) return;
    if (readonly) { event.preventDefault(); return; }
    if (showGhost && whitespaceInput(event)) {
      if (!event.isComposing) flushPendingComposition(true);
      event.preventDefault(); return;
    }
    if (!event.isComposing && event.inputType !== 'insertCompositionText') retireGhostComposition();
    let finalizedComposition = false;
    if (compositionCommitTimer !== undefined && !event.isComposing && event.inputType !== 'insertCompositionText' && event.inputType !== 'insertFromComposition') {
      if (event.cancelable) {
        flushPendingComposition();
      } else {
        clearTimeout(compositionCommitTimer);
        compositionCommitTimer = undefined;
        composing = false;
        oncomposing(false);
        finalizedComposition = true;
      }
    }
    if (composing || event.isComposing) return;
    if (event.inputType === 'historyUndo' || event.inputType === 'historyRedo') {
      event.preventDefault(); history(event.inputType === 'historyRedo'); return;
    }
    const currentValue = lastCommitted ?? value;
    const selection = pendingSelection ?? richCopySelection(element);
    if (!finalizedComposition) {
      beforeEdit = { value: currentValue, selection: selection ?? [currentValue.length, currentValue.length] };
    }
    if (!event.cancelable) return;
    const replayedComposition = replayRetiredComposition(event);
    if (replayedComposition !== undefined) {
      event.preventDefault();
      pendingSelection = [replayedComposition.length, replayedComposition.length];
      renderedRuns = '';
      if (replayedComposition !== currentValue) commit(replayedComposition, event.inputType);
      else { beforeEdit = null; nativeEditRevision++; }
      return;
    }
    const reference = ghostReference(currentValue);
    // Trace new letters after the exact raw prefix. Edits within it keep native selection behavior.
    const domLen = richCopyText(element).length;
    const atEnd = selection?.[0] === selection?.[1] && selection?.[1] !== undefined
      && (selection[1] === currentValue.length || selection[1] === domLen);
    const tracing = reference && atEnd;
    if (tracing) {
      if (event.data && unmodeledNote(reference, currentValue, event.data)) {
        event.preventDefault(); onmismatch?.(nextExpectedGhostWord(reference, currentValue.length)); return;
      }
      if (event.inputType === 'deleteContentBackward') {
        event.preventDefault();
        const res = ghostBackspace(reference, currentValue);
        traceTyping = undefined;
        pendingSelection = [res.text.length, res.text.length];
        commit(res.text, 'deleteContentBackward');
        return;
      }
      if (event.inputType === 'deleteContentForward') {
        event.preventDefault();
        return;
      }
      if (event.inputType === 'insertParagraph' || event.inputType === 'insertLineBreak' || event.inputType === 'insertText') {
        event.preventDefault();
        const res = reconcileGhostTyping(reference, currentValue, {
          incoming: event.data ?? '\n',
          inputType: event.inputType,
          autoAdvance: true,
        }, traceTyping);
        traceTyping = res.state;
        if (res.mismatch) {
          onmismatch?.(res.expectedWord ?? '');
          return;
        }
        pendingSelection = [res.text.length, res.text.length];
        commit(res.text, event.inputType);
        return;
      }
    }
    if (event.inputType === 'insertParagraph' || event.inputType === 'insertLineBreak') {
      event.preventDefault();
      const [start, end] = selection ?? [currentValue.length, currentValue.length];
      const next = currentValue.slice(0, start) + '\n' + currentValue.slice(end);
      if (next.length > maxlength) return;
      pendingSelection = [start + 1, start + 1];
      commit(next, event.inputType);
    }
  }
  async function paste(event: ClipboardEvent) {
    if (readonly) { event.preventDefault(); return; }
    if (!allowPaste) { ondisallow(event); return; }
    event.preventDefault();
    if (!element || composing) return;
    const pasted = (event.clipboardData?.getData('text/plain') ?? '').replace(/\r\n?/g, '\n');
    if (onreferencepaste && await onreferencepaste(pasted)) return;
    if (!element || composing || readonly) return;
    traceTyping = undefined;
    retiredComposition = undefined;
    const [start, end] = richCopySelection(element) ?? [value.length, value.length];
    const plain = pasted.slice(0, Math.max(0, maxlength - value.length + end - start));
    pendingSelection = [start + plain.length, start + plain.length];
    beforeEdit = snapshot(); commit(value.slice(0, start) + plain + value.slice(end), 'insertFromPaste');
  }
  function blurred() {
    if (compositionCommitTimer !== undefined || compositionTrace?.advanced) {
      flushPendingComposition(true);
    } else if (composing) {
      composing = false;
      changed(new Event('compositionend'));
      flushSync();
      compositionReference = '';
      compositionTrace = undefined;
      oncomposing(false);
    }
    if (element) rememberedSelection = richCopySelection(element);
  }
</script>

<div class="rich-copy-container" style:font-family={font} style:--copy-font-scale={scale} style:--copy-font-size={size + 'px'} style:--copy-scroll-top={paperScrollTop + 'px'}>
  {#if showGhost}
    <!-- Match WebKit's editable text metrics while inert keeps this visual layer unfocusable and uneditable. -->
    <div class="rich-copy-ghost notranslate" translate="no" lang="vi" aria-hidden="true" inert tabindex="-1" contenteditable={!readonly} spellcheck="false" autocapitalize="off" {...{ autocorrect: 'off' }} onbeforeinput={event => event.preventDefault()} onpaste={event => event.preventDefault()} bind:this={ghostElement} style:font-family={font} style:--copy-font-scale={scale} style:--copy-font-size={size + 'px'}></div>
  {/if}
  <div id="copy-text" class="rich-copy notranslate" class:rich-copy-mismatch={mismatch} translate="no" lang="vi" bind:this={element} contenteditable={!readonly} role="textbox" tabindex="0" aria-readonly={readonly} aria-multiline="true" aria-label={label} aria-invalid={invalid} aria-describedby="copy-input-help" data-placeholder={placeholder} data-empty={!value} data-has-ghost={showGhost} style:font-family={font} style:--copy-font-scale={scale} style:--copy-font-size={size + 'px'} spellcheck="false" autocapitalize="off" {...{ autocorrect: 'off' }} onbeforeinput={before} oninput={changed} onkeydown={keys} onkeyup={oncaret} onclick={clicked} onfocus={focused} onscroll={handleScroll} onblur={blurred} onpaste={paste} ondrop={event => { event.preventDefault(); ondisallow(event); }} oncompositionstart={startComposition} oncompositionend={endComposition}></div>
</div>

<style>
  .rich-copy-container{position:relative;display:flex;flex-direction:column;flex:1;min-height:120px;width:100%;min-width:0;overflow:hidden}
  /* One rear paper surface keeps notebook rules below both glyph layers. */
  .rich-copy-container::before{content:'';position:absolute;inset:0;z-index:0;pointer-events:none;padding:14px 20px;box-sizing:border-box;font-size:calc(var(--copy-font-size,20px) * var(--copy-font-scale,1));background-image:repeating-linear-gradient(to bottom,transparent 0,transparent calc(1em * var(--copy-line-height,1.8) - 1px),var(--copy-paper-rule,var(--border)) calc(1em * var(--copy-line-height,1.8) - 1px),var(--copy-paper-rule,var(--border)) calc(1em * var(--copy-line-height,1.8)));background-origin:content-box;background-clip:content-box;background-position:0 calc(0px - var(--copy-scroll-top,0px))}
  .rich-copy-ghost{z-index:1}
  .rich-copy{z-index:2}
  .rich-copy-ghost{position:absolute;inset:0;display:block;width:100%;height:100%;padding:14px 20px;box-sizing:border-box;overflow-y:scroll;scrollbar-width:thin;scrollbar-color:transparent transparent;pointer-events:none;user-select:none;-webkit-user-select:none;white-space:pre-wrap;overflow-wrap:anywhere;font-size:calc(var(--copy-font-size,20px) * var(--copy-font-scale,1));line-height:var(--copy-line-height,1.8);color:var(--copy-paper-ink);opacity:var(--copy-ghost-opacity)}
  .rich-copy-ghost::-webkit-scrollbar,.rich-copy[data-has-ghost="true"]::-webkit-scrollbar{width:8px;background:transparent}
  .rich-copy-ghost::-webkit-scrollbar-thumb{background:transparent}
  .rich-copy :global([data-copy-future]){user-select:none;pointer-events:none}
  .rich-copy :global([data-copy-future])::after{content:attr(data-copy-future);visibility:hidden}
  .rich-copy[data-has-ghost="true"]{overflow-y:scroll}
  .rich-copy[data-has-ghost="true"] :global([data-copy-line]),.rich-copy-ghost :global([data-copy-line]){margin-bottom:0;white-space:normal}
  .rich-copy-ghost :global([data-copy-line]){min-height:calc(1em * var(--copy-line-height,1.8));white-space:normal;text-align-last:auto}
  .rich-copy-ghost :global([data-copy-line][style*="justify"]){text-align-last:left}
  .rich-copy :global([data-copy-typed]){color:var(--copy-paper-ink);opacity:1}
  .rich-copy[data-has-ghost="false"] :global(em){font-style:normal}
  .rich-copy[data-has-ghost="false"] :global([style*="italic"] em){font-style:italic}
  .rich-copy[data-has-ghost="false"] :global([data-copy-line]){white-space:pre-wrap}
  .rich-copy{position:relative;display:block;flex:1;min-height:120px;width:100%;padding:14px 20px;box-sizing:border-box;overflow:auto;overscroll-behavior:contain;white-space:pre-wrap;overflow-wrap:anywhere;font-size:calc(var(--copy-font-size,20px) * var(--copy-font-scale,1));line-height:var(--copy-line-height,1.8);outline:none;background-color:transparent}
  .rich-copy:focus{box-shadow:inset 0 0 0 2px var(--gold)}
  .rich-copy.rich-copy-mismatch:focus,.rich-copy.rich-copy-mismatch{box-shadow:inset 0 0 0 2px var(--danger-text)}
  .rich-copy{touch-action:pan-y;scrollbar-width:thin;scrollbar-color:var(--gold) transparent;scroll-padding-block:24px}
  .rich-copy[data-empty="true"]:not([data-has-ghost="true"])::before{content:attr(data-placeholder);position:absolute;color:var(--text2);opacity:.7;pointer-events:none}
  .rich-copy :global([data-copy-line]){min-height:calc(1em * var(--copy-line-height,1.8));white-space:pre-line;text-align-last:auto;margin-bottom:0}
  .rich-copy :global([data-copy-line][style*="justify"]){text-align-last:left}
  @media(max-width:700px){.rich-copy-container{min-height:90px}.rich-copy-container::before,.rich-copy-ghost{padding:10px 8px}.rich-copy{min-height:90px;padding:10px 8px}.rich-copy-ghost::-webkit-scrollbar,.rich-copy[data-has-ghost="true"]::-webkit-scrollbar{width:0}}
  @media(max-height:520px){.rich-copy-container{min-height:64px}.rich-copy{min-height:64px}}
  :global(.keyboard-open) .rich-copy-container{min-height:40px}
  :global(.keyboard-open) .rich-copy{min-height:40px}
</style>
