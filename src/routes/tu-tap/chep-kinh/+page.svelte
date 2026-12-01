<script lang="ts">
  import { modalDialog } from '$lib/browser/modal-dialog';
  import { confirmInApp } from '$lib/browser/app-dialog';
  import { uiScrollBehavior } from '$lib/browser/ui-motion';
  import { createReaderTextToSpeech, type ReaderSpeechState } from '$lib/components/reader/reader-text-to-speech';
  import { getNativeReaderSpeech } from '$lib/browser/native-reader-speech';
  import { getThemeContext, type LightPalette } from '$lib/stores/theme.svelte';
  import { getLocaleContext } from '$lib/stores/locale.svelte';
  import { copyingCarryStart, editCopyingPage } from '$lib/domain/practice/copying-pages';
  import { recordCompletedBookCopy } from '$lib/browser/copying-completion';
  import { createCopyBookRuns, type CopyMode, type CopyBookRunSnapshot } from '$lib/browser/scripture-copying-book-runs';
  import { createPrincipalStorage } from '$lib/browser/principal-storage';
  import { createPracticeSyncClient } from '$lib/browser/practice-storage';
  import { canPasteCopy } from '$lib/domain/practice/copying-access';
  import RichCopyEditor from '$lib/components/RichCopyEditor.svelte';
  import CopyingPreparation from '$lib/components/practice/copying/CopyingPreparation.svelte';
  import { formatTypedCopy, overlayUserFormatRuns, toggleFormatSpansRange, updateFormatSpansOnEdit, formatAtCursor, type TypedRun, type UserFormatSpan } from '$lib/domain/practice/copying-typed-format';
  import { formatGhostRuns, clipGhostRuns, alignGhostRuns, canonicalizeGhostPrefix } from '$lib/domain/practice/copying-ghost-format';
  import '$lib/styles/copying-fonts.css';
  import { copyingChapterProgress } from '$lib/domain/practice/copying-progress';
  import { copyingBlockCompleted, copyingChapterCompletion, copyingChapterReachedEnd, copyingTextCompletion } from '$lib/domain/practice/copying-completion-progress';
  import { copySourceText, copySourceLayoutLines } from '$lib/domain/practice/copying-formatting';
  import sourceLayouts from '$lib/data/scripture-copying/layouts.json';
  import { Check, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, PenLine, Settings, Save, Maximize, Minimize, ArrowDownUp, BookOpen, SlidersHorizontal, Volume2, Square, X, List } from '@lucide/svelte';
  import { copyingSentences, copyingCursorPosition, copyingSourceWordLines } from '$lib/domain/practice/copying-follow';
  import { buildCopyReferenceSections, findCopyReferenceSection, projectCopyReferenceSection, annotateCopyReferenceProjection, copyReferenceSourceOffset, copyReferenceDraftBlock, type CopyReferenceSection } from '$lib/domain/practice/copying-reference';
  import { createInterfaceTranslator } from '$lib/i18n/copying-interface';
  const localizeUi = createInterfaceTranslator();
  const locale = getLocaleContext();
  let speechState = $state<ReaderSpeechState>('idle');
  let speechRate = $state(1);
  const theme = getThemeContext();
  const paperChoices = ['auto', 'white', 'cream', 'gray', 'purple', 'dark'] as const;
  const paperLabels = { auto: 'Tự động', white: 'Trắng', cream: 'Kem', gray: 'Xám', purple: 'Tím', dark: 'Tối' } as const;
  const paperChoice = $derived(theme.mode === 'light' ? theme.palette : theme.mode);
  function choosePaper(value: LightPalette | 'auto' | 'dark') {
    if (value === 'auto' || value === 'dark') theme.apply(value);
    else theme.apply('light', value);
  }
  let lineSpacing = $state(1.8);
  let nativeSpeechSettings = $state(false);
  let iosSpeechGuidance = $state(false);
  let readingSentence = $state<number | null>(null);
  let readingWord = $state<number | undefined>(undefined);
  let advancingSpeech = false;
  let autoAdvanceTimer: ReturnType<typeof setTimeout> | undefined;
  let autoAdvancePending = $state(false);
  let autoAdvancingBlock = $state(false);
  let focusAfterChapter: { scope: string; book: string; chapter: number } | null = null;

  function cancelAutoAdvance() {
    if (autoAdvanceTimer !== undefined) {
      clearTimeout(autoAdvanceTimer);
      autoAdvanceTimer = undefined;
    }
    autoAdvancePending = false;
  }

  async function triggerAutoAdvanceBlock() {
    cancelAutoAdvance();
    if (step !== 'write' || loading || !chapter || restarting || networkBusy || composing || autoAdvancingBlock) return;
    const current = ticket;
    autoAdvancingBlock = true;
    try {
      if (block === chapter.blocks.length - 1) {
        if (!book || chapterNumber >= book.chapters.length || !chapterComplete) return;
        await workspace.flushLocal();
        if (current !== ticket || step !== 'write') return;
        focusAfterChapter = { scope, book: selected, chapter: chapterNumber + 1 };
        chapterNumber++;
        return;
      }
      const nextBlock = block + 1;
      await goBlock(nextBlock);
      await tick();
      if (current !== ticket || step !== 'write' || block !== nextBlock) return;
      editor?.focus({ preventScroll: true });
      editor?.setSelectionRange(0, 0);
    } catch {
      if (current === ticket) {
        localError = true;
        localStatus = localizeUi("Không thể lưu trên máy. Hãy giữ màn hình này và thử lại.");
      }
    } finally {
      autoAdvancingBlock = false;
    }
  }

  function checkTypingAutoAdvance(currentText: string, inputType = '') {
    cancelAutoAdvance();
    if (step !== 'write' || loading || !chapter || composing || restarting) return;
    if (block === chapter.blocks.length - 1 && (!book || chapterNumber >= book.chapters.length || !chapterComplete)) return;
    const isFinished = !hasOpenCopyNote(currentText) && copyingBlockCompleted(chapter.blocks[block], currentText);
    if (!isFinished) return;
    if (inputType === 'insertParagraph' || inputType === 'insertLineBreak') {
      void triggerAutoAdvanceBlock();
      return;
    }
    autoAdvancePending = true;
    const current = ticket, expectedBlock = block;
    autoAdvanceTimer = setTimeout(() => {
      autoAdvanceTimer = undefined;
      autoAdvancePending = false;
      if (current !== ticket || block !== expectedBlock || !chapter || !copyingBlockCompleted(chapter.blocks[block], text)) return;
      void triggerAutoAdvanceBlock();
    }, 600);
  }

  async function handleAdvanceSpeech(): Promise<boolean> {
    if (step !== 'write' || loading || composing || networkBusy || restarting) return false;
    if (!chapter || block >= chapter.blocks.length - 1) {
      message = localizeUi('✓ Đã đọc xong đoạn cuối của phẩm/quyển này.');
      return false;
    }
    const current = ticket, currentScope = scope, currentBook = selected, currentChapter = chapterNumber, nextBlock = block + 1;
    advancingSpeech = true;
    try {
      await goBlock(nextBlock);
      await tick();
      if (current !== ticket || scope !== currentScope || selected !== currentBook || chapterNumber !== currentChapter || step !== 'write' || loading || block !== nextBlock) return false;
      if (sourceElement) sourceElement.scrollTop = 0;
      return true;
    } catch {
      return false;
    } finally {
      advancingSpeech = false;
    }
  }

  const sampleSpeech = createReaderTextToSpeech({
    minimumRate: 0.3,
    getChunks: () => {
      if (sourceSentences && sourceSentences.length) {
        return sourceSentences.map(line => line.parts.map(p => p.text).join(''));
      }
      return chapter ? [copySourceText(chapter.blocks[block])] : [];
    },
    getLocale: () => locale.current,
    getSpeechLocale: () => (locale.current === 'en' ? 'en' : 'vi'),
    initialRate: untrack(() => speechRate),
    onAdvance: handleAdvanceSpeech,
    onState: state => {
      speechState = state;
      if (state !== 'playing' && state !== 'paused') {
        readingSentence = null;
        readingWord = undefined;
      }
    },
    onNotify: text => { message = text; },
    onChunkStart: (index) => {
      readingSentence = index >= 0 ? index : null;
      readingWord = undefined;
    },
    onChunkBoundary: (info) => {
      if (info.chunkIndex < 0 || !sourceWordLines[info.chunkIndex]) return;
      readingSentence = info.chunkIndex;
      const words = sourceWordLines[info.chunkIndex];
      let offset = 0;
      for (const part of words) {
        const len = part.text.length;
        if (info.charIndex >= offset && info.charIndex < offset + len) {
          if (part.word !== undefined) {
            readingWord = part.word;
          }
          break;
        }
        offset += len;
      }
    },
    onChunkEnd: () => {
      readingWord = undefined;
    }
  });
  function toggleSampleSpeech() {
    if (speechState === 'playing') sampleSpeech.pause();
    else if (speechState !== 'loading') sampleSpeech.play();
  }
  async function openSpeechSettings() {
    sampleSpeech.pause();
    if (nativePlatform() === 'ios') {
      message = localizeUi(locale.current === 'en'
        ? 'Hãy mở Cài đặt iPhone → Trợ năng → Nội dung được đọc để tải giọng tiếng Anh.'
        : 'Hãy mở Cài đặt iPhone → Trợ năng → Nội dung được đọc để tải giọng tiếng Việt.');
      return;
    }
    try { await getNativeReaderSpeech()?.openSettings(); }
    catch {
      message = localizeUi(locale.current === 'en'
        ? 'Hãy mở Cài đặt Android → Chuyển văn bản thành giọng nói để tải giọng tiếng Anh.'
        : 'Hãy mở Cài đặt Android → Chuyển văn bản thành giọng nói để tải giọng tiếng Việt.');
    }
  }
  onMount(() => {
    const hasNativeSpeech = Boolean(getNativeReaderSpeech());
    nativeSpeechSettings = nativePlatform() === 'android' && hasNativeSpeech;
    iosSpeechGuidance = nativePlatform() === 'ios' && hasNativeSpeech;
  });
  $effect(() => {
    selected; chapterNumber; step; block;
    if (advancingSpeech) return;
    sampleSpeech.stop();
    readingSentence = null;
    readingWord = undefined;
  });
  import { onMount, onDestroy, tick, untrack } from 'svelte';
  onDestroy(() => {
    cancelAutoAdvance();
    clearGhostMismatch();
    sampleSpeech.destroy();
    clearGuestBannerTimer();
    finishCloudChoice(false);
    finishLeaveChoice('stay');
  });
  import { routineCopyChoice } from '$lib/browser/routine-copy-navigation';
  import { beforeNavigate, goto } from '$app/navigation';
  import { acquireScrollLock as lockBodyScroll } from '$lib/browser/scroll-lock';
  import { nativePlatform } from '$lib/browser/native-platform';
  import { createQuery, useQueryClient } from '@tanstack/svelte-query';
  import { getSessionContext } from '$lib/stores/session.svelte';
  import { fetchWithSessionRefresh, requireBrowserCsrf } from '$lib/browser/session-csrf';
  import { serverStateKeys } from '$lib/browser/server-state';
  import { createCopyStore, createCopyBookRunStore } from '$lib/browser/scripture-copying-storage';
  import { readLatestCopyingSnapshot, sendCopyingSnapshot, type CopyCloudSnapshot } from '$lib/browser/scripture-copying-api';
  import { copyDraftKey, createCopyId, createCopyWorkspace, type CopyDraft, type CopyStore } from '$lib/browser/scripture-copying-workspace';
  import { COPYING_BOOKS, COPY_NOTICE, compareCopy, normalizeCopyText, isBlockedCopyInput, hasOpenCopyNote, type CopyBook, type CopyBookId, type CopyIssue } from '$lib/domain/practice/scripture-copying';

  const session = getSessionContext();
  const queryClient = useQueryClient();
  let mounted = $state(false);
  let completionRun = $state('');
  let completionDialogOpen = $state(false);
  let bookSnapshot = $state<CopyBookRunSnapshot | null>(null);
  let bookRuns: ReturnType<typeof createCopyBookRuns>;
  let completionCheck = '';
  let completionError = $state(false);
  let restarting = $state(false);
  let archivePreview = $state<CopyDraft | null>(null);
  let practiceSync: ReturnType<typeof createPracticeSyncClient> | undefined;
  let selected = $state<CopyBookId>('dia-tang');
  let chapterNumber = $state(1);
  type ReferenceNavigation = { scope: string; bookId: string; version: string; chapter: number; sectionId: string; sequence: number };
  let pendingReferenceNavigation: ReferenceNavigation | null = null;
  let referenceNavigationSequence = 0;
  let referenceNavigating = $state(false);
  let book = $state<CopyBook | null>(null);
  let block = $state(0);
  let sourceFontSize = $state(20);
  let editorFontSize = $state(20);
  async function changeEditorFontSize(delta: number) {
    pageTurnPending = false;
    editorFontSize = Math.max(14, Math.min(40, editorFontSize + delta));
    try { localStorage.setItem('tt_copy_font_size_v1', String(editorFontSize)); } catch { /* Device preference only. */ }
    await tick(); scheduleEditorReflow();
  }
  const fontOptions = [
    { id: 'reader', name: 'Bookerly', family: 'Bookerly, Georgia, serif' },
    { id: 'mali', name: 'Mali (viết tay)', family: 'CopyMali, Bookerly, Georgia, serif' },
    { id: 'hipsteria', scale: 1.2, name: 'iCiel Hipsteria', family: 'CopyHipsteria, Bookerly, Georgia, serif' },
    { id: 'autogate', name: 'MTD Autogate Stamp', family: 'CopyAutogate, Bookerly, Georgia, serif' },
    { id: 'brignola', scale: 1.35, name: 'MTD Brignola Script', family: 'CopyBrignola, Bookerly, Georgia, serif' },
  ];
  let selectedFont = $state('reader');
  const editorFont = $derived(fontOptions.find(font => font.id === selectedFont)?.family ?? fontOptions[0].family);
  const editorScale = $derived(fontOptions.find(font => font.id === selectedFont)?.scale ?? 1);
  async function chooseFont(event: Event) {
    selectedFont = (event.currentTarget as HTMLSelectElement).value;
    await tick();
    try { await document.fonts.load(`${editorFontSize * editorScale}px ${editorFont}`); } catch { /* Keep the readable fallback. */ }
    scheduleEditorReflow();
  }

  let fontSheetOpen = $state(false);
  let sizeSheetOpen = $state(false);

  async function selectFontAndClose(fontId: string) {
    selectedFont = fontId;
    fontSheetOpen = false;
    await tick();
    try { await document.fonts.load(`${editorFontSize * editorScale}px ${editorFont}`); } catch { /* Keep the readable fallback. */ }
    scheduleEditorReflow();
  }

  async function selectSizeAndClose(size: number) {
    editorFontSize = size;
    sizeSheetOpen = false;
    try { localStorage.setItem('tt_copy_font_size_v1', String(editorFontSize)); } catch { /* Device preference only. */ }
    await tick();
    scheduleEditorReflow();
  }

  let draft = $state<(CopyDraft & { dirty: boolean; saving: boolean }) | null>(null);
  let loading = $state(true);
  let localStatus = $state('');
  let localError = $state(false);
  let localSavePending = $state(false);
  let message = $state('');
  let networkBusy = $state(false);
  let showIntro = $state(true);
  let guestDraft = $state<CopyDraft | null>(null);
  let showGuestBanner = $state(false);
  let guestBannerTimer: ReturnType<typeof setTimeout> | null = null;

  function clearGuestBannerTimer() {
    if (guestBannerTimer) {
      clearTimeout(guestBannerTimer);
      guestBannerTimer = null;
    }
  }

  function dismissGuestBanner() {
    clearGuestBannerTimer();
    showGuestBanner = false;
  }
  let text = $state('');
  let editorPages = $state<number[]>([0]);
  let editorPage = $state(0);
  let continuousScroll = $state(true);
  function toggleEditorScroll() {
    caretPosition = editor ? editorPages[editorPage] + editor.getSelectionEnd() : caretPosition;
    continuousScroll = !continuousScroll;
    scheduleEditorReflow();
  }
  let legacyGhostEnabled = false;
  const ghostEnabled = $derived(bookSnapshot?.mode === 'ghost');
  let pendingMode = $state<CopyMode | ''>('');
  let finishChoiceOpen = $state(false);
  let finishError = $state('');
  let modeTitle = $state<HTMLHeadingElement>();
  async function selectCopyMode() {
    if (!pendingMode || !book || !bookSnapshot || loading || restarting || networkBusy) return;
    const current = ticket;
    restarting = true;
    try {
      const snapshot = await bookRuns.selectMode(scope, book, bookSnapshot.runId, pendingMode);
      if (current !== ticket) return;
      bookSnapshot = snapshot;
      pendingMode = '';
      clearGhostMismatch();
    } catch {
      if (current === ticket) { message = localizeUi('Chưa lưu được chế độ chép. Bản chép vẫn được giữ nguyên.'); return; }
    } finally { if (current === ticket) restarting = false; }
    if (current === ticket) await beginWriting();
  }
  async function finishCopying(completed = false) {
    if (!(completed ? completionDialogOpen && bookComplete && completionRun === bookSnapshot?.runId : finishChoiceOpen) || !book || !bookSnapshot || loading || restarting || networkBusy || composing || referenceNavigating) return;
    const current = ticket, previousRun = bookSnapshot.runId;
    cancelAutoAdvance();
    sampleSpeech.stop();
    restarting = true;
    finishError = '';
    try {
      await workspace.flushLocal();
      if (current !== ticket) return;
      const fresh = await bookRuns.finishRun(scope, book, previousRun);
      if (current !== ticket) return;
      bookSnapshot = fresh;
      latestCopy = null; latestNotice = '';
      finishChoiceOpen = false; step = 'ended'; optionsOpen = false;
      // Reload the new durable run. A stale workspace cannot write over its new bookRunId.
      await loadLocal(scope, selected, chapterNumber);
      if (bookSnapshot?.runId !== fresh.runId) return;
      pendingMode = ''; step = 'ended'; optionsOpen = false;
      if (completed) await startAfterFinish();
      await tick(); modeTitle?.focus({ preventScroll: true });
    } catch {
      if (current === ticket) { finishError = localizeUi('Chưa kết thúc được lượt chép. Bản đang chép vẫn được giữ nguyên. Hãy thử lại.'); if (completed) message = finishError; }
    } finally { if (current === ticket) restarting = false; }
  }
  async function leaveCompletedCopy() {
    if (restarting || networkBusy || !completionDialogOpen) return;
    const current = ticket;
    try {
      await workspace.flushLocal();
      if (current !== ticket) return;
      approvedLocalDeparture = localDepartureKey();
      completionDialogOpen = false;
      await goto('/tu-tap');
    } catch {
      if (current === ticket) message = localizeUi('Chưa rời được bản chép. Bản đã hoàn thành vẫn được giữ nguyên.');
    }
  }
  async function startAfterFinish() {
    if (loading || restarting || networkBusy || !book) return;
    pendingMode = ''; block = 0;
    if (chapterNumber !== 1) chapterNumber = 1;
    step = 'mode';
    await tick(); modeTitle?.focus({ preventScroll: true });
  }

  let ghostMismatchWord = $state('');
  let ghostMismatchTimer: ReturnType<typeof setTimeout> | undefined;
  function clearGhostMismatch() {
    ghostMismatchWord = '';
    if (ghostMismatchTimer !== undefined) {
      clearTimeout(ghostMismatchTimer);
      ghostMismatchTimer = undefined;
    }
  }
  function triggerGhostMismatch(expectedWord: string) {
    ghostMismatchWord = expectedWord;
    if (ghostMismatchTimer !== undefined) clearTimeout(ghostMismatchTimer);
    ghostMismatchTimer = setTimeout(() => {
      ghostMismatchWord = '';
      ghostMismatchTimer = undefined;
    }, 1500);
  }
  let caretPosition = $state<number | null>(null);
  let pageTurnPending = false;
  const pageText = $derived(text.slice(editorPages[editorPage], editorPages[editorPage + 1] ?? text.length));
  async function goEditorPage(next: number) {
    if (next < 0 || next >= editorPages.length || composing || restarting) return;
    editorPage = next; pageTurnPending = false;
    await tick();
    editor?.focus({ preventScroll: true });
    editor?.setSelectionRange(0, 0);
    if (editor) editor.resetScroll();
    caretPosition = editorPages[next];
  }
  let issues = $state<CopyIssue[]>([]);
  let checked = $state(false);
  let reviewComplete = $state(false);
  let cloudCursor = $state('');
  let composing = $state(false);
  let editor = $state<ReturnType<typeof RichCopyEditor>>();
  let store: CopyStore;
  let workspace: ReturnType<typeof createCopyWorkspace>;
  let ticket = 0;
  let editTicket = 0;
  let caretFollowFrame: number | undefined;
  let reflowFrame: number | undefined;
  let reflowPending = false;
  let reflowSequence = 0;
  function scheduleEditorReflow() {
    if (step !== 'write' || !editor) return;
    if (composing) { reflowPending = true; return; }
    if (reflowFrame !== undefined) cancelAnimationFrame(reflowFrame);
    reflowFrame = requestAnimationFrame(() => { reflowFrame = undefined; void reflowEditorPages(); });
  }
  async function reflowEditorPages() {
    const target = editor, current = ++reflowSequence;
    if (!target || composing || step !== 'write') return;
    const focused = target.hasFocus();
    const caret = Math.min(text.length, focused ? editorPages[editorPage] + target.getSelectionEnd() : caretPosition ?? text.length);
    const starts = continuousScroll ? [0] : target.pageStarts(text, editorTextRuns(text));
    if (starts.length === editorPages.length && starts.every((start, index) => start === editorPages[index])) return;
    editorPages = starts;
    editorPage = Math.max(0, starts.findIndex((start, index) => caret >= start && caret < (starts[index + 1] ?? Infinity)));
    pageTurnPending = false;
    await tick();
    if (current !== reflowSequence || editor !== target || composing || step !== 'write') return;
    caretPosition = caret;
    if (focused) {
      target.focus({ preventScroll: true });
      target.setSelectionRange(caret - starts[editorPage], caret - starts[editorPage]);
      target.followCaret();
    }
  }
  function followEditorCaret() {
    if (!editor || !editor.hasFocus()) return;
    caretPosition = Math.min(text.length, editorPages[editorPage] + editor.getSelectionEnd());
    if (composing && !continuousScroll) return;
    if (caretFollowFrame !== undefined) cancelAnimationFrame(caretFollowFrame);
    const target = editor, current = ticket, currentBlock = block, currentPage = editorPage, pageStart = editorPages[editorPage];
    if (!ghostEnabled && !composing && !caretFormatPinned) {
      const sel = editor.getSelection();
      if (sel && sel[0] === sel[1]) {
        const at = formatAtCursor(userFormatSpans, pageStart + sel[1]);
        activeBold = at.bold;
        activeItalic = at.italic;
      }
    }
    caretFollowFrame = requestAnimationFrame(async () => {
      caretFollowFrame = undefined;
      // Intercepted ghost input restores its selection during the Svelte render.
      await tick();
      if (current !== ticket || block !== currentBlock || editorPage !== currentPage || editorPages[editorPage] !== pageStart
        || editor !== target || step !== 'write' || !target.hasFocus()) return;
      caretPosition = Math.min(text.length, pageStart + target.getSelectionEnd());
      if (composing) {
        if (continuousScroll) target.followCaret();
        return;
      }
      const turn = pageTurnPending; pageTurnPending = false;
      const carry = !continuousScroll && turn && target.needsPage() ? copyingCarryStart(target.getValue()) : 0;
      if (carry > 0) {
        const nextStart = editorPages[editorPage] + carry;
        editorPages = [...editorPages.slice(0, editorPage + 1), nextStart, ...editorPages.slice(editorPage + 1)];
        editorPage++;
        await tick();
        if (current !== ticket || block !== currentBlock || editorPage !== currentPage + 1 || editorPages[editorPage] !== nextStart
          || editor !== target || composing || step !== 'write' || !target.hasFocus()) return;
        target.focus({ preventScroll: true });
        target.setSelectionRange(target.getValue().length, target.getValue().length);
        target.resetScroll();
        caretPosition = editorPages[editorPage] + target.getValue().length;
      } else target.followCaret();
    });
  }
  let rejectedInput = false;
  let acceptedText = '';
  let previousOwner = '';
  let latestScope = '';
  let viewScope = '';
  let latestCopy = $state<CopyCloudSnapshot | null>(null);
  let latestNotice = $state('');
  let unsentEdition = $state<string | null>(null);
  let cloudChoiceOpen = $state(false);
  let resolveCloudChoice: ((openCloud: boolean) => void) | undefined;
  let leaveChoiceOpen = $state(false);
  let resolveLeaveChoice: ((choice: 'stay' | 'local' | 'save') => void) | undefined;
  let saveFeedback = $state<{ tone: 'success' | 'error'; title: string; body: string } | null>(null);
  let approvedLocalDeparture = '';
  const canPaste = $derived(canPasteCopy(session.value.authenticated, session.value.user?.role));
  const owner = $derived(session.value.authenticated ? session.value.user?.id ?? '' : '');
  const scope = $derived(owner ? `account:${owner}` : 'guest');
  const chapter = $derived(book?.id === selected ? book.chapters[chapterNumber - 1] : undefined);
  const chapterCompletion = $derived(chapter && draft && draft.sutraId === selected && draft.chapter === chapterNumber ? copyingChapterCompletion(chapter.blocks, draft.texts) : { accepted: false, percent: 0 });

  const chapterComplete = $derived(chapterCompletion.accepted);
  const chapterAtEnd = $derived(Boolean(chapter && draft && copyingChapterReachedEnd(chapter.blocks, draft.texts)));
  const bookComplete = $derived(Boolean(bookSnapshot?.complete && book && book.chapters.every((item, index) =>
    copyingChapterReachedEnd(item.blocks, bookSnapshot!.drafts[index]?.texts ?? []))));
  const bookChapterAccepted = $derived(book && bookSnapshot ? bookSnapshot.drafts.map((item, index) =>
    copyingChapterCompletion(book!.chapters[index].blocks, item.texts).accepted) : []);
  const completedChapters = $derived(bookChapterAccepted.filter((accepted, index) =>
    index === chapterNumber - 1 ? chapterComplete : accepted).length);
  const nextIncompleteChapter = $derived(bookChapterAccepted.findIndex((accepted, index) => index === chapterNumber - 1 ? !chapterComplete : !accepted) + 1);
  async function recordCompletion() {
    if (!mounted || loading || !book || !draft || !chapterComplete || draft.sutraId !== selected || draft.chapter !== chapterNumber) return;
    const current = ticket, selectedBook = book, principal = scope, userId = owner;
    try {
      await workspace.flushLocal();
      if (current !== ticket) return;
      let snapshot = await bookRuns.read(principal, selectedBook);
      if (current !== ticket || !snapshot) return;
      // Commit the last native IME word before opening a modal, without requiring a Space/Enter.
      if (composing && snapshot.complete && selectedBook.chapters.every((item, index) => copyingChapterReachedEnd(item.blocks, snapshot!.drafts[index].texts))) {
        editor?.blur();
        await tick(); await workspace.flushLocal();
        if (current !== ticket || composing) return;
        snapshot = await bookRuns.read(principal, selectedBook);
        if (current !== ticket || !snapshot) return;
      }
      bookSnapshot = snapshot;
      const finished = snapshot.complete && selectedBook.chapters.every((item, index) => copyingChapterReachedEnd(item.blocks, snapshot.drafts[index].texts));
      const recorded = finished && !snapshot.legacyCompleted && recordCompletedBookCopy(createPrincipalStorage(window.localStorage, userId), selectedBook, snapshot.drafts, snapshot.runId);
      completionRun = finished ? snapshot.runId : ''; completionError = false;
      if (recorded && step === 'write') {
        cancelAutoAdvance(); sampleSpeech.stop();
        message = ''; completionDialogOpen = true;
      }
    } catch { if (current === ticket) completionError = true; }
  }
  $effect(() => {
    if (mounted) practiceSync?.setSession(session.value);
  });
  $effect(() => {
    if (!mounted || loading || restarting || !draft || !book) return;
    const check = `${scope}:${selected}:${chapterNumber}:${draft.bookRunId}:${chapterComplete}:${chapterAtEnd}:${composing}`;
    if (check === completionCheck) return;
    completionCheck = check;
    if (chapterComplete && chapterAtEnd) void recordCompletion();
    else if (bookSnapshot?.complete) bookSnapshot = { ...bookSnapshot, complete: false };
  });
  async function restartCopy() {
    cancelAutoAdvance();
    if (restarting || networkBusy || composing || !draft || !book || !bookComplete || completionRun !== bookSnapshot?.runId) return;
    const current = ticket;
    restarting = true;
    try {
      await workspace.flushLocal();
      if (current !== ticket) return;
      const { loadCopyBook } = await import('$lib/browser/scripture-copying-sources');
      const currentBook = (await loadCopyBook(selected, undefined, locale.current))!;
      if (current !== ticket) return;
      const nextSnapshot = await bookRuns.startNewEdition(scope, book, currentBook);
      if (current !== ticket) return;
      bookSnapshot = nextSnapshot;
      completionRun = ''; completionDialogOpen = false; archivePreview = null;
      focusAfterChapter = { scope, book: selected, chapter: 1 };
      if (chapterNumber === 1) await loadLocal(scope, selected, 1);
      else chapterNumber = 1;
      localStatus = localizeUi('Đã mở lượt chép mới trên máy');
      step = 'mode'; pendingMode = '';
      await tick(); editor?.focus({ preventScroll: true });
    } catch {
      if (current === ticket) message = localizeUi('Chưa mở được lượt mới. Bản chép đã hoàn thành vẫn được giữ nguyên.');
    } finally { if (current === ticket) restarting = false; }
  }
  async function previewPrevious(runId: string) {
    const current = ticket;
    try { const previous = await workspace.readPreviousRun(runId); if (current === ticket) archivePreview = previous; }
    catch { message = localizeUi('Không đọc được lượt chép trước trên máy.'); }
  }

  const cloud = createQuery(() => ({
    queryKey: [...serverStateKeys.scriptureCopying.chapter(owner, selected, chapterNumber), cloudCursor],
    enabled: false, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false,
    queryFn: async ({ signal }) => {
      if (!owner) throw new Error(localizeUi("Vui lòng đăng nhập."));
      const response = await fetchWithSessionRefresh(`/api/practice/copying?sutra=${selected}&chapter=${chapterNumber}&cursor=${encodeURIComponent(cloudCursor)}`, { signal, credentials: 'include', cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? localizeUi("Không đọc được bản hệ thống."));
      return body as { copies: Array<{ runId: string; sourceVersion: string; revision: number; savedAt: string; complete: boolean }>; nextCursor: string | null };
    },
  }));

  function syncView() {
    draft = workspace.snapshot();
    if (draft.dirty && (message === localizeUi('Đã lưu thành công trên máy chủ.')
      || message === localizeUi('Bản hiện tại đã lưu lên hệ thống. Không có thay đổi mới.')
      || message === localizeUi('Bản hiện tại đã lưu lên hệ thống.'))) message = '';
  }
  function refreshEditor() {
    if (!draft) return;
    composing = false; reflowPending = false;
    block = Math.max(0, Math.min(draft.block, draft.texts.length - 1));
    text = draft.texts[block] ?? ''; acceptedText = text; issues = []; checked = false;
    editorPages = [0]; editorPage = 0; pageTurnPending = false; archivePreview = null; caretPosition = null;
  }
  async function loadLocal(nextScope: string, id: CopyBookId, number: number, nextLocale: 'vi' | 'en' = locale.current) {
    const referenceTarget = pendingReferenceNavigation?.scope === nextScope && pendingReferenceNavigation.bookId === id
      && pendingReferenceNavigation.chapter === number ? pendingReferenceNavigation : null;
    pendingReferenceNavigation = null;
    cancelAutoAdvance();
    finishLeaveChoice('stay');
    saveFeedback = null; finishChoiceOpen = false; finishError = ''; completionDialogOpen = false;
    if (viewScope && viewScope !== nextScope) {
      draft = null; book = null; archivePreview = null; unsentEdition = null; latestCopy = null; latestNotice = ''; optionsOpen = false;
      finishCloudChoice(false);
    }
    viewScope = nextScope;
    composing = false; reflowPending = false;
    const shouldFocus = focusAfterChapter?.scope === nextScope && focusAfterChapter.book === id && focusAfterChapter.chapter === number;
    focusAfterChapter = null;
    const current = ++ticket;
    cloudCursor = '';
    workspace.cancel(); loading = true; networkBusy = false; restarting = false; localSavePending = false; message = ''; guestDraft = null; clearGuestBannerTimer(); showGuestBanner = false; issues = []; bookSnapshot = null; completionCheck = '';
     editTicket++;
    try {
      const { loadCopyBook, copyBookEditionKeys } = await import('$lib/browser/scripture-copying-sources');
      if (latestScope !== nextScope) {
        latestScope = nextScope; latestCopy = null; latestNotice = '';
        finishCloudChoice(false);
        if (nextScope !== 'guest' && navigator.onLine) {
          try {
            const copy = await queryClient.fetchQuery({
              queryKey: serverStateKeys.scriptureCopying.latest(nextScope.slice('account:'.length)),
              queryFn: ({ signal }) => readLatestCopyingSnapshot(signal), staleTime: Infinity, retry: false,
            });
            if (current !== ticket) return;
            if (copy) {
              const source = await loadCopyBook(copy.sutraId, copy.sourceVersion);
              if (current !== ticket) return;
              const savedChapter = source?.chapters[copy.chapter - 1];
              if (!source || !savedChapter || copy.texts.length !== savedChapter.blocks.length) throw new Error('invalid_copy_source');
              if (copy.sourceVersion.startsWith('en-') === (nextLocale === 'en')) {
                latestCopy = copy;
                if (id !== copy.sutraId || number !== copy.chapter) {
                  selected = copy.sutraId; chapterNumber = copy.chapter;
                  return;
                }
              }
            }
          } catch {
            if (current !== ticket) return;
            latestNotice = localizeUi('Chưa đọc được bản lưu gần nhất trên máy chủ. Bản chép trên máy được giữ nguyên.');
          }
        }
      }
      const currentBook = (await loadCopyBook(id, undefined, nextLocale))!;
      const editions = copyBookEditionKeys(currentBook);
      if (current !== ticket) return;
      await workspace.flushLocal();
      if (current !== ticket) return;
      const edition = await bookRuns.selectEdition(nextScope, editions);
      if (current !== ticket) return;
      const candidate = latestCopy?.sutraId === id && latestCopy.chapter === number && latestCopy.sourceVersion.startsWith('en-') === (nextLocale === 'en') ? latestCopy : null;
      const loaded = (await loadCopyBook(id, edition.version, nextLocale))!;
      if (current !== ticket) return;
      let snapshot = await bookRuns.ensure(nextScope, loaded);
      if (!snapshot.mode && snapshot.drafts.some(value => value.texts.some(Boolean))) {
        // Existing installed drafts keep their last display preference; no text is normalized or cleared.
        snapshot = await bookRuns.selectMode(nextScope, loaded, snapshot.runId, legacyGhostEnabled ? 'ghost' : 'normal');
      }
      if (current !== ticket) return;
      await workspace.open(nextScope, id, number, loaded.version, loaded.chapters[number - 1].blocks.length);
      if (current !== ticket) return;
      if (referenceTarget?.sequence === referenceNavigationSequence && referenceTarget.version === loaded.version && step === 'write') {
        const section = buildCopyReferenceSections(loaded).find(item => item.id === referenceTarget.sectionId);
        const saved = workspace.snapshot();
        const nextBlock = section && copyReferenceDraftBlock(section, loaded.chapters[number - 1].blocks, saved.texts, saved.block);
        if (nextBlock === undefined) throw new Error('invalid_copy_reference_source');
        if (nextBlock !== saved.block) await workspace.selectBlock(nextBlock);
        if (current !== ticket) return;
      }
      book = loaded; bookSnapshot = snapshot; syncView(); refreshEditor();
      pendingMode = '';
      if (step === 'write' && !snapshot.mode) step = 'mode';
      unsentEdition = await bookRuns.readUnsentEdition(nextScope, currentBook);
      if (current !== ticket) return;
      if (candidate) {
        if (snapshot.previousRuns.some(run => run.chapterRunIds.includes(candidate.runId))) {
          latestCopy = null;
          latestNotice = localizeUi('Bản lưu gần nhất thuộc lượt chép trước. Lượt đang chép trên máy được giữ nguyên.');
        } else if (!draft?.pending && (!draft?.dirty || JSON.stringify(draft.texts) === JSON.stringify(candidate.texts))) {
          await openLatestCopy(candidate, current);
          if (current !== ticket) return;
        }
      }
      localError = false; localStatus = draft!.texts.some(Boolean) ? localizeUi("Đã lưu trên máy") : localizeUi("Sẵn sàng tự lưu trên máy");
      if (nextScope !== 'guest') {
        const candidate = await store.read(copyDraftKey('guest', id, number, loaded.version));
        if (current === ticket) {
          guestDraft = candidate;
          if (candidate?.texts.some(Boolean)) {
            showGuestBanner = true;
            clearGuestBannerTimer();
            guestBannerTimer = setTimeout(() => {
              showGuestBanner = false;
              guestBannerTimer = null;
            }, 10000);
          } else {
            showGuestBanner = false;
          }
        }
      }
    } catch {
      if (current !== ticket) return;
      draft = null; book = null; localError = true;
      localStatus = localizeUi("Không thể đọc bộ nhớ ứng dụng. Bản cũ được giữ nguyên. Hãy thử mở lại.");
    } finally { if (current === ticket) loading = false; }
    if (shouldFocus && current === ticket && step === 'write' && draft && !localError) {
      await tick();
      if (current !== ticket || step !== 'write') return;
      editor?.focus({ preventScroll: true });
      editor?.setSelectionRange(pageText.length, pageText.length);
      scheduleEditorReflow();
    }
  }
  $effect(() => {
    const currentScope = scope, currentBook = selected, currentChapter = chapterNumber, currentLocale = locale.current;
    if (mounted) {
      void queryClient.cancelQueries({ queryKey: serverStateKeys.scriptureCopying.all });
      if (previousOwner !== currentScope) queryClient.removeQueries({ queryKey: serverStateKeys.scriptureCopying.all });
      previousOwner = currentScope;
      untrack(() => void loadLocal(currentScope, currentBook, currentChapter, currentLocale));
    }
  });

  async function openLatestCopy(copy: CopyCloudSnapshot, current = ticket) {
    if (current !== ticket || !draft || !book || scope !== latestScope || draft.sutraId !== copy.sutraId || draft.chapter !== copy.chapter) return;
    const { loadCopyBook } = await import('$lib/browser/scripture-copying-sources');
    const source = await loadCopyBook(copy.sutraId, copy.sourceVersion);
    if (current !== ticket) return;
    if (!source || !source.chapters[copy.chapter - 1] || copy.texts.length !== source.chapters[copy.chapter - 1].blocks.length) throw new Error('invalid_copy_source');
    const currentBook = (await loadCopyBook(copy.sutraId, undefined, copy.sourceVersion.startsWith('en-') ? 'en' : 'vi'))!;
    if (current !== ticket) return;
    if (source.version !== draft.sourceVersion) {
      const restoredSnapshot = await bookRuns.read(scope, source);
      if (current !== ticket) return;
      if (restoredSnapshot?.previousRuns.some(run => run.chapterRunIds.includes(copy.runId))) {
        latestCopy = null; latestNotice = localizeUi('Bản lưu gần nhất thuộc lượt chép trước. Lượt đang chép trên máy được giữ nguyên.'); return;
      }
      if (draft.dirty || draft.unsentBackupRunId) {
        await bookRuns.rememberUnsentEdition(scope, currentBook, draft.sourceVersion);
        if (current !== ticket) return;
        unsentEdition = draft.sourceVersion;
      }
      await workspace.flushLocal();
      if (current !== ticket) return;
      const snapshot = await bookRuns.ensure(scope, source);
      if (current !== ticket) return;
      await workspace.open(scope, copy.sutraId, copy.chapter, source.version, source.chapters[copy.chapter - 1].blocks.length);
      if (current !== ticket) return;
      book = source; bookSnapshot = snapshot; syncView();
    }
    if (!draft.pending && draft.runId === copy.runId && draft.revision === copy.revision && draft.savedAt === copy.savedAt
      && JSON.stringify(draft.texts) === JSON.stringify(copy.texts) && !draft.dirty) {
      latestCopy = null; latestNotice = localizeUi('Đã mở bản lưu gần nhất trên máy chủ.'); return;
    }
    const firstIncomplete = book.chapters[copy.chapter - 1].blocks.findIndex((source, index) => !copyingBlockCompleted(source, copy.texts[index]));
    await workspace.replaceFromCloud({ ...$state.snapshot(draft), runId: copy.runId, practiceRunId: copy.runId,
      texts: [...copy.texts], savedTexts: [...copy.texts], revision: copy.revision, savedAt: copy.savedAt, pending: null,
      block: draft.runId === copy.runId ? draft.block : Math.max(0, firstIncomplete) });
    if (current !== ticket) return;
    await bookRuns.activateEdition(scope, currentBook, copy.sourceVersion);
    if (current !== ticket) return;
    syncView(); refreshEditor(); latestCopy = null;
    latestNotice = localizeUi('Đã mở bản lưu gần nhất trên máy chủ.');
  }
  function finishCloudChoice(openCloud: boolean) {
    cloudChoiceOpen = false;
    const resolve = resolveCloudChoice; resolveCloudChoice = undefined; resolve?.(openCloud);
  }
  async function recoverUnsentCopy() {
    if (!draft || (!draft.unsentBackupRunId && (!unsentEdition || unsentEdition === book?.version)) || loading || networkBusy || restarting) return;
    const current = ticket;
    restarting = true;
    try {
      if (!draft.unsentBackupRunId && unsentEdition) {
        const principal = scope, id = selected, version = unsentEdition;
        const { loadCopyBook } = await import('$lib/browser/scripture-copying-sources');
        const currentBook = (await loadCopyBook(id, undefined, locale.current))!, previousBook = await loadCopyBook(id, version);
        if (current !== ticket) return;
        if (!previousBook) throw new Error('invalid_copy_source');
        await workspace.flushLocal();
        if (current !== ticket) return;
        if (draft.dirty) await bookRuns.rememberUnsentEdition(principal, currentBook, draft.sourceVersion);
        if (current !== ticket) return;
        await bookRuns.activateEdition(principal, currentBook, version);
        if (current !== ticket) return;
        latestCopy = null; latestNotice = '';
        await loadLocal(principal, id, chapterNumber);
        if (scope === principal && book?.version === version) message = localizeUi('Đã mở nháp chưa gửi trên thiết bị. Bấm Lưu khi bạn muốn gửi lên máy chủ.');
        return;
      }
      const backup = await workspace.readUnsentBackup();
      if (current !== ticket) return;
      if (backup?.bookRunId && backup.bookRunId !== draft.bookRunId) {
        archivePreview = backup;
        message = localizeUi('Đây là bản của lượt trước. Chỉ mở để xem, không thay bản đang chép hoặc cộng lại công phu.');
        return;
      }
      await workspace.restoreUnsentBackup();
      if (current !== ticket) return;
      syncView(); refreshEditor(); localError = false;
      message = localizeUi('Đã mở nháp chưa gửi trên thiết bị. Bấm Lưu khi bạn muốn gửi lên máy chủ.');
    } catch { if (current === ticket) message = localizeUi('Chưa mở được nháp. Các bản chép trên máy được giữ nguyên.'); }
    finally { if (current === ticket) restarting = false; }
  }

  function review(event?: MouseEvent) {
    if (!chapter || composing) return;
    (event?.currentTarget as HTMLButtonElement | null)?.focus({ preventScroll: true });
    cancelAutoAdvance();
    const result = compareCopy(chapter.blocks[block], text);
    issues = result.issues;
    reviewComplete = result.complete;
    checked = true;
  }
  function disallow(event: Event) {
    if (canPaste) return;
    event.preventDefault(); message = localizeUi("Chức năng chép kinh yêu cầu tự gõ; không hỗ trợ sao chép, dán hoặc kéo thả văn bản.");
  }
  function beforeInput(event: InputEvent) {
    if (restarting) { event.preventDefault(); return; }
    rejectedInput = !canPaste && isBlockedCopyInput(event.inputType);
    if (rejectedInput) disallow(event);
  }
  function input(value: string, inputType = '') {
    if (restarting) return;
    if (!canPaste && (rejectedInput || isBlockedCopyInput(inputType))) {
      text = acceptedText; rejectedInput = false; return;
    }
    const prevText = text;
    const edited = editCopyingPage(text, editorPages, editorPage, value);
    text = edited.text; editorPages = edited.starts;
    if (!ghostEnabled) {
      userFormatSpans = updateFormatSpansOnEdit(userFormatSpans, prevText, text, activeBold, activeItalic);
      caretFormatPinned = false;
    }
    acceptedText = text; checked = false; issues = []; pageTurnPending = true;
    followEditorCaret();
    const current = ticket, edit = ++editTicket;
    localStatus = localizeUi("Đang lưu trên máy…");
    localSavePending = true;
    const writing = workspace.edit(block, text); syncView();
    checkTypingAutoAdvance(text, inputType);
    void writing.then(() => {
      if (current === ticket && edit === editTicket) { localSavePending = false; localError = false; localStatus = localizeUi("Đã lưu trên máy"); }
    }, () => {
      if (current === ticket && edit === editTicket) { localSavePending = false; localError = true; localStatus = localizeUi("Không thể lưu trên máy. Phần vừa nhập có thể mất khi đóng ứng dụng."); }
    });
    // Review is explicit: never open an error panel or shrink the writing page while typing.
  }
  function closeReview() { checked = false; issues = []; }
  async function pointTo(issue: CopyIssue) {
    closeReview();
    editorPage = Math.max(0, editorPages.findIndex((start, index) => issue.start >= start && issue.start < (editorPages[index + 1] ?? Infinity)));
    pageTurnPending = false;
    await tick();
    editor?.focus({ preventScroll: true });
    editor?.setSelectionRange(issue.start - editorPages[editorPage], issue.end - editorPages[editorPage]);
    caretPosition = issue.start;
  }
  async function goBlock(next: number) {
    cancelAutoAdvance();
    if (!chapter || next < 0 || next >= chapter.blocks.length || restarting || networkBusy) return;
    composing = false;
    const current = ticket;
    try {
      const selection = workspace.selectBlock(next);
      syncView();
      refreshEditor();
      if (sourceElement) sourceElement.scrollTop = 0;
      await selection;
      if (current !== ticket) return;
      await tick();
      scheduleEditorReflow();
    } catch {
      if (current !== ticket) return;
      localError = true;
      localStatus = localizeUi("Không thể lưu trên máy. Hãy giữ màn hình này và thử lại.");
    }
  }
  async function copyReference(all = false) {
    if (!canPaste || !chapter) return;
    try {
      await navigator.clipboard.writeText(copySourceText(all ? chapter.blocks.join('\n\n') : chapter.blocks[block]));
      message = localizeUi(all ? 'Đã sao chép toàn bộ kinh mẫu của phẩm/quyển.' : 'Đã sao chép đoạn kinh mẫu.');
    } catch { message = localizeUi('Không thể truy cập clipboard. Bạn có thể chọn kinh mẫu và sao chép trực tiếp.'); }
  }
  async function pasteReference(pasted: string): Promise<boolean> {
    if (!canPaste || !chapter || !draft || normalizeCopyText(pasted) !== normalizeCopyText(chapter.blocks.join('\n\n'))) return false;
    if (restarting || networkBusy || composing) return true;
    const current = ticket;
    if (draft.texts.some(Boolean) && !await confirmCopyAction(localizeUi('Dán toàn bộ kinh mẫu sẽ thay bản chép trên máy của phẩm/quyển này. Tiếp tục?'))) return true;
    if (current !== ticket || !canPaste || !draft || !chapter || restarting || networkBusy || composing) return true;
    restarting = true; localSavePending = true;
    try {
      await workspace.replaceLocal({ ...$state.snapshot(draft), texts: chapter.blocks.map(copySourceText), block: 0 });
      if (current !== ticket) return true;
      syncView(); refreshEditor(); localError = false; localStatus = localizeUi('Đã lưu trên máy');
      message = localizeUi('Đã dán toàn bộ kinh mẫu vào các đoạn tương ứng trên máy. Chưa lưu lên hệ thống.');
      await tick(); scheduleEditorReflow();
    } catch { if (current === ticket) { localError = true; message = localizeUi('Chưa dán được toàn bộ kinh mẫu. Bản chép cũ vẫn được giữ nguyên.'); } }
    finally { if (current === ticket) { restarting = false; localSavePending = false; } }
    return true;
  }
  function login() {
    message = localizeUi("Bản chép đang tự lưu trên thiết bị. Vui lòng đăng nhập để lưu lên hệ thống. Đăng nhập xong, hãy bấm lưu lại.");
    window.dispatchEvent(new CustomEvent('quangtu:login-required'));
  }
  async function save(showSuccessDialog = true): Promise<boolean> {
    if (!draft || loading || networkBusy || restarting || composing || referenceNavigating) return false;
    if (!owner) { login(); return false; }
    if (!navigator.onLine) {
      message = localizeUi("Chưa có mạng. Bản chép vẫn ở trên máy. Hãy kết nối mạng và bấm Lưu lên hệ thống.");
      saveFeedback = { tone: 'error', title: localizeUi('Chưa thể lưu bản chép'), body: message };
      return false;
    }
    if (!draft.dirty) {
      message = draft.savedAt ? localizeUi("Bản hiện tại đã lưu lên hệ thống. Không có thay đổi mới.") : localizeUi("Chưa có nội dung mới để lưu lên hệ thống.");
      if (showSuccessDialog || !draft.savedAt) {
        saveFeedback = { tone: draft.savedAt ? 'success' : 'error', title: localizeUi(draft.savedAt ? 'Đã lưu bản chép' : 'Chưa thể lưu bản chép'), body: message };
      }
      return !!draft.savedAt;
    }
    const current = ticket, userId = owner;
    networkBusy = true; message = localizeUi("Đang lưu lên hệ thống…");
    try {
      const csrfToken = await requireBrowserCsrf();
      if (current !== ticket || owner !== userId) return false;
      const ack = await workspace.save({ userId, csrfToken });
      if (current !== ticket || owner !== userId) return false;
      syncView(); localError = false; localStatus = localizeUi("Đã lưu trên máy");
      message = draft?.dirty
        ? localizeUi("Đã lưu bản đã gửi lên hệ thống. Có thay đổi mới chỉ lưu trên máy; bấm lưu lần nữa để lưu phần mới.")
        : ack ? localizeUi('Đã lưu thành công trên máy chủ.') : localizeUi("Bản hiện tại đã lưu lên hệ thống.");
      if (showSuccessDialog) {
        saveFeedback = { tone: 'success', title: localizeUi('Đã lưu bản chép'), body: message };
      }
      if (ack && draft) {
        queryClient.setQueryData<CopyCloudSnapshot>(serverStateKeys.scriptureCopying.latest(userId), {
          sutraId: selected, chapter: chapterNumber, runId: draft.runId, sourceVersion: draft.sourceVersion,
          texts: [...draft.savedTexts], revision: ack.revision, savedAt: ack.savedAt,
          completedBlocks: chapter?.blocks.filter((source, index) => copyingTextCompletion(source, draft!.savedTexts[index]).accepted).length ?? 0,
          complete: !!chapter && copyingChapterCompletion(chapter.blocks, draft.savedTexts).accepted,
        });
        latestCopy = null;
      }
      await queryClient.invalidateQueries({ queryKey: serverStateKeys.scriptureCopying.chapter(userId, selected, chapterNumber), refetchType: 'none' });
      if (ack && !draft?.dirty && chapterComplete) void practiceSync?.push(session.value).catch(() => {
        if (owner === userId) message = localizeUi('Bản chép đã lưu thành công; ghi nhận công phu vẫn ở trên máy.');
      });
      return !!draft?.savedAt && !draft?.dirty;
    } catch (error) {
      if (current !== ticket) return false;
      syncView();
      message = localizeUi("Chưa xác nhận lưu lên hệ thống. Bản chép vẫn được giữ trên máy. {0} Bấm lưu để thử lại.", error instanceof Error ? error.message : '');
      saveFeedback = { tone: 'error', title: localizeUi('Chưa thể lưu bản chép'), body: message };
      return false;
    } finally { if (current === ticket) { networkBusy = false; restarting = false; } }
  }
  async function adoptGuest() {
    if (!guestDraft || !draft || !owner || networkBusy || restarting || composing) return;
    if (draft.texts.some(Boolean)) { message = localizeUi("Tài khoản đã có bản chép trên máy. Bản khách được giữ riêng để tránh ghi đè."); return; }
    const current = ticket;
    if (!await confirmCopyAction(localizeUi("Tiếp tục bản chép khách trong tài khoản này? Thao tác này chỉ lưu trên máy; chưa gửi lên hệ thống."))) return;
    if (current !== ticket || !guestDraft || !draft || !owner || networkBusy || restarting || composing || draft.texts.some(Boolean)) return;
    restarting = true;
    try {
      await workspace.replaceLocal({ ...$state.snapshot(guestDraft), bookRunId: draft.bookRunId, practiceRunId: guestDraft.practiceRunId ?? guestDraft.runId, runId: createCopyId(), revision: 0, savedTexts: [], savedAt: null, pending: null });
      if (current !== ticket) return;
      syncView(); refreshEditor(); guestDraft = null; showGuestBanner = false; clearGuestBannerTimer(); message = localizeUi("Đã nhận bản khách trên máy. Bấm Lưu lên hệ thống khi bạn muốn lưu vào tài khoản.");
    } catch { if (current === ticket) message = localizeUi("Không thể lưu bản khách vào bộ nhớ tài khoản. Bản khách vẫn được giữ nguyên."); }
    finally { if (current === ticket) restarting = false; }
  }
  async function keepSeparateCopy() {
    if (!draft || networkBusy || restarting || composing) return;
    const current = ticket;
    if (!await confirmCopyAction(localizeUi("Giữ nguyên nội dung trên máy thành một lượt chép riêng? Bản hệ thống cũ được giữ nguyên. Chỉ gửi lượt mới khi bạn bấm Lưu lên hệ thống."))) return;
    if (current !== ticket || !draft || networkBusy || restarting || composing) return;
    restarting = true;
    try {
      await workspace.replaceLocal({ ...$state.snapshot(draft), practiceRunId: draft.practiceRunId ?? draft.runId, runId: createCopyId(), revision: 0, savedTexts: [], savedAt: null, pending: null });
      if (current !== ticket) return;
      syncView(); message = localizeUi("Đã giữ thành lượt riêng trên máy. Chưa gửi lên hệ thống.");
    } catch { if (current === ticket) { localError = true; localStatus = localizeUi("Không thể lưu lượt riêng trên máy. Nội dung đang chép vẫn được giữ trên màn hình."); } }
    finally { if (current === ticket) restarting = false; }
  }
  async function listCloud(cursor = '') {
    if (!owner) { login(); return; }
    message = ''; cloudCursor = cursor;
    await tick();
    await cloud.refetch();
  }
  async function restore(runId: string) {
    if (!owner || !draft || networkBusy || restarting || composing) return;
    const current = ticket;
    if (!await confirmCopyAction(localizeUi("Mở bản hệ thống để tiếp tục? Bản đang chép trên máy sẽ được thay thế sau khi bạn xác nhận bản đã tải."))) return;
    if (current !== ticket || !owner || !draft || networkBusy || restarting || composing) return;
    networkBusy = true; restarting = true;
    try {
      const response = await fetchWithSessionRefresh(`/api/practice/copying?sutra=${selected}&chapter=${chapterNumber}&run=${encodeURIComponent(runId)}`, { credentials: 'include', cache: 'no-store' });
      const body = await response.json();
      if (!response.ok || !body.copy) throw new Error(body.error?.message ?? localizeUi("Không tìm thấy bản lưu."));
      if (current !== ticket) return;
      const copy = body.copy;
      const { loadCopyBook } = await import('$lib/browser/scripture-copying-sources');
      if (current !== ticket) return;
      const restoredBook = await loadCopyBook(selected, copy.sourceVersion);
      if (current !== ticket) return;
      if (!restoredBook) throw new Error(localizeUi("Bản này dùng phiên bản kinh khác; không thay bản trên máy."));
      const restoredChapter = restoredBook.chapters[chapterNumber - 1];
      if (!restoredChapter || !Array.isArray(copy.texts) || copy.texts.length !== restoredChapter.blocks.length || !copy.texts.every((value: unknown) => typeof value === 'string')) throw new Error(localizeUi('Bản lưu không hợp lệ; bản đang chép được giữ nguyên.'));
      const restoredSnapshot = await bookRuns.read(scope, restoredBook);
      if (current !== ticket) return;
      if (restoredSnapshot?.previousRuns.some(run => run.chapterRunIds.includes(copy.runId)) && restoredBook.version === book?.version) {
        archivePreview = { ...draft, runId: copy.runId, texts: copy.texts };
        message = localizeUi('Đây là bản của lượt trước. Chỉ mở để xem, không thay bản đang chép hoặc cộng lại công phu.');
        return;
      }
      if (!await confirmCopyAction(localizeUi("Đã tải được bản hệ thống. Thay bản đang chép trên máy bằng bản này?")) || current !== ticket || !draft) return;
      if (restoredBook.version !== book?.version) {
        await workspace.flushLocal();
        if (current !== ticket) return;
        const snapshot = await bookRuns.ensure(scope, restoredBook);
        if (current !== ticket) return;
        await workspace.open(scope, selected, chapterNumber, restoredBook.version, restoredChapter.blocks.length);
        if (current !== ticket) return;
        book = restoredBook; bookSnapshot = snapshot; syncView();
      }
      await workspace.replaceFromCloud({ ...draft!, runId: copy.runId, practiceRunId: copy.runId, texts: copy.texts, savedTexts: copy.texts, revision: copy.revision, savedAt: copy.savedAt, pending: null, block: 0 });
      if (current !== ticket) return;
      const currentBook = (await loadCopyBook(selected, undefined, restoredBook.version.startsWith('en-') ? 'en' : 'vi'))!;
      if (current !== ticket) return;
      await bookRuns.activateEdition(scope, currentBook, restoredBook.version);
      if (current !== ticket) return;
      syncView(); refreshEditor(); localStatus = localizeUi("Đã lưu trên máy"); localError = false; message = localizeUi("Đã mở bản hệ thống trên thiết bị này.");
    } catch (error) { if (current === ticket) message = error instanceof Error ? error.message : localizeUi("Không thể mở bản lưu."); }
    finally { if (current === ticket) { networkBusy = false; restarting = false; } }
  }
  function formatTime(value: string) { return new Date(value).toLocaleString(localizeUi.locale()); }
  let copyConfirmationPending = false;
  let approvedNavigationUrl: string | null = null;
  async function confirmCopyAction(prompt: string): Promise<boolean> {
    if (copyConfirmationPending) return false;
    copyConfirmationPending = true;
    try { return await confirmInApp(prompt); }
    finally { copyConfirmationPending = false; }
  }
  function localDepartureKey() {
    return draft ? JSON.stringify([scope, draft.runId, draft.texts, draft.pending]) : '';
  }
  function needsLeavePrompt() {
    return !!draft && (localError || localSavePending || (draft.dirty && localDepartureKey() !== approvedLocalDeparture));
  }
  function finishLeaveChoice(choice: 'stay' | 'local' | 'save') {
    leaveChoiceOpen = false;
    const resolve = resolveLeaveChoice; resolveLeaveChoice = undefined; resolve?.(choice);
  }
  async function allowDeparture(): Promise<boolean> {
    if (networkBusy || restarting || leaveChoiceOpen || cloudChoiceOpen || copyConfirmationPending) return false;
    if (!needsLeavePrompt()) return true;
    cancelAutoAdvance();
    const current = ticket;
    leaveChoiceOpen = true;
    const choice = await new Promise<'stay' | 'local' | 'save'>(resolve => { resolveLeaveChoice = resolve; });
    if (current !== ticket || choice === 'stay') return false;
    if (choice === 'save') return save(false);
    try {
      await workspace.flushLocal();
      if (current !== ticket) return false;
      approvedLocalDeparture = localDepartureKey();
      localError = false; localSavePending = false;
      return true;
    } catch {
      if (current === ticket) { localError = true; message = localizeUi('Chưa lưu xong trên máy. Hãy giữ màn hình này và thử lại.'); }
      return false;
    }
  }
  beforeNavigate(navigation => {
    if (approvedNavigationUrl && navigation.to?.url.href === approvedNavigationUrl) {
      approvedNavigationUrl = null;
      return;
    }
    if (!needsLeavePrompt() && !networkBusy) return;
    navigation.cancel();
    // Trình duyệt sở hữu cảnh báo khi đóng/tải lại trang; không thể chờ hộp thoại bất đồng bộ.
    if (navigation.willUnload || !navigation.to) return;
    const current = ticket;
    const target = navigation.to.url.href;
    const delta = navigation.type === 'popstate' ? navigation.delta : undefined;
    void (async () => {
      if (!await allowDeparture() || current !== ticket) return;
      approvedNavigationUrl = target;
      if (delta) window.history.go(delta);
      else {
        try { await goto(target); }
        catch { approvedNavigationUrl = null; }
      }
    })();
  });
  onMount(() => {
    // Each visit starts with Bookerly; font changes apply to the current session.
    try { const savedSize = Number(localStorage.getItem('tt_copy_font_size_v1') ?? 20); if (Number.isFinite(savedSize)) editorFontSize = Math.max(14, Math.min(40, savedSize)); } catch { /* Device preference only. */ }
    try { editorAutoAlign = localStorage.getItem('tt_copy_auto_align_v1') === '1'; } catch { /* Device preference only. */ }
    try { legacyGhostEnabled = localStorage.getItem('tt_copy_ghost_v1') === '1'; } catch { /* Device preference only. */ }
    try { practiceSync = createPracticeSyncClient(fetchWithSessionRefresh); }
    catch { /* Bộ nhớ công phu bị chặn không làm mất workspace IndexedDB độc lập. */ }
    store = createCopyStore();
    bookRuns = createCopyBookRuns(createCopyBookRunStore());
    workspace = createCopyWorkspace(store, sendCopyingSnapshot);
    try { showIntro = localStorage.getItem('tt_copy_notice_v1') !== '1'; } catch { /* The notice stays visible. */ }
    const choice = routineCopyChoice(new URL(window.location.href), owner || null);
    const bookChoice = COPYING_BOOKS.find(item => item.id === choice);
    if (bookChoice) selected = bookChoice.id;
    mounted = true;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (needsLeavePrompt() || networkBusy) { event.preventDefault(); event.returnValue = ''; }
    };
    const flushOnHide = () => {
      if (document.visibilityState === 'hidden') void workspace.flushLocal().catch(() => undefined);
    };
    const flushOnPageHide = () => {
      void workspace.flushLocal().catch(() => undefined);
    };
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('visibilitychange', flushOnHide);
    window.addEventListener('pagehide', flushOnPageHide);
    return () => {
      practiceSync?.setSession({ authenticated: false, user: null, csrfToken: null });
      ticket++; workspace.cancel(); 
      if (caretFollowFrame !== undefined) cancelAnimationFrame(caretFollowFrame);
      reflowSequence++;
      if (reflowFrame !== undefined) cancelAnimationFrame(reflowFrame);
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('visibilitychange', flushOnHide);
      window.removeEventListener('pagehide', flushOnPageHide);
      void queryClient.cancelQueries({ queryKey: serverStateKeys.scriptureCopying.all });
      queryClient.removeQueries({ queryKey: serverStateKeys.scriptureCopying.all });
    };
  });
  function dismissIntro() { showIntro = false; try { localStorage.setItem('tt_copy_notice_v1', '1'); } catch { /* Optional preference only. */ } }

  let step = $state<'choose' | 'guide' | 'mode' | 'ended' | 'write'>('choose');
  const selectedBookInfo = $derived(COPYING_BOOKS.find(item => item.id === selected));

  let progressRows = $state<Array<{ number: number; title: string } & ReturnType<typeof copyingChapterProgress>>>([]);
  let progressBusy = $state(false);
  let progressError = $state(false);
  const progressTotal = $derived(progressRows.reduce((sum, row) => sum + row.total, 0));
  const progressPercent = $derived(progressTotal ? Math.round(progressRows.reduce((sum, row) => sum + row.percent * row.total, 0) / progressTotal) : 0);
  $effect(() => {
    const selectedBook = book, principalScope = scope;
    progressRows = []; progressError = false; progressBusy = false;
    if (step !== 'choose' || !mounted || loading || !selectedBook || selectedBook.id !== selected) return;
    let cancelled = false;
    progressBusy = true;
    void (async () => {
      try {
        await workspace.flushLocal();
        const rows = await Promise.all(selectedBook.chapters.map(async item => {
          const stored = await store.read(copyDraftKey(principalScope, selectedBook.id, item.number, selectedBook.version));
          return { number: item.number, title: item.title, ...copyingChapterProgress(item.blocks, stored) };
        }));
        if (!cancelled) progressRows = rows;
      } catch { if (!cancelled) progressError = true; }
      finally { if (!cancelled) progressBusy = false; }
    })();
    return () => { cancelled = true; };
  });
  let sourceVisible = $state(true);
  let sourceToolsOpen = $state(false);
  let sourceTocOpen = $state(false);
  let sourceTocElement = $state<HTMLDialogElement>();
  function closeSourceToc() {
    // Close the native top layer while connected; Svelte removes the node before action teardown.
    if (sourceTocElement?.isConnected && sourceTocElement.open && typeof sourceTocElement.close === 'function') {
      sourceTocElement.close();
    }
    sourceTocOpen = false;
  }
  $effect(() => {
    scope; selected; chapterNumber; book?.version; step;
    sourceTocOpen = false;
  });
  let editorToolsOpen = $state(false);
  const editorToolsLabel = $derived(localizeUi(editorToolsOpen ? 'Thu gọn' : 'Tùy chọn'));
  let sourceElement = $state<HTMLDivElement>();
  let sourceLayoutVersion = $state(0);
  let lastFollowPanel: HTMLElement | undefined;
  let lastFollowTop = -1;
  $effect(() => {
    const panel = sourceElement;
    if (!panel || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => { lastFollowTop = -1; sourceLayoutVersion++; });
    observer.observe(panel);
    return () => observer.disconnect();
  });
  const sourceSentences = $derived.by(() => {
    if (loading || !chapter || !draft || draft.sutraId !== selected || draft.chapter !== chapterNumber) return [];
    const source = chapter.blocks[block];
    const layout = book?.version.startsWith('en-')
      ? undefined
      : (book?.layouts?.[chapterNumber - 1]?.[block] ?? sourceLayouts[selected as keyof typeof sourceLayouts]?.[chapterNumber - 1]?.[block]);
    if (typeof source !== 'string') return [];
    return copyingSentences(chapter.blocks, block, layout ? copySourceLayoutLines(source, layout) : undefined);
  });
  const sourceWordLines = $derived(copyingSourceWordLines(sourceSentences));
  const followText = $derived(caretPosition === null ? text : text.slice(0, caretPosition));
  const currentPosition = $derived(copyingCursorPosition(sourceSentences, followText));
  const currentSentence = $derived(currentPosition.sentence);
  const currentWord = $derived(currentPosition.word);
  const referenceActiveSource = $derived({
    chapter: chapterNumber, block, sourceText: chapter ? copySourceText(chapter.blocks[block] ?? '') : '', sentences: sourceSentences,
  });
  // Kinh mẫu và Chữ mờ cùng theo nháp thực; không giữ một phẩm tham khảo riêng.
  const referenceSections = $derived(book ? buildCopyReferenceSections(book) : []);
  const activeReferenceSection = $derived(
    findCopyReferenceSection(referenceSections, chapterNumber, block, undefined, copyReferenceSourceOffset(
      referenceActiveSource, speechState === 'playing' && readingSentence !== null
        ? { sentence: readingSentence, word: readingWord } : currentPosition
    ))
  );
  const referenceSection = $derived(activeReferenceSection);
  const referenceIndex = $derived(Math.max(0, referenceSections.findIndex(item => item.id === referenceSection?.id)));
  const referenceNavigationReady = $derived(Boolean(book) && step === 'write' && !loading && !networkBusy && !restarting && !composing && !referenceNavigating && referenceSections.length > 0);
  const referenceCounter = $derived(localizeUi(
    COPYING_BOOKS.find(item => item.id === selected)?.unit === 'quyển' ? 'Quyển {0}/{1}' : 'Phẩm {0}/{1}',
    referenceIndex + 1, referenceSections.length,
  ));
  const referenceProjection = $derived(book && referenceSection
    ? projectCopyReferenceSection(book, referenceSection, book.version.startsWith('en-') ? undefined : sourceLayouts[selected as keyof typeof sourceLayouts])
    : { lines: [] });
  const sourceSentenceGroups = $derived(annotateCopyReferenceProjection(referenceProjection, referenceActiveSource).lines);
  async function chooseReference(index: number) {
    const item = referenceSections[index];
    if (!book || !chapter || !item || !draft || book.id !== selected || draft.sutraId !== selected
      || draft.chapter !== chapterNumber || !referenceNavigationReady) return;
    const current = ticket, sequence = ++referenceNavigationSequence;
    const target: ReferenceNavigation = { scope, bookId: book.id, version: book.version, chapter: item.chapter, sectionId: item.id, sequence };
    referenceNavigating = true;
    closeSourceToc();
    sampleSpeech.stop();
    cancelAutoAdvance();
    try {
      // Lưu nháp cũ trước khi đổi owner; không mang text của phẩm cũ sang phẩm mới.
      await workspace.flushLocal();
      if (current !== ticket || sequence !== referenceNavigationSequence || scope !== target.scope || selected !== target.bookId
        || book?.id !== target.bookId || book.version !== target.version || step !== 'write') return;
      localError = false;
      if (chapterNumber !== item.chapter) {
        pendingReferenceNavigation = target;
        latestCopy = null; latestNotice = '';
        onSelectChapter(item.chapter);
        return;
      }
      const nextBlock = copyReferenceDraftBlock(item, chapter.blocks, draft.texts, block);
      if (nextBlock === undefined) return;
      if (nextBlock !== block) await goBlock(nextBlock);
      if (current !== ticket || sequence !== referenceNavigationSequence || step !== 'write') return;
      lastFollowTop = -1; sourceLayoutVersion++;
      await tick();
      scheduleEditorReflow();
    } catch {
      if (current === ticket) {
        localError = true;
        localStatus = localizeUi('Không thể lưu trên máy. Hãy giữ màn hình này và thử lại.');
      }
    } finally {
      if (sequence === referenceNavigationSequence) referenceNavigating = false;
    }
  }
  function referenceIsComplete(item: CopyReferenceSection): boolean {
    if (!book || book.id !== selected) return false;
    const targetChapter = book.chapters[item.chapter - 1];
    if (!targetChapter) return false;
    const chapterDraft = draft && draft.sutraId === selected && draft.chapter === item.chapter
      ? draft
      : bookSnapshot?.drafts[item.chapter - 1];
    if (!chapterDraft) return false;
    return item.ranges.every(range => copyingTextCompletion(targetChapter.blocks[range.block], chapterDraft.texts[range.block] ?? '').accepted);
  }
  let userFormatSpans = $state<UserFormatSpan[]>([]);
  let activeBold = $state(false);
  let activeItalic = $state(false);
  let caretFormatPinned = false;
  let editorAutoAlign = $state(false);
  $effect(() => {
    scope; selected; chapterNumber; block;
    userFormatSpans = []; activeBold = false; activeItalic = false; caretFormatPinned = false;
  });
  function toggleEditorAutoAlign() {
    editorAutoAlign = !editorAutoAlign;
    try { localStorage.setItem('tt_copy_auto_align_v1', editorAutoAlign ? '1' : '0'); } catch { /* Device preference only. */ }
  }
  function toggleInlineFormat(field: 'bold' | 'italic') {
    if (ghostEnabled || composing) return;
    const pageStart = editorPages[editorPage] ?? 0;
    const sel = editor?.getSelection();
    const relStart = sel ? sel[0] : Math.max(0, (caretPosition ?? text.length) - pageStart);
    const relEnd = sel ? sel[1] : relStart;
    const start = pageStart + Math.min(relStart, relEnd);
    const end = pageStart + Math.max(relStart, relEnd);
    if (end > start) {
      const target = field === 'bold' ? !activeBold : !activeItalic;
      userFormatSpans = toggleFormatSpansRange(userFormatSpans, start, end, field, target);
      if (field === 'bold') activeBold = target;
      else activeItalic = target;
      caretFormatPinned = false;
      void tick().then(() => {
        editor?.focus({ preventScroll: true });
        editor?.setSelectionRange(relStart, relEnd);
      });
    } else {
      if (field === 'bold') activeBold = !activeBold;
      else activeItalic = !activeItalic;
      caretFormatPinned = true;
    }
  }
  function editorTextRuns(value: string): TypedRun[] {
    if (ghostEnabled) return formatTypedCopy(sourceSentences, value);
    const base: TypedRun[] = editorAutoAlign
      ? formatTypedCopy(sourceSentences, value)
      : value.split('\n').map((lineText, index, lines) => ({
          text: index < lines.length - 1 ? `${lineText}\n` : lineText,
          line: index,
          align: 'left',
          bold: false,
        }));
    return overlayUserFormatRuns(base, userFormatSpans);
  }
  const typedRuns = $derived.by(() => {
    let offset = 0;
    const start = editorPages[editorPage], end = editorPages[editorPage + 1] ?? text.length;
    return editorTextRuns(text).flatMap(run => {
      const left = Math.max(start, offset), right = Math.min(end, offset + run.text.length);
      const clipped = right > left ? [{ ...run, text: run.text.slice(left - offset, right - offset) }] : [];
      offset += run.text.length; return clipped;
    });
  });
  const fullGhostRuns = $derived(formatGhostRuns(sourceSentences));
  const canonicalGhostText = $derived(fullGhostRuns.map(run => run.text).join(''));
  const canonicalTraceEligible = $derived(canonicalizeGhostPrefix(canonicalGhostText, text).matched);
  const canonicalGhostRuns = $derived.by(() => {
    if (!ghostEnabled) return [];
    if (continuousScroll) return fullGhostRuns;
    const start = editorPages[editorPage], end = editorPages[editorPage + 1] ?? Infinity;
    return clipGhostRuns(fullGhostRuns, start, end);
  });
  const ghostRuns = $derived.by(() => {
    if (!ghostEnabled) return [];
    const alignedRuns = alignGhostRuns(fullGhostRuns, text) ?? fullGhostRuns;
    if (continuousScroll) return alignedRuns;
    const start = editorPages[editorPage], end = editorPages[editorPage + 1] ?? Infinity;
    return clipGhostRuns(alignedRuns, start, end);
  });
  $effect(() => {
    void sourceLayoutVersion;
    const word = currentWord;
    const index = currentSentence, panel = sourceElement, fontSize = sourceFontSize, sentences = sourceSentences;
    if (step !== 'write' || !sourceVisible || !panel || !sentences.length) return;
    let cancelled = false, frame: number | undefined;
    void tick().then(() => {
      if (cancelled) return;
      frame = requestAnimationFrame(() => {
      if (sourceElement !== panel || sourceSentences !== sentences || currentSentence !== index || currentWord !== word || step !== 'write') return;
      const sentence = panel.querySelector<HTMLElement>('[data-copy-sentence="' + index + '"]');
      if (!sentence) return;
      const anchor = sentence.querySelector<HTMLElement>('[data-copy-word="' + word + '"]') ?? sentence;
      const bounds = panel.getBoundingClientRect(), rect = anchor.getBoundingClientRect();
      const margin = Math.min(fontSize, panel.clientHeight * 0.15);
      if (rect.top >= bounds.top + margin && rect.bottom <= bounds.bottom - margin) return;
      const offset = panel.clientHeight < fontSize * 4
        ? Math.max(0, (panel.clientHeight - rect.height) / 2)
        : panel.clientHeight * 0.25;
      const top = Math.max(0, Math.min(panel.scrollHeight - panel.clientHeight,
        panel.scrollTop + rect.top - bounds.top - offset));
      if (Math.abs(panel.scrollTop - top) < 1) return;
      lastFollowPanel = panel; lastFollowTop = top;
      const instant = keyboardOpen || window.matchMedia('(max-width:700px)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(top - panel.scrollTop) > panel.clientHeight * 2;
      if (instant) panel.scrollTop = top;
      else panel.scrollTo({ top, behavior: uiScrollBehavior() });
      });
    });
    return () => { cancelled = true; if (frame !== undefined) cancelAnimationFrame(frame); };
  });
  $effect(() => {
    if (speechState !== 'playing' || readingSentence === null || !sourceVisible || !sourceElement) return;
    const targetIdx = readingSentence;
    const panel = sourceElement;
    const sentence = panel.querySelector<HTMLElement>('[data-copy-sentence="' + targetIdx + '"]');
    if (!sentence) return;
    const anchor = readingWord !== undefined ? (sentence.querySelector<HTMLElement>('[data-copy-word="' + readingWord + '"]') ?? sentence) : sentence;
    const bounds = panel.getBoundingClientRect(), rect = anchor.getBoundingClientRect();
    if (rect.top >= bounds.top + bounds.height * 0.15 && rect.bottom <= bounds.bottom - bounds.height * 0.25) return;
    const top = Math.max(0, Math.min(panel.scrollHeight - panel.clientHeight, panel.scrollTop + rect.top - bounds.top - panel.clientHeight * 0.3));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    panel.scrollTo({ top, behavior: reduced ? 'auto' : uiScrollBehavior() });
  });
  let optionsOpen = $state(false);
  let keyboardOpen = $state(false);
  let writingViewportHeight = $state(0);
  const normalKeyboard = $derived(!ghostEnabled && keyboardOpen);
  let fullscreen = $state(false);
  let fullscreenAvailable = $state(false);
  function canRequestFullscreen(): boolean {
    // iOS WebKit fullscreen puts its controls and the cutout over the writing header.
    return nativePlatform() !== 'ios' && Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen);
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { message = localizeUi('Trình duyệt chưa cho phép mở toàn màn hình.'); }
  }
  let authOpen = $state(false);
  async function toggleOptions() {
    optionsOpen = !optionsOpen;
    await tick();
    const target = optionsOpen ? document.querySelector<HTMLElement>('#copy-options button') : Array.from(document.querySelectorAll<HTMLElement>('[data-copy-options-trigger]')).find(button => button.getClientRects().length);
    target?.focus({ preventScroll: true });
  }
  let selectionTitle = $state<HTMLHeadingElement>();
  let preparationTitle = $state<HTMLHeadingElement>();
  let writingTitle = $state<HTMLHeadingElement>();
  async function prepareCopying(id?: CopyBookId) {
    if (!mounted || networkBusy || restarting) return;
    if (id) { latestCopy = null; latestNotice = ''; selected = id; chapterNumber = 1; }
    step = 'guide'; optionsOpen = false;
    await tick(); preparationTitle?.focus();
  }
  $effect(() => {
    if (!mounted || step === 'write') return;
    document.dispatchEvent(new CustomEvent('qts:practice-header', {
      detail: { active: true, title: localizeUi('Chép kinh'), onBack: step === 'guide' || step === 'mode' || step === 'ended' ? chooseAgain : () => void goto('/tu-tap') },
    }));
    return () => document.dispatchEvent(new CustomEvent('qts:practice-header', { detail: { active: false } }));
  });
  async function beginWriting() {
    if (loading || !chapter || !draft || networkBusy) return;
    if (latestCopy) {
      const current = ticket, copy = latestCopy;
      cloudChoiceOpen = true;
      const openCloud = await new Promise<boolean>(resolve => { resolveCloudChoice = resolve; });
      if (current !== ticket) return;
      latestCopy = null;
      if (openCloud) {
        restarting = true;
        try { await openLatestCopy(copy, current); }
        catch { if (current === ticket) { latestCopy = copy; latestNotice = localizeUi('Chưa mở được bản lưu. Nháp trên máy được giữ nguyên.'); } return; }
        finally { if (current === ticket) restarting = false; }
        if (current !== ticket) return;
      } else latestNotice = localizeUi('Tiếp tục nháp trên thiết bị. Chưa gửi phần mới lên máy chủ.');
    }
    if (!bookSnapshot?.mode) {
      pendingMode = ''; step = 'mode';
      await tick(); modeTitle?.focus({ preventScroll: true });
      return;
    }
    // Request within the button gesture, before tick consumes user activation.
    if (canRequestFullscreen() && !document.fullscreenElement) {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
    continuousScroll = true;
    step = 'write'; optionsOpen = false; sourceToolsOpen = false; editorToolsOpen = false;
    approvedLocalDeparture = '';
    if (latestNotice) message = latestNotice;
    await tick();
    (writingTitle?.getClientRects().length ? writingTitle : document.querySelector<HTMLElement>('.copy-page'))?.focus({ preventScroll: true });
    scheduleEditorReflow();
  }
  function onSelectChapter(nextChapter: number) {
    if (chapterNumber === nextChapter) return;
    latestCopy = null; latestNotice = '';
    block = 0;
    chapterNumber = nextChapter;
  }
  async function chooseAgain() {
    if (networkBusy || restarting) return;
    if (!await allowDeparture()) return;
    cancelAutoAdvance();
    step = 'choose'; optionsOpen = false;
    await tick(); selectionTitle?.focus({ preventScroll: true });
  }
  function writingKeys(event: KeyboardEvent) {
    if (step !== 'write' || event.isComposing || authOpen || checked || cloudChoiceOpen || leaveChoiceOpen || finishChoiceOpen || completionDialogOpen || saveFeedback) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (optionsOpen) void toggleOptions(); else void chooseAgain();
      return;
    }
    if (event.key !== 'Tab') return;
    const root = (optionsOpen ? document.getElementById('copy-options') : event.currentTarget) as HTMLElement;
    const controls = [...root.querySelectorAll<HTMLElement>('button:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"]')].filter(node => node.getClientRects().length > 0);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === writingTitle)) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  $effect(() => {
    if (step !== 'write') return;
    const releaseScroll = lockBodyScroll();
    fullscreenAvailable = canRequestFullscreen();
    const fullscreenChanged = () => { fullscreen = Boolean(document.fullscreenElement); };
    fullscreenChanged();
    document.addEventListener('fullscreenchange', fullscreenChanged);
    document.body.classList.add('copying-workspace-open');
    const shellElements = [...document.querySelectorAll<HTMLElement>('.qts-header,.qts-nav,.tt-topbar,.qts-bottom-nav,[data-guest-notice-banner],.qts-footer')];
    const previousInert = shellElements.map(node => node.inert);
    shellElements.forEach(node => { node.inert = true; });
    const authChanged = (event: Event) => {
      authOpen = Boolean((event as CustomEvent<{ open: boolean }>).detail?.open);
      document.body.classList.toggle('copying-auth-open', authOpen);
      shellElements.forEach((node, index) => {
        if (node.matches('.qts-header,.qts-nav,.tt-topbar')) node.inert = authOpen ? previousInert[index] : true;
      });
    };
    window.addEventListener('quangtu:login-modal-state', authChanged);
    const viewport = window.visualViewport;
    const ios = nativePlatform() === 'ios';
    const coarsePointer = window.matchMedia('(pointer:coarse)');
    let fullHeight = Math.max(window.innerHeight, viewport?.height ?? 0);
    let lastViewport = '';
    const update = () => {
      const height = viewport?.height ?? window.innerHeight;
      const editing = Boolean(document.activeElement?.closest('#copy-text'));
      if (!editing) fullHeight = Math.max(fullHeight, window.innerHeight, height);
      const touchKeyboard = coarsePointer.matches || (document.documentElement.dataset.nativeApp === 'true' && navigator.maxTouchPoints > 0);
      const nextKeyboardOpen = touchKeyboard && editing && fullHeight - height > 120;
      // WKWebView đã phản ánh độ dịch bàn phím trong body; bù một lần để giữ vùng chép ở đầu màn hình.
      const top = ios ? -document.body.getBoundingClientRect().top : (viewport?.offsetTop ?? 0);
      const signature = `${height}:${top}:${window.innerWidth}:${nextKeyboardOpen}`;
      if (signature === lastViewport) return;
      lastViewport = signature;
      writingViewportHeight = height;
      keyboardOpen = nextKeyboardOpen;
      document.documentElement.style.setProperty('--copy-viewport-height', (viewport?.height ?? window.innerHeight) + 'px');
      document.documentElement.style.setProperty('--copy-viewport-top', top + 'px');
      lastFollowTop = -1;
      sourceLayoutVersion++;
      void tick().then(() => { followEditorCaret(); scheduleEditorReflow(); });
    };
    untrack(update);
    viewport?.addEventListener('resize', update);
    viewport?.addEventListener('scroll', update);
    if (ios) window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    coarsePointer.addEventListener('change', update);
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', update);
    return () => {
      releaseScroll();
      document.removeEventListener('fullscreenchange', fullscreenChanged);
      if (document.fullscreenElement === document.documentElement) void document.exitFullscreen().catch(() => {});
      document.body.classList.remove('copying-workspace-open', 'copying-auth-open');
      window.removeEventListener('quangtu:login-modal-state', authChanged);
      shellElements.forEach((node, index) => { node.inert = previousInert[index]; });
      document.documentElement.style.removeProperty('--copy-viewport-height');
      document.documentElement.style.removeProperty('--copy-viewport-top');
      viewport?.removeEventListener('resize', update);
      viewport?.removeEventListener('scroll', update);
      if (ios) window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      coarsePointer.removeEventListener('change', update);
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', update);
    };
  });

</script>

<svelte:head><title>{localizeUi("Chép kinh — Tu Tập Phật Pháp")}</title><meta name="description" content={localizeUi("Tự tay chép kinh, rà soát sai thiếu và tự lưu trên thiết bị. Chỉ lưu lên tài khoản khi bạn bấm lưu.")} /></svelte:head>

<div class="copy-page" data-paper={theme.paper} class:copy-writing={step === 'write'} class:copy-ios={step === 'write' && nativePlatform() === 'ios'} class:keyboard-open={keyboardOpen} class:normal-keyboard={normalKeyboard} class:normal-keyboard-short={normalKeyboard && writingViewportHeight < 420} class:normal-keyboard-tiny={normalKeyboard && writingViewportHeight < 300} style:--copy-line-height={lineSpacing} data-testid="copying-page" data-practice-route-back={step !== 'write' ? true : undefined} role={step === 'write' ? 'dialog' : undefined} aria-modal={step === 'write' ? true : undefined} aria-label={step === 'write' ? localizeUi('Không gian chép kinh') : undefined} tabindex="-1" onkeydown={writingKeys}>
  {#if step === 'choose'}
    <header class="choose-header"><span class="eyebrow">{localizeUi("TỪNG CHỮ CHUYÊN TÂM")}</span><h1 bind:this={selectionTitle} tabindex="-1">{localizeUi("Chép kinh")}</h1><p>{localizeUi("Chọn một bộ kinh, dành một khoảng lặng để tự tay chép lời kinh.")}</p></header>
    <ol class="stepper" aria-label={localizeUi('Các bước chép kinh')}><li aria-current="step"><span>1</span>{localizeUi('Chọn kinh')}</li><li><span>2</span>{localizeUi('Hướng dẫn')}</li><li><span>3</span>{localizeUi('Chép kinh')}</li></ol>
    <section class="selection-section" aria-labelledby="choose-sutra-title">
      <h2 id="choose-sutra-title">{localizeUi('Bạn muốn chép bộ kinh nào?')}</h2>
      <nav class="books" aria-label={localizeUi("Chọn bộ kinh")}>
        {#each COPYING_BOOKS as item, index}
          <button type="button" class:active={selected === item.id} aria-pressed={selected === item.id} disabled={!mounted || loading || networkBusy} onclick={() => void prepareCopying(item.id)}>
            <span class="book-number">0{index + 1}</span><strong>{localizeUi(item.title)}</strong><small>{item.count} {localizeUi(item.unit)}</small>
            {#if selected === item.id}<Check size={18} class="selected-mark" aria-hidden="true" />{/if}
          </button>
        {/each}
      </nav>
      <div class="chapter-choice-card">
        <div class="chapter-choice"><label for="copy-chapter">{localizeUi("Phẩm / quyển")}</label><select id="copy-chapter" disabled={loading || networkBusy} value={chapterNumber} onchange={e => onSelectChapter(Number(e.currentTarget.value))}>{#if book}{#each book.chapters as item (item.number)}<option value={item.number}>{item.title}</option>{/each}{/if}</select></div>
        <section class="selection-progress" aria-labelledby="copy-progress-title" aria-busy={loading || progressBusy}>
          <h2 id="copy-progress-title" class="sr-only">{localizeUi('Tiến độ chép kinh')}</h2>
          <button class="progress-row" type="button" title={book?.title} disabled={loading || progressBusy || progressError || localError || !draft || networkBusy} onclick={() => void prepareCopying()}>
            <span>{book?.title || localizeUi('Tiến độ chép kinh')}</span><strong>{loading || progressBusy ? '…' : progressError || localError ? '—' : progressPercent + '%'}</strong>
          </button>
          <div class="progress-rail" aria-hidden="true"><span style:width={(loading || progressBusy || progressError || localError ? 0 : progressPercent) + '%'}></span></div>
          {#if progressError || localError}<span class="sr-only" role="status">{localizeUi('Chưa đọc được tiến độ trên thiết bị. Bản chép được giữ nguyên.')}</span>{/if}
        </section>
        {#if latestNotice}<p class="resume-note" role="status">{latestNotice}</p>{/if}
        {#if loading}<p role="status" class="muted">{localizeUi("Đang mở bản chép trên máy…")}</p>{:else if localError}<p role="alert" class="error">{localStatus}</p>{:else if draft?.texts.some(Boolean)}<p class="resume-note">{localizeUi('Có bản chép trên máy · Tiếp tục từ đoạn {0}', block + 1)}</p>{/if}
      </div>
      <button class="primary start-copying" data-testid="start-copying" type="button" disabled={loading || !chapter || !draft || networkBusy} onclick={() => void prepareCopying()}><BookOpen size={20} aria-hidden="true" />{localizeUi('Xem hướng dẫn và tiếp tục')}<ChevronRight size={19} aria-hidden="true" /></button>
      <p class="selection-hint">{localizeUi('Tự lưu trên thiết bị. Đăng nhập khi bạn muốn lưu vào tài khoản.')}</p>
    </section>
    {#if showIntro}<aside class="notice" aria-labelledby="copy-notice-title"><div class="notice-body"><h2 id="copy-notice-title">{localizeUi("Bản chép được lưu ở đâu?")}</h2><p>{localizeUi(COPY_NOTICE)}</p></div><button type="button" onclick={dismissIntro}>{localizeUi("Đã hiểu")}</button></aside>{/if}
  {:else if step === 'mode'}
    <header class="choose-header"><h1 bind:this={modeTitle} tabindex="-1">{localizeUi('Chọn cách chép kinh')}</h1><p class="copy-book-title">{selectedBookInfo ? localizeUi(selectedBookInfo.title) : ''}</p></header>
    <section class="selection-section mode-selection" aria-labelledby="copy-mode-legend">
      <p>{localizeUi('Mỗi lượt chép sử dụng một chế độ. Muốn đổi chế độ, hãy kết thúc lượt hiện tại và bắt đầu lại từ đầu.')}</p>
      <fieldset disabled={loading || restarting || networkBusy}><legend id="copy-mode-legend">{localizeUi('Chế độ chép')}</legend><div class="copy-mode-options">
        <label class="copy-mode-choice"><input type="radio" name="copy-mode" aria-label={localizeUi('Chép chữ thường')} value="normal" bind:group={pendingMode} /><span><strong>{localizeUi('Chép chữ thường')}</strong><span>{localizeUi('Tự do gõ chữ và xuống dòng. Kinh mẫu theo từ bạn gõ, kể cả không dấu.')}</span></span></label>
        <label class="copy-mode-choice"><input type="radio" name="copy-mode" aria-label={localizeUi('Chép chữ mờ')} value="ghost" bind:group={pendingMode} /><span><strong>{localizeUi('Chép chữ mờ')}</strong><span>{localizeUi('Gõ theo chữ gợi ý. Bố cục, dấu cách và xuống dòng theo kinh mẫu.')}</span></span></label>
      </div></fieldset>
      {#if message}<p class="error" role="alert">{message}</p>{/if}
      <button class="primary start-copying" type="button" disabled={!pendingMode || loading || restarting || networkBusy} onclick={() => void selectCopyMode()}>{localizeUi(restarting ? 'Đang mở bản chép…' : 'Bắt đầu chép')}</button>
    </section>
  {:else if step === 'ended'}
    <header class="choose-header"><h1 bind:this={modeTitle} tabindex="-1">{localizeUi('Đã kết thúc lượt chép')}</h1><p>{localizeUi('Bản cũ được giữ để xem lại. Lượt mới bắt đầu từ đầu và được chọn lại chế độ.')}</p></header>
    <section class="selection-section ended-copying">{#if localError}<p role="alert" class="error">{localStatus}</p>{/if}<button class="primary" type="button" disabled={loading || restarting || networkBusy} onclick={() => void startAfterFinish()}>{localizeUi('Bắt đầu lượt mới')}</button></section>
  {:else if step === 'guide'}
    <header class="choose-header"><span class="eyebrow">{localizeUi('BƯỚC 2 · CHUẨN BỊ')}</span><h1 bind:this={preparationTitle} tabindex="-1">{localizeUi('Hướng dẫn trước khi chép kinh')}</h1><p class="copy-book-title">{selectedBookInfo ? localizeUi(selectedBookInfo.title) : ''}</p></header>
    <ol class="stepper" aria-label={localizeUi('Các bước chép kinh')}><li><span>1</span>{localizeUi('Chọn kinh')}</li><li aria-current="step"><span>2</span>{localizeUi('Hướng dẫn')}</li><li><span>3</span>{localizeUi('Chép kinh')}</li></ol>
    <CopyingPreparation />
    <section class="selection-section" aria-labelledby="copy-preparation-book">
      <h2 id="copy-preparation-book">{selectedBookInfo ? localizeUi(selectedBookInfo.title) : ''}</h2>
      <div class="chapter-choice"><label for="copy-chapter">{localizeUi('Phẩm / quyển')}</label><select id="copy-chapter" disabled={networkBusy} value={chapterNumber} onchange={e => onSelectChapter(Number(e.currentTarget.value))}>{#if book}{#each book.chapters as item}<option value={item.number}>{item.title}</option>{/each}{/if}</select></div>
      {#if loading}<p role="status" class="muted">{localizeUi('Đang mở bản chép trên máy…')}</p>{:else if localError}<p role="alert" class="error">{localStatus}</p>{:else if draft?.texts.some(Boolean)}<p class="resume-note">{localizeUi('Có bản chép trên máy · Tiếp tục từ đoạn {0}', block + 1)}</p>{/if}
      <button class="primary start-copying" data-testid="confirm-copying-guide" type="button" disabled={loading || !chapter || !draft || networkBusy} onclick={beginWriting}><PenLine size={20} aria-hidden="true" />{localizeUi('Tôi đã đọc, tiếp tục chép')}<ChevronRight size={19} aria-hidden="true" /></button>
      {#if latestNotice}<p class="resume-note" role="status">{latestNotice}</p>{/if}
      <p class="selection-hint">{localizeUi('Tự lưu trên thiết bị. Đăng nhập khi bạn muốn lưu vào tài khoản.')}</p>
    </section>
  {:else}
    <header class="writing-bar" inert={optionsOpen}>
      <button class="icon-button" type="button" aria-label={localizeUi('Đổi kinh hoặc phẩm')} title={localizeUi('Đổi kinh hoặc phẩm')} disabled={networkBusy} onclick={chooseAgain}><ChevronLeft size={23} aria-hidden="true" /></button>
      <div class="writing-title"><span class="sr-only">{localizeUi('BƯỚC 3 · CHÉP KINH')}</span><h1 bind:this={writingTitle} tabindex="-1">{localizeUi('Chép kinh')}{#if normalKeyboard}<span> · {localizeUi('Chữ thường')}</span>{/if}</h1><p title={book?.title} class:normal-keyboard-context={normalKeyboard}><span class="normal-keyboard-book">{book?.title}</span>{#if normalKeyboard}<span class="normal-keyboard-section">· {referenceCounter}</span>{/if}</p></div>
      <div class="writing-actions">
        {#if fullscreenAvailable}<button class="icon-button fullscreen-button" type="button" title={localizeUi(fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình')} aria-label={localizeUi(fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình')} onclick={toggleFullscreen}>{#if fullscreen}<Minimize size={19} aria-hidden="true" />{:else}<Maximize size={19} aria-hidden="true" />{/if}</button>{/if}
        <button class="icon-button" type="button" aria-label={localizeUi('Tùy chọn và bản đã lưu')} title={localizeUi('Tùy chọn và bản đã lưu')} data-copy-options-trigger aria-expanded={optionsOpen} aria-controls="copy-options" onclick={toggleOptions}><Settings size={22} strokeWidth={1.8} aria-hidden="true" /></button>
        <button class="primary save-button top-save-button" type="button" aria-label={networkBusy ? localizeUi('Đang lưu lên máy chủ') : localizeUi('Lưu lên máy chủ')} aria-busy={networkBusy} disabled={loading || !draft || networkBusy || restarting || composing || referenceNavigating} onclick={() => void save()}><Save size={18} aria-hidden="true" />{localizeUi(networkBusy ? 'Lưu…' : 'Lưu')}</button>
      </div>
    </header>
    <div class="copy-session-actions" inert={optionsOpen}><span>{localizeUi(ghostEnabled ? 'Chữ mờ · Đã chọn cho lượt này' : 'Chữ thường · Đã chọn cho lượt này')}</span><button type="button" disabled={loading || !draft || networkBusy || restarting || composing || referenceNavigating} onclick={() => { cancelAutoAdvance(); finishError = ''; finishChoiceOpen = true; }}>{localizeUi('Kết thúc chép')}</button></div>
    <div class="save-status" class:error={localError}><span role="status">{localStatus || localizeUi("Đang mở bộ nhớ ứng dụng…")}</span><span class="account-note">{draft?.dirty ? localizeUi('Chưa lưu thay đổi vào tài khoản') : draft?.savedAt ? localizeUi('Đã lưu vào tài khoản') : localizeUi('Bản chép chỉ ở trên thiết bị')}</span></div>
    {#if message && !optionsOpen && !saveFeedback}<div class="message" role="status"><p>{message}</p><button class="icon-button" type="button" aria-label={localizeUi('Đóng thông báo')} onclick={() => message = ''}><X size={18} aria-hidden="true" /></button></div>{/if}
    {#if showGuestBanner && guestDraft?.texts.some(Boolean)}
      <aside class="guest-draft" role="status">
        <p>{localizeUi("Có bản chép khách trên thiết bị này. Bản đó chưa được lưu vào tài khoản.")}</p>
        <button type="button" class="guest-adopt-btn" onclick={adoptGuest} disabled={networkBusy}>{localizeUi("Tiếp tục bản chép khách trong tài khoản")}</button>
        <button type="button" class="icon-button guest-close-btn" aria-label={localizeUi('Đóng thông báo')} title={localizeUi('Đóng thông báo')} onclick={dismissGuestBanner}><X size={16} aria-hidden="true" /></button>
      </aside>
    {/if}
    {#if loading || (draft && (draft.sutraId !== selected || draft.chapter !== chapterNumber))}<p role="status">{localizeUi("Đang mở bản chép trên máy…")}</p>
    {:else if chapter && draft}
      <p class="copy-chapter-location" title={chapter.title}>{chapter.title}</p>
      <progress class="chapter-progress" max={100} value={chapterCompletion.percent} aria-label={localizeUi('Tiến độ chép kinh')} title={localizeUi('Đạt từ 90% được ghi nhận hoàn thành. Rà soát chỉ để tham khảo.')}></progress>
      {#if bookComplete || chapterComplete}<div class="completion-banner" class:book-complete={bookComplete}><div><strong>{localizeUi(bookComplete ? 'Đã chép trọn bộ kinh' : 'Đã chép xong phẩm/quyển này')}</strong><p role="status">{localizeUi(completionError ? 'Chưa ghi được công phu. Hãy thử lại trước khi mở lượt mới.' : bookComplete ? bookSnapshot?.legacyCompleted ? 'Bản chép cũ và lịch sử công phu được giữ nguyên.' : 'Đã ghi nhận 1 lượt vào Công phu của tôi. Bản chép được giữ nguyên.' : 'Chỉ ghi nhận 1 lượt công phu khi hoàn thành trọn bộ kinh.')}</p></div>{#if completionError}<button type="button" onclick={() => void recordCompletion()}>{localizeUi('Thử lại')}</button>{:else if bookComplete}<div class="book-run-actions"><button class="primary" type="button" disabled={restarting || networkBusy || composing || completionRun !== bookSnapshot?.runId} onclick={restartCopy}>{localizeUi('Bắt đầu lượt {0}', (bookSnapshot?.previousRuns.length ?? 0) + 2)}</button><button type="button" onclick={() => { archivePreview = draft; optionsOpen = true; }}>{localizeUi('Xem bản đã chép')}</button><a href="/tien-do-tu-tap">{localizeUi('Công phu của tôi')}</a></div>{:else if book && chapterNumber < book.chapters.length}<button type="button" onclick={() => { focusAfterChapter = { scope, book: selected, chapter: chapterNumber + 1 }; chapterNumber++; }}>{localizeUi('Sang phẩm/quyển tiếp theo')}</button>{:else if nextIncompleteChapter > 0}<button type="button" onclick={() => { focusAfterChapter = { scope, book: selected, chapter: nextIncompleteChapter }; chapterNumber = nextIncompleteChapter; }}>{localizeUi('Tiếp tục phẩm/quyển chưa hoàn thành: {0}', nextIncompleteChapter)}</button>{/if}</div>{/if}
      <div class="writing-grid" inert={optionsOpen} class:source-hidden={!sourceVisible || ghostEnabled} class:ghost-enabled={ghostEnabled}>
        {#if !ghostEnabled}
        <section class="source-panel" aria-labelledby="copy-source-title">
          <div class="panel-heading source-heading">
            <h2 id="copy-source-title">{localizeUi('Kinh mẫu')}</h2>
            <div class="block-nav"><button class="icon-button" type="button" aria-label={localizeUi('Đoạn trước')} disabled={!referenceNavigationReady || referenceIndex === 0} onclick={() => chooseReference(referenceIndex - 1)}><ChevronLeft size={20} aria-hidden="true" /></button><output class="reference-counter" aria-live="polite">{referenceCounter}</output><button class="icon-button" type="button" aria-label={localizeUi('Đoạn sau')} disabled={!referenceNavigationReady || referenceIndex === referenceSections.length - 1} onclick={() => chooseReference(referenceIndex + 1)}><ChevronRight size={20} aria-hidden="true" /></button></div>
            <button class="source-toc-trigger" type="button" disabled={!referenceNavigationReady} aria-haspopup="dialog" aria-expanded={sourceTocOpen} aria-controls="copy-reference-toc" onclick={() => sourceTocOpen = true}><List size={18} aria-hidden="true" />{localizeUi('Mục lục')}</button>
            <button class="icon-button source-tools-trigger" type="button" aria-label={localizeUi('Tùy chọn kinh mẫu')} aria-expanded={sourceToolsOpen} aria-controls="copy-source-tools" title={localizeUi('Tùy chọn kinh mẫu')} onclick={() => sourceToolsOpen = !sourceToolsOpen}><SlidersHorizontal size={18} aria-hidden="true" /></button>
          </div>
          <div class="source-tools" class:tools-open={sourceToolsOpen} id="copy-source-tools">
            {#if sourceVisible}<div class="source-font-controls" role="group" aria-label={localizeUi('Cỡ chữ')}><button type="button" aria-label={localizeUi('Giảm cỡ chữ')} disabled={sourceFontSize <= 14} onclick={() => sourceFontSize = Math.max(14, sourceFontSize - 2)}>A−</button><output aria-live="polite">{sourceFontSize}px</output><button type="button" aria-label={localizeUi('Tăng cỡ chữ')} disabled={sourceFontSize >= 40} onclick={() => sourceFontSize = Math.min(40, sourceFontSize + 2)}>A+</button></div>{/if}
            <button class="sample-speech" class:reading={speechState === 'playing'} type="button" disabled={speechState === 'loading'} aria-busy={speechState === 'loading'} aria-pressed={speechState === 'playing'} onpointerdown={event => { if (editor?.hasFocus()) event.preventDefault(); }} onclick={toggleSampleSpeech}>{#if speechState === 'playing'}<Square size={17} fill="currentColor" aria-hidden="true" />{:else}<Volume2 size={22} strokeWidth={1.8} aria-hidden="true" />{/if}{localizeUi(speechState === 'loading' ? 'Đang chuẩn bị đọc…' : speechState === 'playing' ? 'Dừng đọc' : speechState === 'paused' ? 'Đọc tiếp' : 'Đọc để chép')}</button>
            <button class="source-toggle" type="button" aria-expanded={sourceVisible} aria-controls="copy-source-text" onclick={() => sourceVisible = !sourceVisible}>{sourceVisible ? localizeUi('Thu gọn') : localizeUi('Hiện kinh mẫu')}{#if sourceVisible}<ChevronUp size={16} aria-hidden="true" />{:else}<ChevronDown size={16} aria-hidden="true" />{/if}</button>
          </div>
          {#if speechState === 'playing' || speechState === 'paused' || speechState === 'loading'}<p class="speech-status" role="status"><span aria-hidden="true"></span>{localizeUi(speechState === 'playing' ? 'Đang đọc kinh mẫu' : speechState === 'paused' ? 'Đã dừng · Đọc tiếp để tiếp tục' : 'Đang chuẩn bị đọc…')}</p>{/if}
          {#if sourceVisible}
            <!-- svelte-ignore a11y_no_noninteractive_tabindex (The reference scroll area must be keyboard accessible.) -->
            <div id="copy-source-text" bind:this={sourceElement} class="source notranslate" translate="no" lang={locale.current === 'en' ? 'en' : 'vi'} class:admin-copy={canPaste} role="document" tabindex="0" aria-label={localizeUi('Nội dung kinh mẫu')} style:font-size={sourceFontSize + 'px'} oncopy={disallow} oncut={disallow} oncontextmenu={disallow}>
              {#each sourceSentenceGroups as group}<p class="source-paragraph" style:text-align={group.align}>{#each group.groups as run}<span class="source-line" class:source-line--current={run.sentence !== undefined && run.sentence === currentSentence} class:source-line--reading={run.sentence !== undefined && speechState === 'playing' && run.sentence === readingSentence} data-copy-sentence={run.sentence} aria-current={run.sentence !== undefined && run.sentence === currentSentence ? 'true' : undefined}>{#each run.parts as part}<span data-copy-word={part.word} class:source-guidance={part.italic} class:source-word--current={run.sentence !== undefined && run.sentence === currentSentence && part.word === currentWord} class:source-word--reading={run.sentence !== undefined && speechState === 'playing' && run.sentence === readingSentence && (readingWord === undefined || part.word === readingWord)}>{#if part.bold}<strong>{part.text}</strong>{:else}{part.text}{/if}</span>{/each}</span>{/each}</p>{/each}
            </div>
          {/if}
        </section>
        {/if}
        <section class="editor-panel" aria-labelledby="copy-editor-title">
          {#if !ghostEnabled}
            <div class="panel-heading editor-heading">
              <label id="copy-editor-title" for="copy-text">{localizeUi('Bản chép của bạn')}</label>
              <div class="editor-tools tools-open" id="copy-editor-tools" role="toolbar" aria-label={localizeUi('Công cụ bản chép')}>
                <div class="compact-editor-display">
                  <button
                    type="button"
                    class="compact-select-btn font-select-btn"
                    disabled={composing}
                    aria-label={localizeUi('Phông chữ: {0}', fontOptions.find(f => f.id === selectedFont)?.name ?? 'Bookerly')}
                    title={localizeUi('Phông chữ: {0}', fontOptions.find(f => f.id === selectedFont)?.name ?? 'Bookerly')}
                    aria-haspopup="dialog"
                    aria-expanded={fontSheetOpen}
                    onclick={() => { fontSheetOpen = true; sizeSheetOpen = false; }}
                  >
                    <span class="btn-text">{(fontOptions.find(f => f.id === selectedFont)?.name ?? 'Bookerly').slice(0, 2)}</span>
                    <ChevronDown size={12} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    class="compact-select-btn size-select-btn"
                    disabled={composing}
                    aria-label={localizeUi('Cỡ chữ bản chép: {0}px', editorFontSize)}
                    aria-haspopup="dialog"
                    aria-expanded={sizeSheetOpen}
                    onclick={() => { sizeSheetOpen = true; fontSheetOpen = false; }}
                  >
                    <span class="btn-text">{editorFontSize}</span>
                    <ChevronDown size={12} aria-hidden="true" />
                  </button>
                </div>
                <button
                  type="button"
                  class="icon-button editor-fmt-btn editor-fmt-bold"
                  disabled={composing}
                  aria-pressed={activeBold}
                  aria-label={localizeUi('Chữ đậm')}
                  title={localizeUi('Chữ đậm')}
                  onpointerdown={event => { if (editor?.hasFocus()) event.preventDefault(); }}
                  onmousedown={event => { if (editor?.hasFocus()) event.preventDefault(); }}
                  onclick={() => toggleInlineFormat('bold')}
                >B</button>
                <button
                  type="button"
                  class="icon-button editor-fmt-btn editor-fmt-italic"
                  disabled={composing}
                  aria-pressed={activeItalic}
                  aria-label={localizeUi('Chữ nghiêng')}
                  title={localizeUi('Chữ nghiêng')}
                  onpointerdown={event => { if (editor?.hasFocus()) event.preventDefault(); }}
                  onmousedown={event => { if (editor?.hasFocus()) event.preventDefault(); }}
                  onclick={() => toggleInlineFormat('italic')}
                >I</button>
                <button
                  type="button"
                  class="icon-button editor-align-btn"
                  disabled={composing}
                  aria-pressed={editorAutoAlign}
                  aria-label={localizeUi(editorAutoAlign ? 'Căn lề giống kinh mẫu' : 'Bố trí tự do')}
                  title={localizeUi(editorAutoAlign ? 'Đang căn lề giống kinh mẫu (bấm để về bố trí tự do)' : 'Đang bố trí tự do (bấm để căn lề giống kinh mẫu)')}
                  onpointerdown={event => { if (editor?.hasFocus()) event.preventDefault(); }}
                  onmousedown={event => { if (editor?.hasFocus()) event.preventDefault(); }}
                  onclick={toggleEditorAutoAlign}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M4 18h16"/></svg>
                </button>
                <button
                  type="button"
                  class="compact-select-btn editor-review-btn"
                  disabled={composing || restarting}
                  aria-label={localizeUi('Rà soát đoạn này')}
                  onpointerdown={event => { if (editor?.hasFocus()) event.preventDefault(); }}
                  onmousedown={event => { if (editor?.hasFocus()) event.preventDefault(); }}
                  onclick={review}
                >
                  <span class="desktop-review-label">{localizeUi('Rà soát đoạn này')}</span>
                  <span class="mobile-review-label">{localizeUi('Rà soát')}</span>
                </button>
                <button
                  type="button"
                  class="compact-select-btn editor-finish-btn"
                  disabled={loading || !draft || networkBusy || restarting || composing || referenceNavigating}
                  aria-label={localizeUi('Kết thúc chép')}
                  onpointerdown={event => { if (editor?.hasFocus()) event.preventDefault(); }}
                  onmousedown={event => { if (editor?.hasFocus()) event.preventDefault(); }}
                  onclick={() => { cancelAutoAdvance(); finishError = ''; finishChoiceOpen = true; }}
                >
                  <span class="desktop-review-label">{localizeUi('Kết thúc chép')}</span>
                  <span class="mobile-review-label">{localizeUi('Kết thúc')}</span>
                </button>
                {#if !continuousScroll}<div class="editor-pages" role="group" aria-label={localizeUi('Trang gõ')}><button type="button" aria-label={localizeUi('Trang gõ trước')} disabled={editorPage === 0 || composing} onclick={() => goEditorPage(editorPage - 1)}><ChevronLeft size={16} aria-hidden="true" /></button><output aria-live="polite">{editorPage + 1}/{editorPages.length}</output><button type="button" aria-label={localizeUi('Trang gõ sau')} disabled={editorPage === editorPages.length - 1 || composing} onclick={() => goEditorPage(editorPage + 1)}><ChevronRight size={16} aria-hidden="true" /></button></div>{/if}
              </div>
            </div>
          {:else}
            <span id="copy-editor-title" class="sr-only">{localizeUi('Bản chép của bạn')}</span>
          {/if}
          <RichCopyEditor editingContext={JSON.stringify([scope, selected, chapterNumber, block, editorPage])} readonly={restarting || referenceNavigating} allowPaste={canPaste} bind:this={editor} value={pageText} runs={typedRuns} {ghostRuns} {canonicalGhostRuns} traceCanonical={canonicalTraceEligible} showGhost={ghostEnabled} mismatch={Boolean(ghostMismatchWord)} onmismatch={triggerGhostMismatch} font={editorFont} scale={editorScale} size={editorFontSize} label={localizeUi('Tự gõ bản chép của bạn')} placeholder={localizeUi('Chậm rãi gõ từng lời kinh…')} invalid={issues.length > 0} maxlength={Math.max(0, chapter.blocks[block].length * 2 + 1000 - (text.length - pageText.length))} onreferencepaste={pasteReference} onlayout={scheduleEditorReflow} onvalue={(next, type) => { clearGhostMismatch(); input(next, type); }} onbeforeinput={beforeInput} ondisallow={disallow} oncaret={followEditorCaret} oncomposing={active => { composing = active; if (active) cancelAutoAdvance(); if (!active) { pageTurnPending = true; followEditorCaret(); if (reflowPending) { reflowPending = false; scheduleEditorReflow(); } checkTypingAutoAdvance(text, ''); } }} />{#if ghostMismatchWord}<span class="copy-mismatch-hint" role="status" aria-live="polite">{localizeUi('Cần gõ:')} <strong>{ghostMismatchWord}</strong></span>{/if}<span class="copy-note">{localizeUi('Phần trong ngoặc ( ) là hướng dẫn, không bắt buộc chép.')}</span><span id="copy-input-help" class="sr-only">{localizeUi(canPaste ? "Quản trị viên có thể dán văn bản để kiểm tra." : "Không hỗ trợ dán hoặc kéo thả. Bạn có thể sửa, xóa và gõ dấu tiếng Việt.")}</span>
          {#if ghostEnabled || copyingTextCompletion(chapter.blocks[block], text).accepted}
            <div class="review-actions">
              {#if ghostEnabled}
                <button type="button" disabled={composing || restarting} aria-label={localizeUi('Rà soát đoạn này')} onpointerdown={event => { if (editor?.hasFocus()) event.preventDefault(); }} onmousedown={event => { if (editor?.hasFocus()) event.preventDefault(); }} onclick={review}><span class="desktop-review-label">{localizeUi('Rà soát đoạn này')}</span><span class="mobile-review-label">{localizeUi('Rà soát')}</span></button>
              {/if}
              {#if copyingTextCompletion(chapter.blocks[block], text).accepted}
                <strong>{#if autoAdvancePending || autoAdvancingBlock}{localizeUi('✓ Đã xong · Đang chuyển đoạn tiếp theo…')}{:else}{localizeUi('✓ Đạt yêu cầu chép')}{/if}</strong>{#if block < chapter.blocks.length - 1}<button type="button" class="btn-next-block" onclick={() => void triggerAutoAdvanceBlock()}>{localizeUi('Sang đoạn tiếp theo')} →</button>{/if}
              {/if}
            </div>
          {/if}
        </section>
      </div>
    {/if}
    {#if completionDialogOpen}
      <dialog class="copy-save-dialog" data-dialog-glass use:modalDialog aria-labelledby="copy-complete-title" oncancel={event => { event.preventDefault(); }}>
        <h2 id="copy-complete-title">{localizeUi('Đã chép xong 1 biến kinh')}</h2>
        <p>{localizeUi('Đã ghi nhận vào Công phu của tôi. Bản vừa chép được giữ để xem lại.')}</p>
        {#if message}<p class="error" role="alert">{message}</p>{/if}
        <div class="copy-save-actions"><button type="button" disabled={restarting || networkBusy} onclick={() => void leaveCompletedCopy()}>{localizeUi('Về trang Tu tập')}</button><button class="primary" type="button" disabled={restarting || networkBusy} aria-busy={restarting} onclick={() => void finishCopying(true)}>{localizeUi('Chép lượt tiếp theo')}</button></div>
      </dialog>
    {/if}
    {#if finishChoiceOpen}
      <dialog class="copy-save-dialog" data-dialog-glass use:modalDialog oncancel={event => { event.preventDefault(); if (!restarting) finishChoiceOpen = false; }} aria-labelledby="copy-finish-title">
        <h2 id="copy-finish-title">{localizeUi('Kết thúc lượt chép?')}</h2>
        <p>{localizeUi('Kết thúc lượt này, bạn sẽ phải chép lại từ đầu khi mở lượt mới. Toàn bộ tiến độ hiện tại không được chuyển sang lượt mới. Bản cũ vẫn được giữ để xem lại.')}</p>
        {#if finishError}<p class="error" role="alert">{finishError}</p>{/if}
        <div class="copy-save-actions"><button type="button" disabled={restarting} onclick={() => finishChoiceOpen = false}>{localizeUi('Chép tiếp')}</button><button class="primary" type="button" disabled={restarting} aria-busy={restarting} onclick={() => void finishCopying()}>{localizeUi(restarting ? 'Đang kết thúc…' : 'Kết thúc chép')}</button></div>
      </dialog>
    {/if}
    {#if checked}
      <dialog class="copy-review" data-dialog-glass aria-labelledby="copy-review-title" use:modalDialog oncancel={event => { event.preventDefault(); closeReview(); }}>
        <header class="copy-review-header">
          <h2 id="copy-review-title" tabindex="-1" data-modal-focus>{localizeUi('Rà soát đoạn này')}</h2>
          <button class="icon-button" type="button" aria-label={localizeUi('Đóng rà soát')} onclick={closeReview}><X size={20} aria-hidden="true" /></button>
          {#if issues.length}<p>{localizeUi('{0} vị trí cần rà soát', issues.length)}</p>{/if}
        </header>
        <div class="copy-review-body">
          {#if issues.length}
            <ol class="copy-review-list" aria-label={localizeUi('Vị trí cần sửa')}>
              {#each issues as issue, index (issue)}
                <li><button type="button" onclick={() => pointTo(issue)}>
                  <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <span>{#if issue.kind === 'wrong'}{localizeUi('Bạn gõ: {0}', issue.actual)}<br />{localizeUi('Kinh mẫu: {0}', issue.expected)}{:else if issue.kind === 'missing'}{localizeUi('Thiếu “{0}”', issue.expected)}{:else}{localizeUi('Thừa “{0}”', issue.actual)}{/if}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button></li>
              {/each}
            </ol>
          {:else}
            {#if reviewComplete}<Check class="review-complete-mark" size={28} aria-hidden="true" />{/if}
            <p role="status">{localizeUi(reviewComplete ? 'Đoạn này đã chép đúng bản kinh.' : 'Chưa thấy lỗi trong phần đã gõ. Phần đuôi chưa gõ được tính là chưa chép.')}</p>
            <p class="muted">{localizeUi('Phần trong ngoặc ( ) là hướng dẫn, không bắt buộc chép.')}</p>
          {/if}
        </div>
        <footer class="copy-review-footer">
          <button type="button" onclick={closeReview}>{localizeUi('Đóng')}</button>
          {#if issues.length}
            <button class="primary" type="button" onclick={() => pointTo(issues[0])}>{localizeUi('Về chỗ cần sửa')}</button>
          {:else if reviewComplete && chapter && block < chapter.blocks.length - 1}
            <button class="primary" type="button" onclick={() => { closeReview(); void triggerAutoAdvanceBlock(); }}>{localizeUi('Chép đoạn tiếp theo')}</button>
          {/if}
        </footer>
      </dialog>
    {/if}
    {#if optionsOpen}
      <button type="button" class="options-backdrop" tabindex="-1" aria-label={localizeUi('Đóng nền tùy chọn')} onclick={toggleOptions}></button>
      <div id="copy-options" class="options-panel" data-dialog-glass role="dialog" aria-modal="true" aria-labelledby="copy-options-title" style:--copy-line-height={lineSpacing}>
        <div class="panel-heading"><h2 id="copy-options-title">{localizeUi('Cài đặt chép kinh')}</h2><button class="icon-button" type="button" aria-label={localizeUi('Đóng tùy chọn')} onclick={toggleOptions}><X size={21} aria-hidden="true" /></button></div>
        {#if !ghostEnabled && chapter && draft}
          <section class="normal-copy-actions storage-details" aria-label={localizeUi('Chép kinh')}>
            <div class="normal-copy-action-buttons">
              <button type="button" disabled={composing || restarting} aria-label={localizeUi('Rà soát đoạn này')} onclick={async () => { await toggleOptions(); review(); }}>{localizeUi('Rà soát')}</button>
              <button type="button" disabled={loading || !draft || networkBusy || restarting || composing || referenceNavigating} onclick={async () => { await toggleOptions(); cancelAutoAdvance(); finishError = ''; finishChoiceOpen = true; }}>{localizeUi('Kết thúc chép')}</button>
            </div>
            <div class="normal-copy-reference-buttons">
              <button type="button" disabled={!referenceNavigationReady} aria-haspopup="dialog" aria-expanded={sourceTocOpen} aria-controls="copy-reference-toc" onclick={async () => { await toggleOptions(); sourceTocOpen = true; }}><List size={18} aria-hidden="true" />{localizeUi('Mục lục')}</button>
              <button type="button" aria-expanded={sourceVisible} aria-controls="copy-source-text" onclick={() => sourceVisible = !sourceVisible}>{localizeUi(sourceVisible ? 'Thu gọn' : 'Hiện kinh mẫu')}</button>
              <button type="button" disabled={speechState === 'loading'} aria-busy={speechState === 'loading'} aria-pressed={speechState === 'playing'} onclick={toggleSampleSpeech}>{#if speechState === 'playing'}<Square size={17} fill="currentColor" aria-hidden="true" />{:else}<Volume2 size={22} strokeWidth={1.8} aria-hidden="true" />{/if}{localizeUi(speechState === 'loading' ? 'Đang chuẩn bị đọc…' : speechState === 'playing' ? 'Dừng đọc' : speechState === 'paused' ? 'Đọc tiếp' : 'Đọc để chép')}</button>
            </div>
          </section>
        {/if}
        <div class="mobile-account-actions">
          <button class="primary save-button" type="button" disabled={loading || !draft || networkBusy || restarting || composing || referenceNavigating} onclick={() => void save()}>{networkBusy ? localizeUi("Đang xử lý…") : draft?.pending ? localizeUi("Thử lưu lại lên hệ thống") : localizeUi("Lưu lên hệ thống")}</button>
          {#if fullscreenAvailable}<button class="icon-button" type="button" title={localizeUi(fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình')} aria-label={localizeUi(fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình')} onclick={toggleFullscreen}>{#if fullscreen}<Minimize size={19} aria-hidden="true" />{:else}<Maximize size={19} aria-hidden="true" />{/if}</button>{/if}
        </div>
        {#if message}<div class="options-message" role="status"><p>{message}</p><button class="icon-button" type="button" aria-label={localizeUi('Đóng thông báo')} onclick={() => message = ''}><X size={18} aria-hidden="true" /></button></div>{/if}
        <section class="storage-details">
          <h3>{localizeUi('Đọc để chép')}</h3>
          <p>{localizeUi('Dùng trình đọc Kinh sách. Ưu tiên giọng ngoại tuyến đã cài trên thiết bị.')}</p>
          <div class="setting-row"><span>{localizeUi('Giọng đọc')}</span>{#if nativeSpeechSettings}<button type="button" onclick={openSpeechSettings}>{localizeUi('Cài đặt giọng thiết bị')}<ChevronRight size={16} aria-hidden="true" /></button>{:else if iosSpeechGuidance}<span class="muted">{localizeUi('Cài đặt iPhone → Trợ năng → Nội dung được đọc')}</span>{:else}<span class="muted">{localizeUi('Mặc định thiết bị')}</span>{/if}</div>
          <div class="setting-row"><label for="copy-speech-rate">{localizeUi('Tốc độ đọc')}</label>
          <select id="copy-speech-rate" bind:value={speechRate} onchange={(event) => sampleSpeech.setRate(Number(event.currentTarget.value))}>{#each [0.3, 0.5, 0.8, 1, 1.2, 1.5] as rate (rate)}<option value={rate}>{rate}×</option>{/each}</select></div>
        </section>
        {#if chapter && draft}
          <section class="storage-details">
            <fieldset class="paper-picker">
              <legend>{localizeUi('Nền giao diện')}</legend>
              <div>
                {#each paperChoices as choice (choice)}
                  <button type="button" class:chosen={paperChoice === choice} aria-pressed={paperChoice === choice} onclick={() => choosePaper(choice)}>
                    <span class="paper-swatch" data-paper={choice} aria-hidden="true"></span>
                    {localizeUi(paperLabels[choice])}
                    {#if paperChoice === choice}<Check size={16} aria-hidden="true" />{/if}
                  </button>
                {/each}
              </div>
            </fieldset>
          </section>
          <section class="mobile-writing-options storage-details">
            <h3>{localizeUi('Hiển thị')}</h3>
            
            <label for="mobile-copy-block">{localizeUi('Đoạn')}</label>
            <select id="mobile-copy-block" value={block} onchange={e => goBlock(Number(e.currentTarget.value))}>{#each chapter.blocks as _, i}<option value={i}>{i + 1} / {chapter.blocks.length}</option>{/each}</select>
            <label for="mobile-copy-font">{localizeUi('Phông chữ')}</label>
            <select id="mobile-copy-font" value={selectedFont} onchange={chooseFont}>{#each fontOptions as font}<option value={font.id}>{localizeUi(font.name)}</option>{/each}</select>
            <label for="mobile-source-size">{localizeUi('Cỡ chữ kinh mẫu')}</label>
            <select id="mobile-source-size" value={sourceFontSize} onchange={e => sourceFontSize = Number(e.currentTarget.value)}>{#each [14,16,18,20,22,24,26,28,30,32,34,36,38,40] as size}<option value={size}>{size}px</option>{/each}</select>
            <label for="mobile-editor-size">{localizeUi('Cỡ chữ bản chép')}</label>
            <select id="mobile-editor-size" value={editorFontSize} disabled={composing} onchange={e => changeEditorFontSize(Number(e.currentTarget.value) - editorFontSize)}>{#each [14,16,18,20,22,24,26,28,30,32,34,36,38,40] as size}<option value={size}>{size}px</option>{/each}</select>
            <label for="copy-line-spacing">{localizeUi('Khoảng cách dòng')}</label>
            <select id="copy-line-spacing" bind:value={lineSpacing} onchange={scheduleEditorReflow}>{#each [1.5,1.8,1.9,2] as spacing (spacing)}<option value={spacing}>{spacing}×</option>{/each}</select>
          </section>
        {/if}
        <section class="storage-details">{#if canPaste}<div class="admin-copy-actions"><button type="button" onclick={() => copyReference()}>{localizeUi('Sao chép đoạn kinh mẫu')}</button><button type="button" onclick={() => copyReference(true)}>{localizeUi('Sao chép toàn bộ kinh mẫu')}</button></div>{/if}<p>{localizeUi('Đạt từ 90% được ghi nhận hoàn thành. Rà soát chỉ để tham khảo.')}</p><h3>{localizeUi('Bản chép được lưu ở đâu?')}</h3><p>{localizeUi(COPY_NOTICE)}</p><p>{draft?.savedAt ? localizeUi('Bản hệ thống: {0}', formatTime(draft.savedAt)) : localizeUi('Chưa lưu lên hệ thống')}</p><p>{!owner ? localizeUi('Đăng nhập để lưu vào tài khoản.') : localizeUi('Bạn có thể lưu cả khi chép dở.')}</p>{#if draft?.pending || draft?.savedAt}<button type="button" disabled={networkBusy} onclick={keepSeparateCopy}>{localizeUi('Giữ bản trên máy thành lượt chép riêng')}</button>{/if}{#if guestDraft?.texts.some(Boolean)}<button type="button" class="adopt-guest-option-btn" disabled={networkBusy} onclick={() => { toggleOptions(); void adoptGuest(); }}>{localizeUi('Tiếp tục bản chép khách trong tài khoản')}</button>{/if}</section>
        {#if draft?.unsentBackupRunId || (unsentEdition && unsentEdition !== book?.version)}<section class="storage-details"><h3>{localizeUi('Nháp chưa gửi trên thiết bị')}</h3><p>{localizeUi('Nháp được giữ riêng trước khi mở bản máy chủ.')}</p><button type="button" disabled={loading || networkBusy || restarting} onclick={recoverUnsentCopy}>{localizeUi('Mở nháp chưa gửi')}</button></section>{/if}
        {#if draft?.previousRuns?.length || archivePreview}<section class="storage-details"><h3>{localizeUi('Lượt chép trước trên máy')}</h3>{#if draft?.previousRuns?.length}<div class="previous-runs">{#each [...draft.previousRuns].reverse() as runId, index (runId)}<button type="button" onclick={() => previewPrevious(runId)}>{localizeUi('Xem lượt chép {0}', draft.previousRuns!.length - index)}</button>{/each}</div>{/if}{#if archivePreview}<p>{localizeUi('Bản chép cũ được giữ nguyên; lượt hiện tại không thay đổi.')}</p><div class="archive-preview">{#each archivePreview.texts as copied, index (index)}<p>{copied}</p>{/each}</div>{/if}</section>{/if}
        <section class="cloud-panel"><h3>{localizeUi('Bản đã lưu trong tài khoản')}</h3><p>{localizeUi('Bản lưu gần nhất tự mở khi vào mục này. Chưa bấm Lưu thì nội dung chỉ ở trên máy.')}</p><button type="button" onclick={() => listCloud()} disabled={cloud.isFetching || networkBusy}>{localizeUi('Xem bản đã lưu trên hệ thống')}</button>{#if cloud.isFetching}<p role="status">{localizeUi('Đang tải danh sách…')}</p>{/if}{#if cloud.error}<p class="error" role="alert">{cloud.error.message}</p>{/if}{#if owner && cloud.data}<ul>{#each cloud.data.copies as copy}<li><span>{formatTime(copy.savedAt)} · {copy.complete ? localizeUi('Đã hoàn thành') : localizeUi('Đang chép')}</span><button type="button" disabled={networkBusy} onclick={() => restore(copy.runId)}>{localizeUi('Mở bản này')}</button></li>{:else}<li>{localizeUi('Không có bản lưu khác của phẩm/quyển này.')}</li>{/each}</ul>{#if cloud.data.nextCursor}<button type="button" disabled={cloud.isFetching || networkBusy} onclick={() => listCloud(cloud.data!.nextCursor!)}>{localizeUi('Xem bản cũ hơn')}</button>{/if}{/if}</section>
        <p class="edition-note">{localizeUi('Bản chép theo văn bản đang có trong Tu tập, gồm cả nghi thức mở đầu/kết thúc của từng phẩm/quyển. Đối chiếu theo đúng bản này; không tự sửa cách viết cổ.')}</p>
      </div>
    {/if}
  {/if}

  {#if saveFeedback}
    <dialog class="copy-save-dialog copy-save-feedback" data-dialog-glass class:copy-save-feedback--error={saveFeedback.tone === 'error'} use:modalDialog oncancel={() => saveFeedback = null} aria-labelledby="copy-save-feedback-title">
      <div class="copy-save-dialog-header">
        <h2 id="copy-save-feedback-title">{saveFeedback.title}</h2>
        <button class="icon-button copy-save-dialog-close" type="button" aria-label={localizeUi('Đóng')} onclick={() => saveFeedback = null}><X size={20} aria-hidden="true" /></button>
      </div>
      <p role={saveFeedback.tone === 'error' ? 'alert' : 'status'}>{saveFeedback.body}</p>
      <div class="copy-save-dialog-actions">
        <button class="primary" type="button" data-modal-focus onclick={() => saveFeedback = null}>{localizeUi('Đóng')}</button>
      </div>
    </dialog>
  {/if}
  {#if leaveChoiceOpen}
    <dialog class="copy-save-dialog" data-dialog-glass use:modalDialog oncancel={() => finishLeaveChoice('stay')} aria-labelledby="copy-leave-title">
      <div class="copy-save-dialog-header">
        <h2 id="copy-leave-title">{localizeUi('Lưu bản chép trước khi rời?')}</h2>
        <button class="icon-button copy-save-dialog-close" type="button" aria-label={localizeUi('Ở lại')} onclick={() => finishLeaveChoice('stay')}><X size={20} aria-hidden="true" /></button>
      </div>
      <p>{localizeUi(localError || localSavePending ? 'Bản chép chưa lưu xong trên thiết bị. Bạn có muốn lưu lên máy chủ trước khi rời?' : 'Bản chép đã tự lưu trên máy. Bạn có muốn lưu lên máy chủ để mở tiếp trên thiết bị khác?')}</p>
      <div class="copy-save-dialog-actions">
        <button type="button" onclick={() => finishLeaveChoice('local')}>{localizeUi('Rời không lưu')}</button>
        <button class="primary" type="button" onclick={() => finishLeaveChoice('save')}>{localizeUi('Lưu và rời')}</button>
      </div>
    </dialog>
  {/if}
  {#if cloudChoiceOpen}
    <dialog class="copy-save-dialog" data-dialog-glass use:modalDialog oncancel={() => finishCloudChoice(false)} aria-labelledby="copy-cloud-choice-title">
      <h2 id="copy-cloud-choice-title">{localizeUi('Có phần chép mới chưa lưu lên máy chủ')}</h2>
      <p>{localizeUi('Bạn muốn mở bản đã lưu hay tiếp tục phần mới trên thiết bị? Nháp mới vẫn được giữ khi mở bản máy chủ.')}</p>
      <div class="copy-save-dialog-actions">
        <button type="button" onclick={() => finishCloudChoice(false)}>{localizeUi('Giữ nháp trên thiết bị')}</button>
        <button class="primary" type="button" onclick={() => finishCloudChoice(true)}>{localizeUi('Mở bản đã lưu')}</button>
      </div>
    </dialog>
  {/if}
  {#if sourceTocOpen}
    <dialog class="copy-reference-toc-dialog" data-dialog-glass id="copy-reference-toc" bind:this={sourceTocElement} use:modalDialog aria-labelledby="copy-reference-toc-heading" tabindex="-1" oncancel={(event) => { event.preventDefault(); closeSourceToc(); }} onkeydown={(event) => event.stopPropagation()}>
      <header class="copy-reference-toc-heading"><h2 id="copy-reference-toc-heading">{localizeUi('Mục lục kinh mẫu')}</h2><button class="icon-button" type="button" data-modal-focus aria-label={localizeUi('Đóng')} onclick={closeSourceToc}><X size={20} aria-hidden="true" /></button></header>
      <nav aria-label={localizeUi('Mục lục kinh mẫu')}>
        {#each referenceSections as item, position (item.id)}
          <button type="button" class:current={item.id === referenceSection?.id} aria-current={item.id === referenceSection?.id ? 'true' : undefined} disabled={!referenceNavigationReady} onclick={() => chooseReference(position)}>
            <span>{position + 1}. {item.title}{referenceIsComplete(item) ? ' ✓' : ''}</span>
            {#if item.id === referenceSection?.id}<small><Check size={14} aria-hidden="true" />{localizeUi('Đang xem')}</small>{/if}
          </button>
        {/each}
      </nav>
    </dialog>
  {/if}
  {#if fontSheetOpen}
    <dialog class="bottom-sheet-dialog" data-dialog-glass use:modalDialog oncancel={() => fontSheetOpen = false}>
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-header">
        <h3>{localizeUi('Chọn phông chữ')}</h3>
        <button type="button" class="icon-button" onclick={() => fontSheetOpen = false} aria-label={localizeUi('Đóng')}><X size={20} aria-hidden="true" /></button>
      </div>
      <div class="sheet-list" role="listbox" aria-label={localizeUi('Danh sách phông chữ')}>
        {#each fontOptions as font (font.id)}
          <button
            type="button"
            class="sheet-item"
            class:selected={font.id === selectedFont}
            role="option"
            aria-selected={font.id === selectedFont}
            onclick={() => void selectFontAndClose(font.id)}
          >
            <span class="sheet-item-label" style:font-family={font.family}>{localizeUi(font.name)}</span>
            {#if font.id === selectedFont}
              <Check size={18} class="check-mark" aria-hidden="true" />
            {/if}
          </button>
        {/each}
      </div>
    </dialog>
  {/if}

  {#if sizeSheetOpen}
    <dialog class="bottom-sheet-dialog" data-dialog-glass use:modalDialog oncancel={() => sizeSheetOpen = false}>
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-header">
        <h3>{localizeUi('Chọn cỡ chữ bản chép')}</h3>
        <button type="button" class="icon-button" onclick={() => sizeSheetOpen = false} aria-label={localizeUi('Đóng')}><X size={20} aria-hidden="true" /></button>
      </div>
      <div class="sheet-grid" role="listbox" aria-label={localizeUi('Danh sách cỡ chữ')}>
        {#each [14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40] as size (size)}
          <button
            type="button"
            class="sheet-size-btn"
            class:selected={size === editorFontSize}
            role="option"
            aria-selected={size === editorFontSize}
            onclick={() => void selectSizeAndClose(size)}
          >
            {size}px
          </button>
        {/each}
      </div>
    </dialog>
  {/if}
</div>

<style>
  
  .compact-editor-display{display:flex;gap:4px;align-items:center}
  .compact-select-btn{display:inline-flex;align-items:center;justify-content:center;gap:3px;min-height:44px;min-width:44px;padding:0 8px;font-size:12px;font-weight:600;border:1px solid var(--border);border-radius:var(--radius-control);background:var(--bg2);color:var(--text);cursor:pointer;user-select:none;transition:background .15s,border-color .15s}
  .compact-select-btn:hover{background:var(--bg3);border-color:var(--gold)}
  .compact-select-btn.font-select-btn,.compact-select-btn.size-select-btn{min-width:44px;width:auto;flex-shrink:0}
  .compact-select-btn .btn-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .compact-select-btn.size-select-btn .btn-text{overflow:visible;text-overflow:clip;flex-shrink:0}
  @media(max-width:700px){
    .copy-writing .compact-editor-display{display:flex;gap:4px;min-width:0;flex-shrink:0}
    .copy-writing .compact-select-btn{min-height:44px;min-width:44px;width:auto;padding:0 7px;font-size:12px}
    .copy-writing .editor-heading>label{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
    .copy-writing .editor-tools>.icon-button{min-width:44px!important;min-height:44px!important}
    .copy-writing .editor-tools{flex:1;min-width:0}
  }

  /* Bottom sheet picker */
  .bottom-sheet-dialog{position:fixed;inset:auto 0 0 0;margin:0 auto;width:100%;max-width:500px;box-sizing:border-box;padding:12px 18px max(18px,env(safe-area-inset-bottom,0px));background:var(--card);border:1px solid var(--border);border-bottom:none;border-radius:22px 22px 0 0;box-shadow:0 -8px 32px rgba(0,0,0,.28);animation:sheetSlideUp .22s cubic-bezier(.16,1,.3,1);z-index:1000}
  .bottom-sheet-dialog::backdrop{background:var(--practice-dialog-backdrop,rgba(0,0,0,.5));backdrop-filter:blur(4px)}
  @keyframes sheetSlideUp{from{transform:translateY(100%);opacity:0}to{transform:translateY(0);opacity:1}}
  .sheet-handle{width:36px;height:4px;border-radius:2px;background:var(--border2,#ccc);margin:0 auto 10px}
  .sheet-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
  .sheet-header h3{margin:0;font-size:16px;font-weight:700;color:var(--text)}
  .sheet-list{display:flex;flex-direction:column;gap:6px;max-height:50vh;max-height:50dvh;overflow-y:auto}
  .sheet-item{display:flex;align-items:center;justify-content:space-between;min-height:46px;padding:10px 14px;border-radius:var(--radius-sm);border:1px solid var(--border);background:var(--bg2);color:var(--text);font-size:15px;cursor:pointer;transition:background .15s,border-color .15s}
  .sheet-item.selected{background:var(--gold-light,rgba(200,150,60,.15));border-color:var(--gold);color:var(--brown,var(--text));font-weight:700}
  .sheet-item :global(.check-mark){color:var(--gold)}
  .sheet-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-height:50vh;max-height:50dvh;overflow-y:auto;padding:4px 0}
  .sheet-size-btn{min-height:46px;display:flex;align-items:center;justify-content:center;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--bg2);color:var(--text);font-size:15px;font-weight:600;cursor:pointer;transition:background .15s,border-color .15s}
  .sheet-size-btn.selected{background:var(--gold);border-color:var(--gold);color:var(--on-gold,#24180c);font-weight:700}
  .completion-banner.book-complete{flex-direction:column;align-items:stretch}
  .book-complete strong{display:block;text-align:center;font-weight:700}

  .book-run-actions{display:flex;gap:calc(var(--space-page) * .4);flex-wrap:wrap;align-items:center}
  @media(max-width:700px){.book-run-actions{flex-direction:column;align-items:stretch}}
  .book-run-actions a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:calc(var(--space-page) * .4);border:1px solid var(--border);border-radius:var(--radius-control);color:var(--text);text-decoration:none}
  .choose-header h1,.selection-section h2,.notice h2,.options-panel h2,.options-panel h3{font-weight:700;text-align:center}
  .choose-header p,.notice p,.storage-details>p,.cloud-panel>p,.edition-note{text-align:justify}
  .choose-header .copy-book-title,#copy-preparation-book{font-weight:700;text-align:center;text-transform:uppercase;margin-inline:auto}
  /* Giấy vẫn sáng trong chế độ tối; chữ trên giấy dùng màu mực riêng. */
  .copy-writing .copy-note,.copy-writing .review-actions strong{color:var(--copy-paper-ink)}
  .editor-review-btn,.editor-finish-btn{flex-shrink:0;white-space:nowrap}
  .copy-writing .editor-tools>.icon-button{color:var(--text)}
  .editor-fmt-btn,.editor-align-btn{flex-shrink:0;min-width:44px;min-height:44px;padding:0;font-family:var(--font-reader);font-size:1rem}
  .editor-fmt-bold{font-weight:800}
  .editor-fmt-italic{font-style:italic;font-weight:700}
  .editor-fmt-btn[aria-pressed="true"],.editor-align-btn[aria-pressed="true"]{background:var(--gold-light);border-color:var(--gold);color:var(--brown)}
  :global([data-theme='dark']) .editor-fmt-btn[aria-pressed="true"],:global([data-theme='dark']) .editor-align-btn[aria-pressed="true"]{color:var(--gold2)}
  .mobile-writing-options{display:none}@media(min-width:701px){.mobile-writing-options{display:block}.mobile-writing-options>:not(label[for="mobile-copy-block"]):not(#mobile-copy-block){display:none}}
  .source-paragraph{margin:0 0 .15em;white-space:pre-line;text-align-last:auto}
  .source-paragraph[style*="justify"]{text-align-last:left}
  .source-paragraph .source-line{margin:0;white-space:normal}
  .source-guidance{font-style:italic}
  .source-word--current{background:var(--gold);color:var(--on-gold);border-radius:var(--radius-sm);text-decoration:none}.admin-copy-actions{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}

  .copy-note{font-size:10px;line-height:1.4;color:var(--text2);padding:5px 12px;flex-shrink:0}

  .editor-tools{display:flex;align-items:center;justify-content:space-between;gap:14px}.editor-heading{row-gap:3px}
  @media(max-width:700px){.editor-heading{flex-wrap:wrap}.editor-heading>label{flex-basis:100%;margin-right:0}.editor-tools{width:100%;gap:8px}.editor-tools .editor-pages button{min-height:32px;width:32px}}

  .completion-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-shrink:0;padding:10px 14px;margin-bottom:8px;border:1px solid var(--gold);border-radius:12px;background:var(--gold-light,var(--bg2));font-size:12px}.completion-banner p{font-size:11px;margin:3px 0 0;color:var(--text2)}.completion-banner button{flex-shrink:0;font-size:12px;font-weight:600}.previous-runs{display:flex;gap:8px;flex-wrap:wrap}.archive-preview{max-height:40vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;border:1px solid var(--border);border-radius:10px;padding:12px}


  .selection-progress{margin-top:14px}.progress-row{display:flex;align-items:center;justify-content:space-between;gap:16px;width:100%;padding:13px 16px;text-align:left;border:1px solid var(--border);border-radius:12px;background:var(--bg2)}.progress-row span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;font-weight:600}.progress-row strong{flex-shrink:0;font-size:16px;color:var(--brown);font-variant-numeric:tabular-nums}

  :global(.copying-workspace-open:not(.copying-auth-open) .qts-header),:global(.copying-workspace-open:not(.copying-auth-open) .qts-nav),:global(.copying-workspace-open:not(.copying-auth-open) .tt-topbar),:global(.copying-workspace-open .qts-bottom-nav),:global(:root[data-native-app='true'] .copying-workspace-open .qts-bottom-nav),:global(.copying-workspace-open [data-guest-notice-banner]),:global(.copying-workspace-open .qts-footer){display:none!important}
  /* Shell đã dành chỗ cho điều hướng; màn chọn chỉ giữ khoảng cách trang. */
  .copy-page:not(.copy-writing){padding-top:var(--space-page)}
  .copy-page{max-width:1040px;margin:0 auto;padding:26px 24px 100px;color:var(--text);font-family:var(--font-ui,inherit)}
  button,select{font:inherit;color:inherit}button,select{min-height:44px;border:1px solid var(--border);border-radius:12px;background:var(--bg2);padding:10px 14px}button{cursor:pointer}button:disabled{cursor:default;opacity:.45}button:focus-visible,select:focus-visible,.source:focus-visible{outline:3px solid var(--gold);outline-offset:2px}h1,h2,h3,p{margin:0}p{line-height:1.6}h2{font-size:19px}h3{font-size:16px}.muted,.selection-hint,.edition-note{color:var(--text2);font-size:12px}.error{color:var(--danger-text)}.eyebrow{font-size:10px;letter-spacing:.13em;color:var(--text2)}.choose-header h1{font:700 var(--font-size-section-title)/1.3 var(--font-app);margin:8px 0}.choose-header p{color:var(--text2);max-width:550px;font-size:15px}.choose-header h1:focus,.writing-title h1:focus{outline:none}
  .stepper{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:center;gap:12px;list-style:none;padding:0;margin:26px 0}.stepper li{display:flex;align-items:center;gap:9px;color:var(--text2);font-size:14px}.stepper li[aria-current]{color:var(--brown);font-weight:700}.stepper span{display:grid;place-items:center;width:28px;height:28px;background:var(--bg3);border-radius:50%;border:1px solid var(--border)}.stepper li[aria-current] span{background:var(--gold);color:var(--on-gold,#fff);border-color:var(--gold)}
  .selection-section{border:1px solid var(--border);background:var(--bg2);border-radius:22px;padding:26px}.books{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:20px 0 24px}.books button{position:relative;display:flex;flex-direction:column;align-items:flex-start;text-align:left;padding:20px 18px;gap:12px;border:2px solid var(--border);min-height:160px;background:var(--bg);transition:border-color .15s,background .15s}.books button.active{border-color:var(--gold);background:var(--gold-light,var(--bg3))}.books strong{font-family:var(--font-reader,serif);font-size:17px;line-height:1.5;text-transform:uppercase}.book-number,.books small{color:var(--text2);font-size:12px}.books :global(.selected-mark){position:absolute;right:12px;top:15px;color:var(--brown)}.chapter-choice{display:grid;gap:9px}.chapter-choice label{font-size:13px;font-weight:650}.chapter-choice select{width:100%;min-width:0;max-width:100%;text-overflow:ellipsis;padding-right:36px}.primary{display:inline-flex;align-items:center;justify-content:center;gap:10px;background:var(--gold);border-color:var(--gold);color:var(--on-gold,#fff);font-weight:700}.start-copying{width:100%;margin:22px 0 10px;min-height:52px}.selection-hint{text-align:center}.resume-note{font-size:13px;color:var(--brown);margin-top:14px}.notice{margin-top:20px;border-radius:16px;background:var(--bg3);padding:18px 20px;border:1px solid var(--border)}.notice h2{font-size:15px;margin-bottom:8px}.notice p{color:var(--text2);font-size:13px}.notice button{margin-top:12px}
  .copy-writing{position:fixed;inset:0;top:var(--copy-viewport-top,0px);height:100vh;height:var(--copy-viewport-height,100dvh);max-width:none;width:100%;box-sizing:border-box;z-index:150;background:var(--bg);padding:0 max(20px,calc((100vw - 1440px)/2)) max(10px,env(safe-area-inset-bottom));display:flex;flex-direction:column;overflow:hidden}
  .writing-bar{display:flex;align-items:center;gap:12px;padding:12px 0 8px;flex-shrink:0}.icon-button{display:inline-flex;align-items:center;justify-content:center;min-width:44px;padding:8px;flex-shrink:0}.writing-title{flex:1;min-width:0}.writing-title h1{font-size:16px;line-height:1.4;margin:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.writing-title p{font-size:11px;color:var(--text2);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.save-button{font-size:12px;max-width:190px}.save-status{display:flex;justify-content:space-between;gap:12px;color:var(--text2);font-size:11px;padding:0 0 10px;flex-shrink:0}.save-status.error{color:var(--danger-text)}.message{display:flex;align-items:flex-start;gap:8px;background:var(--bg3);border-left:3px solid var(--gold);padding:6px 10px;margin:0 0 8px;max-height:20vh;overflow:auto;flex-shrink:0}.message p{font-size:12px;flex:1}.guest-draft{display:flex;align-items:center;gap:10px;font-size:12px;padding:8px 12px;background:var(--bg3);border-left:3px solid var(--gold);border-radius:10px;max-height:20vh;overflow:auto;flex-shrink:0;animation:guestBannerFadeIn .25s ease-out}.guest-draft p{font-size:12px;flex:1;margin:0;line-height:1.4}.guest-draft .guest-adopt-btn{font-size:12px;padding:6px 12px;white-space:nowrap;flex-shrink:0}.guest-draft .guest-close-btn{min-width:32px;min-height:32px;padding:4px;flex-shrink:0;color:var(--text2);border:none;background:transparent;cursor:pointer}@keyframes guestBannerFadeIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}.block-nav{display:flex;align-items:center;gap:8px}.chapter-progress{display:block;width:100%;height:3px;min-height:3px;margin:10px 0 14px;accent-color:var(--gold);flex-shrink:0}
  .writing-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);gap:18px;flex:1;min-height:0}.source-panel,.editor-panel{display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--bg2);border:1px solid var(--border);border-radius:16px;overflow:hidden}.panel-heading{display:flex;align-items:center;gap:10px;padding:10px 14px;flex-shrink:0;flex-wrap:wrap}.panel-heading h2,.panel-heading label{font-size:13px;font-weight:700;margin-right:auto}.source-font-controls{display:flex;align-items:center;gap:7px}.source-font-controls button{padding:6px;min-width:40px;min-height:40px;font-size:14px;font-weight:700}.source-font-controls output{font-size:11px;min-width:30px;font-variant-numeric:tabular-nums;text-align:center}.source-toggle{display:flex;align-items:center;gap:5px;border:0;background:none;padding:5px;font-size:11px;min-height:40px}.source{font-family:var(--font-reader,serif);font-size:20px;line-height:1.8;user-select:none;-webkit-user-select:none;overflow-wrap:anywhere;overflow:auto;overscroll-behavior:contain;flex:1;padding:10px 20px 24px;scrollbar-width:thin}.source-line{margin:0 0 .5em;line-height:inherit;white-space:pre-wrap}.source-line:last-child{margin-bottom:0}.review-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;border-top:1px solid var(--border);flex-shrink:0}.review-actions button{font-size:12px;padding:8px 12px}.review-actions strong{font-size:11px;color:var(--brown)}.source-hidden{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}.source-hidden .source-panel{align-self:start}
  .options-panel{position:absolute;right:max(16px,calc((100vw - 1440px)/2));top:68px;bottom:max(16px,env(safe-area-inset-bottom));width:min(440px,calc(100% - 32px));z-index:3;overflow:auto;box-sizing:border-box;background:var(--bg2);border:1px solid var(--border);border-radius:18px;box-shadow:0 12px 48px #0003;padding:6px 18px 20px}.options-panel>.panel-heading{position:sticky;top:-6px;z-index:1;background:var(--bg2);padding:8px 0;border-bottom:1px solid var(--border)}.storage-details,.cloud-panel{padding:18px 0;border-bottom:1px solid var(--border)}.options-panel h3{margin-bottom:8px}.options-panel p{font-size:13px;color:var(--text2);margin:8px 0}.options-panel button{font-size:12px}.cloud-panel ul{list-style:none;padding:0}.cloud-panel li{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:12px;margin:12px 0}.edition-note{margin-top:16px!important}
  @media(max-width:700px){.copy-page{padding:20px 14px 90px}.choose-header h1{font-size:var(--font-size-section-title)}.choose-header p{font-size:var(--font-size-body)}.stepper{margin:20px 0;gap:8px}.stepper li{flex-direction:column;text-align:center;font-size:12px}.selection-section{padding:18px 14px;border-radius:18px}.selection-section h2{font-size:var(--font-size-card-title)}.books{grid-template-columns:1fr;gap:9px;margin:16px 0}.books button{min-height:78px;padding:12px 34px 12px 13px;display:grid;grid-template-columns:24px 1fr;gap:4px 10px}.books strong{font-size:15px}.books small{grid-column:2}.book-number{align-self:center}.chapter-choice select{font-size:12px}.selection-hint{font-size:11px}.copy-writing{padding:0 10px max(6px,env(safe-area-inset-bottom))}.writing-bar{padding:7px 0 5px;gap:6px}.writing-title h1{font-size:12px}.writing-title p{display:none}.writing-bar .icon-button{min-width:40px;min-height:40px;padding:7px}.save-button{max-width:105px;font-size:10px;padding:7px 9px;min-height:40px;line-height:1.4}.save-status{font-size:10px;padding-bottom:6px}.account-note{max-width:52%;text-align:right}.block-nav{gap:5px}.block-nav .icon-button{min-width:36px;min-height:36px;padding:4px}.chapter-progress{margin:5px 0 8px}.writing-grid,.source-hidden{display:flex;flex-direction:column;gap:8px}.source-panel{flex:0 1 auto;max-height:36%;border-radius:12px}.source-hidden .source-panel{align-self:stretch;max-height:none;flex-shrink:0}.panel-heading{padding:5px 9px;gap:5px;flex-wrap:nowrap}.panel-heading h2,.panel-heading label{font-size:12px}.source-font-controls{gap:3px}.source-font-controls button{min-width:36px;min-height:36px;font-size:12px;padding:5px}.source-font-controls output{font-size:10px;min-width:28px}.source-toggle{font-size:10px;min-height:36px;padding:4px;gap:2px}.source-toggle :global(svg){width:12px}.source{max-height:20vh;max-height:20dvh;padding:4px 12px 12px;flex:0 1 auto;line-height:1.7}.editor-panel{flex:1;border-radius:12px}.review-actions{padding:5px 8px;gap:6px}.review-actions button{font-size:11px;min-height:36px;padding:7px 10px}.options-panel{top:55px;right:10px;bottom:8px;width:calc(100% - 20px)}.message p,.guest-draft{font-size:11px}.guest-draft{padding:6px 8px;gap:6px}.guest-draft .guest-adopt-btn{font-size:10px;padding:6px 8px}.guest-draft .guest-close-btn{min-width:28px;min-height:28px;padding:2px}}
  .writing-grid.ghost-enabled{grid-template-rows:minmax(0,1fr)}
  .source.admin-copy{user-select:text;-webkit-user-select:text}.source-line--current{background:var(--gold-light,var(--bg3));box-shadow:-3px 0 0 var(--gold);border-radius:3px}
  .editor-pages{display:flex;align-items:center;gap:5px}.editor-pages button{display:flex;align-items:center;justify-content:center;padding:4px;min-width:34px;min-height:34px}.editor-pages output{font-size:11px;min-width:34px;text-align:center;font-variant-numeric:tabular-nums}
  .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.keyboard-open .source{max-height:64px}.keyboard-open .source-panel{max-height:32%}.keyboard-open .account-note{display:none}
  @media(max-height:520px){.save-status .account-note{display:none}.writing-bar{padding:3px 0}.source-panel{max-height:32%}.source{max-height:14dvh}.chapter-progress{margin:3px 0}.panel-heading{padding-block:3px}.review-actions{padding-block:3px}}
  @media(max-width:700px){
    .mobile-writing-options{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);align-items:center;gap:12px 8px}
    .mobile-writing-options label{font-size:12px}
    .mobile-writing-options select{min-width:0;width:100%;min-height:40px;font-size:13px}
    .copy-writing .source-font-controls,.copy-writing .account-note{display:none}
    .copy-writing{padding-inline:6px}
    .copy-writing .writing-bar{gap:5px;padding:4px 0}
    .copy-writing .writing-bar .icon-button{min-width:36px;min-height:36px;padding:6px}
    .copy-writing .save-button{min-height:36px;max-width:96px;font-size:10px;padding:5px 7px}
    .copy-writing .save-status{font-size:10px;padding-bottom:3px}
    .copy-writing .chapter-progress{margin:2px 0 5px}
    .copy-writing .panel-heading{padding:4px 8px;min-height:44px;flex-wrap:nowrap}
    .copy-writing .editor-tools{width:100%;gap:4px}
    .copy-writing .editor-tools>.icon-button{min-width:44px;min-height:44px;padding:0}
    .copy-writing .source-panel,.copy-writing .editor-panel{border-radius:8px}
    .copy-writing .source-toggle{min-height:34px}
    .copy-writing .copy-note{display:none}
    .keyboard-open.copy-writing{padding:0 6px max(2px,env(safe-area-inset-bottom))}
    .keyboard-open .writing-bar{padding:3px 0;gap:5px}
    .keyboard-open .writing-bar .icon-button{min-width:32px;min-height:32px;padding:4px}
    .keyboard-open .save-button{min-height:32px;padding:4px 7px}
    .keyboard-open .save-status{font-size:9px;padding-bottom:2px}
    .keyboard-open .source-font-controls,.keyboard-open .copy-note{display:none}
    .keyboard-open .chapter-progress{margin:2px 0 4px}
    .keyboard-open .writing-grid{gap:5px}
    .keyboard-open .source-panel{flex:0 0 36%;max-height:36%;border-radius:8px}
    .keyboard-open .source-hidden .source-panel{flex:0 0 auto}
    .keyboard-open .source{flex:1;min-height:0;max-height:none;padding:3px 10px 6px;line-height:1.5}
    .keyboard-open .panel-heading{min-height:28px;padding:2px 8px}
    .keyboard-open .source-toggle{min-height:28px}
    .keyboard-open .editor-panel{flex:1;min-height:0;border-radius:8px}
    .keyboard-open .review-actions{padding:2px 6px}
    .keyboard-open .review-actions button{min-height:28px;padding:3px 8px;font-size:10px}
  }

  .copy-writing{padding:0 max(20px,calc((100vw - 1440px)/2),env(safe-area-inset-right,0px)) max(10px,env(safe-area-inset-bottom)) max(20px,calc((100vw - 1440px)/2),env(safe-area-inset-left,0px))}
  .options-panel{bottom:max(16px,env(safe-area-inset-bottom));right:max(16px,calc((100vw - 1440px)/2),env(safe-area-inset-right,0px))}.copy-writing{padding:0 max(10px,env(safe-area-inset-right,0px)) max(6px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left,0px))}
    .keyboard-open.copy-writing{padding:0 max(6px,env(safe-area-inset-right,0px)) max(2px,env(safe-area-inset-bottom)) max(6px,env(safe-area-inset-left,0px))}
  .options-message{position:sticky;top:54px;z-index:1;display:flex;align-items:flex-start;gap:8px;background:var(--bg3);border-left:3px solid var(--gold);border-radius:var(--radius-sm);padding:6px 8px;margin:8px 0 0}
  .options-message p{margin:0;font-size:12px;flex:1;color:var(--text)}
  :global(:root[data-native-app='true']) .copy-writing{padding-top:var(--app-safe-top,env(safe-area-inset-top,0px))}
  .copy-writing.copy-ios{position:absolute;bottom:auto}
  :global(:root[data-native-app='true']) .options-panel{top:calc(55px + var(--app-safe-top,env(safe-area-inset-top,0px)))}
    .copy-writing .options-panel,:global(:root[data-native-app='true']) .copy-writing .options-panel{padding-bottom:max(var(--space-page),env(safe-area-inset-bottom))}
  button{min-height:44px}
  select{min-height:44px}
  /* CSS web cũ dùng nút nhỏ; mobile giữ vùng chạm kể cả khi bàn phím đang mở. */
  .copy-writing button,.copy-writing select{min-height:44px;min-width:44px}
  .copy-writing .guest-draft .guest-close-btn{min-width:var(--touch-target-size);min-height:var(--touch-target-size)}
  .copy-writing .writing-bar .icon-button,.copy-writing .save-button,.copy-writing .source-toggle,.copy-writing .editor-tools>.icon-button,.copy-writing .review-actions button,.copy-writing .block-nav .icon-button{min-height:44px;min-width:44px}
  :global(body:has(.copy-page) .tt-topbar button){min-width:44px;min-height:44px}

  .copy-page{--copy-paper:var(--bg);--copy-paper-ink:var(--text);--copy-paper-rule:var(--border2)}
  .copy-writing .source-panel,.copy-writing .editor-panel{background:var(--copy-paper);color:var(--copy-paper-ink)}
  .copy-writing .source,.copy-writing :global(.rich-copy),.copy-writing :global(.rich-copy-ghost){color:var(--copy-paper-ink)}
  .copy-writing :global(.rich-copy[data-empty='true']::before){color:var(--copy-paper-ink);opacity:.55}
  .copy-writing .source-font-controls button,.copy-writing .review-actions button{color:var(--text)}
  .copy-writing .source-line--current{background:var(--gold-light);color:var(--copy-paper-ink)}
  .copy-writing .source-word--current{background:var(--gold);color:var(--on-gold)}
  .setting-row{display:flex;align-items:center;justify-content:space-between;gap:var(--radius);margin-top:var(--radius)}
  .mobile-writing-options>h3{grid-column:1/-1}
  .sample-speech{display:inline-flex;align-items:center;justify-content:center;gap:var(--radius);color:var(--brown)}
  .sample-speech :global(svg){flex-shrink:0}
  [data-copy-options-trigger]{color:var(--brown);border-color:var(--border);background:var(--gold-light)}
  .paper-picker{border:0;padding:0;margin:var(--radius-card) 0}
  .paper-picker legend{font-weight:600;margin-bottom:var(--radius-sm)}
  .paper-picker>div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--radius-sm)}
  .paper-picker button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--radius-sm);min-height:44px;padding:var(--radius);position:relative}
  .paper-picker button.chosen{border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold)}
  .paper-picker button :global(svg){position:absolute;right:var(--radius-sm);top:var(--radius-sm);color:var(--brown)}
  .paper-swatch{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--border);border-radius:var(--radius-sm);color:var(--copy-paper-ink)}
  .paper-swatch[data-paper='auto']{background:linear-gradient(120deg,var(--reading-paper-cream) 50%,var(--reading-paper-dark) 50%)}
  .paper-swatch[data-paper='white']{background:var(--reading-paper-white)}
  .paper-swatch[data-paper='cream']{background:var(--reading-paper-cream)}
  .paper-swatch[data-paper='gray']{background:var(--reading-paper-gray)}
  .paper-swatch[data-paper='purple']{background:var(--reading-paper-purple)}
  .paper-swatch[data-paper='dark']{background:var(--reading-paper-dark)}
  .source-line--reading{background:rgba(200,150,62,.15)!important;box-shadow:-4px 0 0 var(--gold)!important;border-radius:4px}
  .source-word--reading{background:#ffe58f!important;color:#24180c!important;border-radius:4px;box-shadow:0 0 0 2px #ffe58f,0 2px 6px rgba(212,168,75,.35);display:inline-block}
  .btn-next-block{display:inline-flex;align-items:center;gap:6px;padding:6px 14px;min-height:36px;border-radius:var(--radius-control,8px);background:var(--gold);color:var(--on-gold,#24180c);border:1px solid var(--gold);font-weight:700;font-size:12px;cursor:pointer;transition:transform .15s ease,background .15s ease}
  .btn-next-block:hover{background:var(--gold2);transform:translateX(2px)}
  :root[data-theme="dark"] .source-line--reading{background:rgba(212,168,75,.18)!important;box-shadow:-4px 0 0 var(--gold2)!important}
  :root[data-theme="dark"] .source-word--reading{background:#d4a84b!important;color:#1a0f05!important;box-shadow:0 0 0 2px #d4a84b,0 0 10px rgba(212,168,75,.5)}
  .options-panel{border-radius:var(--radius-card);background:var(--dialog-surface-background,var(--card));border-color:var(--dialog-surface-border,var(--border));box-shadow:var(--dialog-surface-shadow,var(--shadow-xl))}
  .options-panel>.panel-heading{background:var(--dialog-surface-background,var(--card));border-radius:var(--radius-control);padding-inline:var(--radius-sm)}

  .writing-actions{display:flex;align-items:center;justify-content:flex-end;gap:inherit;min-width:0}
  .source-tools-trigger,.mobile-account-actions,.mobile-review-label{display:none}
  .source-tools,.editor-tools{display:flex;align-items:center;flex-wrap:wrap;gap:var(--radius-sm);padding:0 var(--space-page) var(--radius-sm);flex-shrink:0}
  .copy-writing .source-heading .icon-button{min-width:var(--touch-target-size);min-height:var(--touch-target-size)}
  .source-heading .block-nav .reference-counter{min-width:56px;padding-inline:4px;font-size:var(--font-size-label);font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;text-align:center}
  .copy-writing .source-heading .source-toc-trigger{display:inline-flex;align-items:center;justify-content:center;gap:4px;flex-shrink:0;min-width:44px;min-height:44px;padding:0 var(--radius-sm);border:1px solid var(--border);border-radius:var(--radius-control);background:var(--gold-light);color:var(--brown);font:600 var(--font-size-label) var(--font-app);white-space:nowrap}
  .source-heading button,.editor-pages button{color:var(--text)}
  .source-tools .source-toggle{color:var(--copy-paper-ink)}
  .copy-reference-toc-dialog{box-sizing:border-box;position:fixed;inset:auto 0 0;margin:0 auto;width:min(100%,560px);max-width:100%;max-height:80vh;max-height:80dvh;padding:var(--space-page);padding-bottom:calc(var(--space-page) + env(safe-area-inset-bottom));border:1px solid var(--border);border-radius:var(--radius-card) var(--radius-card) 0 0;background:var(--card);color:var(--text);font-family:var(--font-app);box-shadow:var(--shadow);overflow:auto}
  .copy-reference-toc-dialog::backdrop{background:var(--practice-dialog-backdrop)}
  .copy-reference-toc-heading{display:flex;align-items:center;justify-content:space-between;gap:var(--space-page);position:sticky;top:calc(-1 * var(--space-page));background:var(--card)}
  .copy-reference-toc-heading h2{font-size:var(--font-size-section-title)}
  .copy-reference-toc-dialog button{min-width:44px;min-height:44px;padding:calc(var(--space-page)/2);border:1px solid var(--border);border-radius:var(--radius-control);background:var(--bg);color:var(--text);font:inherit;cursor:pointer}
  .copy-reference-toc-dialog nav{display:grid;gap:calc(var(--space-page)/2)}
  .copy-reference-toc-dialog nav button{text-align:left;overflow-wrap:anywhere}
  .copy-reference-toc-dialog nav button > span{font-weight:700}
  .copy-reference-toc-dialog nav button.current{background:var(--gold-light);border-color:var(--gold)}
  .copy-reference-toc-dialog small{display:flex;align-items:center;gap:4px;color:var(--text2);margin-top:calc(var(--space-page)/4)}
  .copy-reference-toc-dialog button:disabled{opacity:.6;cursor:wait}
  .copy-mismatch-hint{display:inline-flex;align-items:center;gap:4px;padding:4px var(--space-page);font-size:var(--font-size-meta);color:var(--danger-text);font-weight:600}
  .copy-review{position:fixed;inset:0;margin:auto;height:fit-content;width:min(calc(100% - var(--space-page) * 2), 32rem);max-height:70vh;max-height:min(70dvh, calc(var(--copy-viewport-height, 100dvh) - var(--space-page) * 2), 38rem);box-sizing:border-box;padding:0;overflow:hidden;background:color-mix(in srgb,var(--card) 96%,transparent);color:var(--text);border:1px solid var(--border);border-radius:var(--radius-card);box-shadow:var(--shadow-xl)}
  .copy-review[open]{display:flex;flex-direction:column}
  .copy-review::backdrop{background:var(--practice-dialog-backdrop);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
  .copy-review-header,.copy-review-footer{display:flex;align-items:center;gap:var(--radius-sm);padding:var(--space-page);flex-shrink:0}
  .copy-review-header{flex-wrap:wrap;justify-content:space-between;border-bottom:1px solid var(--border)}
  .copy-review-header h2{font-size:var(--font-size-card-title)}
  .copy-review-header p{flex-basis:100%;color:var(--text2)}
  .copy-review-body{min-height:0;padding:var(--space-page);overflow:auto;overscroll-behavior:contain;scrollbar-gutter:auto}
  .copy-review-body :global(.review-complete-mark){color:var(--gold);margin-bottom:var(--radius-sm)}
  .copy-review-list button>span:first-child{color:var(--danger-text);font-variant-numeric:tabular-nums}
  .copy-review-list{list-style:none;padding:0;margin:0;display:grid;gap:var(--radius-sm)}
  .copy-review-list button{width:100%;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:var(--radius-sm);text-align:start;overflow-wrap:anywhere}
  .copy-review-footer{border-top:1px solid var(--border);justify-content:flex-end;flex-wrap:wrap}
  @media(min-width:701px){
    .copy-writing{padding-left:max(var(--space-page), calc((100vw - 1440px) / 2), env(safe-area-inset-left, 0px));padding-right:max(var(--space-page), calc((100vw - 1440px) / 2), env(safe-area-inset-right, 0px))}
    .writing-grid:not(.source-hidden){grid-template-columns:minmax(0, 46fr) minmax(0,54fr);gap:calc(var(--space-page) * 1.5)}
    .writing-bar{display:grid;grid-template-columns:minmax(min(36%,16rem),1fr) minmax(0,2fr) minmax(min(36%,16rem),1fr)}
    .writing-bar>.icon-button{justify-self:start}
    .compact-editor-display{display:flex}
    .compact-editor-display .compact-select-btn{max-width:10rem}
    .editor-tools{justify-content:flex-start}
    .writing-title h1{text-align:center;text-transform:uppercase}
    .writing-title p{text-align:center;display:block}
  }
  @media(max-width:700px){
    .copy-writing:has(.writing-grid) .save-status:not(.error),.desktop-review-label{display:none}
    .mobile-review-label{display:inline-flex}
    .copy-writing .writing-bar{display:flex;gap:var(--radius-sm)}
    .copy-writing .writing-bar .icon-button{min-width:var(--touch-target-size);min-height:var(--touch-target-size)}
    .copy-writing .writing-title{text-align:center}
    .copy-writing .writing-title h1{font-size:var(--font-size-card-title);text-transform:uppercase}
    .copy-writing .writing-title p{display:block;font-size:var(--font-size-meta)}
    .copy-writing .writing-actions{gap:var(--radius-sm)}
    .copy-writing .writing-actions .fullscreen-button{display:none}
    .copy-review-footer button{flex:1 1 auto}
    .mobile-account-actions{display:flex;flex-wrap:wrap;gap:var(--radius-sm);padding-block:var(--radius-sm)}
    .copy-writing .mobile-account-actions .save-button{max-width:none}
    .copy-writing .source-heading{padding-inline:calc(var(--radius-sm) * .75);gap:calc(var(--radius-sm) / 3);justify-content:space-between}
    .copy-writing .source-heading h2{margin-inline-end:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:var(--font-size-meta)}
    .copy-writing .source-heading .block-nav{margin-inline-start:auto;border:1px solid var(--copy-paper-rule);border-radius:var(--radius-control)}
    .copy-writing .source-heading button{background:transparent;color:var(--copy-paper-ink);border-color:transparent}
    .copy-writing .source-heading .block-nav .reference-counter{padding-inline:4px}
    .copy-writing .source-tools.tools-open{align-items:center;border-top:1px solid var(--copy-paper-rule);padding-top:var(--radius-sm)}
    .copy-writing .source-tools .source-toggle{margin-inline-start:auto}
    .copy-writing .source-heading .block-nav{display:flex;gap:0}
    .copy-writing .source-heading .block-nav .reference-counter{padding-inline:2px}
    .copy-writing .source-heading .icon-button{padding:0}
    .copy-writing .source-heading h2{min-width:0;overflow-wrap:anywhere}
    .source-heading .source-tools-trigger{display:inline-flex;align-items:center;justify-content:center;gap:var(--radius-sm)}
    .copy-writing .source-tools:not(.tools-open){display:none}
    .copy-writing .source-tools.tools-open,.copy-writing .editor-tools.tools-open{display:flex;padding:0 var(--radius-sm) var(--radius-sm);gap:4px;justify-content:flex-start;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
    .copy-writing .editor-tools.tools-open{padding:0;border:0;width:100%;align-items:center}
    .copy-writing .editor-tools .compact-editor-display{flex:0 0 auto}
    .copy-writing .editor-tools .editor-pages{gap:calc(var(--radius-sm) / 2)}
    .copy-writing .source-tools .source-font-controls{display:flex}
    .source-tools .sample-speech{font-size:var(--font-size-meta);padding-inline:var(--radius-sm)}
    .copy-writing .source-panel{flex-shrink:0;max-height:50%}
    .copy-writing .source-panel:has(.tools-open){max-height:60%}
    .copy-writing .source{max-height:25dvh;padding-inline:var(--radius-sm)}
    .copy-writing.keyboard-open .source-panel{flex-basis:auto;max-height:40%}
    .copy-writing.keyboard-open .source-panel:has(.tools-open){max-height:55%}
    .copy-writing.keyboard-open .source{max-height:64px}
    .copy-writing .options-panel{top:var(--app-safe-top,env(safe-area-inset-top,0px))}
  }
  @media(max-width:360px){
    .copy-writing .source-heading h2{position:static;width:auto;height:auto;clip-path:none;flex-shrink:1}
    .copy-writing .source-heading .block-nav{margin-inline:auto}
    .copy-writing .editor-pages output{min-width:26px}
  }
  .copy-writing .top-save-button{display:inline-flex;align-items:center;justify-content:center;gap:calc(var(--radius-sm) / 2);min-height:var(--touch-target-size);min-width:calc(var(--touch-target-size) + var(--space-page));font-size:var(--font-size-label);padding-inline:var(--radius-sm);white-space:nowrap}
  .writing-title p{text-transform:uppercase}
  .copy-chapter-location{flex-shrink:0;margin:0;text-align:center;font-size:var(--font-size-meta);color:var(--text2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .copy-save-dialog{width:min(var(--dialog-compact-width),calc(100% - var(--space-page) * 2));max-height:calc(100dvh - var(--space-page) * 2 - env(safe-area-inset-top) - env(safe-area-inset-bottom));margin:auto;padding:var(--space-page);overflow:auto;border:1px solid var(--border);border-radius:var(--radius-card);background:var(--card);color:var(--text);box-shadow:var(--shadow-xl);font-family:var(--font-app)}
  .copy-save-dialog::backdrop{background:var(--practice-dialog-backdrop)}
  .copy-save-dialog-header{display:flex;align-items:flex-start;justify-content:space-between;gap:var(--dialog-action-gap)}
  .copy-save-dialog h2{margin:0;padding-top:8px;font-size:var(--font-size-dialog-title)}
  .copy-save-dialog-close{margin:-6px -6px 0 0;min-width:var(--touch-target-size);min-height:var(--touch-target-size);border-color:transparent;background:transparent;color:var(--text2)}
  .copy-save-dialog p{margin:var(--dialog-action-space) 0;font-size:var(--font-size-body);color:var(--text2)}
  .copy-save-dialog-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:var(--dialog-action-gap)}
  .copy-save-dialog-actions button{flex:1 1 0;min-width:var(--touch-target-size);min-height:var(--touch-target-size);padding:calc(var(--dialog-action-space) / 2) var(--dialog-action-space);border:1px solid var(--border);border-radius:var(--radius-control);background:var(--bg2);color:var(--text);font-family:var(--font-app);font-size:var(--font-size-label)}
  .copy-save-dialog-actions button.primary{background:var(--gold);border-color:var(--gold);color:var(--on-gold)}
  .copy-save-feedback--error h2{color:var(--danger-text)}

  /* === Refined scientific & compact layout (approved 2026-11-28) === */
  .choose-header{text-align:center}
  .choose-header p{margin-inline:auto;text-align:center}
  .stepper{max-width:520px;margin:18px auto 20px;gap:10px}
  .stepper li{justify-content:center;font-size:var(--font-size-label);font-weight:600}
  .selection-section{background:var(--card);border:1px solid var(--border);border-radius:var(--radius-card);padding:20px;box-shadow:var(--shadow-sm)}
  .books{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0 18px}
  .books button{display:grid;grid-template-columns:28px minmax(0,1fr);align-items:start;min-height:82px;padding:14px 36px 14px 14px;gap:3px 12px;border-width:1.5px;border-radius:var(--radius-control);background:var(--bg);box-shadow:none}
  .books button.active{border-color:var(--gold);background:var(--gold-light);box-shadow:var(--shadow-sm)}
  .books .book-number{grid-row:1 / 3;display:grid;place-items:center;width:28px;height:28px;border-radius:var(--radius-sm);background:var(--bg3);color:var(--brown);font-weight:700;flex-shrink:0;margin-top:2px}
  .books small{grid-column:2}
  .books button.active .book-number{background:var(--gold);color:var(--on-gold)}
  .books strong{font-size:var(--font-size-card-title);line-height:1.45;text-transform:uppercase}
  .chapter-choice-card{background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius-control);padding:14px;display:grid;gap:10px}
  .chapter-choice select{background:var(--card);border-radius:var(--radius)}
  .chapter-choice-card .selection-progress{margin-top:2px;display:grid;gap:6px}
  .chapter-choice-card .progress-row{padding:8px 12px;min-height:44px;border-radius:var(--radius);background:var(--card);border-color:var(--border2)}
  .chapter-choice-card .progress-row span{text-transform:uppercase;font-size:var(--font-size-label);color:var(--text2)}
  .chapter-choice-card .progress-row strong{font-size:var(--font-size-card-title);color:var(--brown)}
  .progress-rail{height:4px;border-radius:var(--radius-pill);background:var(--border2);overflow:hidden}
  .progress-rail>span{display:block;height:100%;background:var(--gold);border-radius:var(--radius-pill);transition:width var(--motion-fast) var(--ease-standard)}
  .chapter-choice-card .resume-note{margin-top:0;font-size:var(--font-size-label);font-weight:600}
  .start-copying{margin:16px 0 8px;border-radius:var(--radius-control)}
  .notice{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:14px;padding:12px 16px;border-radius:var(--radius-control);background:var(--bg2);border:1px solid var(--border)}
  .notice-body{flex:1;min-width:0}
  .notice h2{font-size:var(--font-size-label);text-align:left;margin-bottom:4px;color:var(--brown)}
  .notice p{font-size:var(--font-size-meta);line-height:1.5;text-align:left}
  .notice button{margin-top:0;flex-shrink:0;background:var(--card);font-size:var(--font-size-label);font-weight:600}

  .copy-writing .writing-bar{padding:6px 0;border-bottom:1px solid var(--border2)}
  .copy-writing .save-status{padding:4px 0 2px}
  .copy-writing .copy-chapter-location{padding:2px 0 4px}
  .copy-writing .chapter-progress{margin:0 0 10px;height:3px}
  .copy-writing .source-panel,.copy-writing .editor-panel{box-shadow:var(--shadow-sm);border-color:var(--border)}
  .copy-writing .source-heading,.copy-writing .editor-heading,.copy-writing .source-tools,.copy-writing .editor-tools{background:var(--bg2)}
  .copy-writing .source-heading,.copy-writing .editor-heading{border-bottom:1px solid var(--border2)}
  .copy-writing .source-tools,.copy-writing .editor-tools{padding-top:var(--radius-sm);border-bottom:1px solid var(--border2)}
  .copy-writing .review-actions{background:var(--bg2);border-top:1px solid var(--border2)}
  .copy-writing .source-heading .block-nav{background:var(--card);border:1px solid var(--border);border-radius:var(--radius)}

  @media(max-width:700px){
    .selection-section{padding:14px}
    .books{grid-template-columns:1fr;gap:8px;margin:12px 0 14px}
    .books button{min-height:72px;padding:12px 34px 12px 12px;display:grid;grid-template-columns:28px 1fr;gap:4px 10px}
    .books strong{font-size:var(--font-size-card-title)}
    .notice{flex-direction:column;align-items:stretch;gap:8px}
    .notice button{align-self:flex-end}
    .copy-writing .writing-bar{padding:4px 0}
    .copy-writing .chapter-progress{margin:0 0 6px}
    .copy-writing .source-tools:not(.tools-open),.copy-writing .editor-tools:not(.tools-open){border-bottom:0}
  }

  .mode-selection{max-width:900px;margin-inline:auto}
  .mode-selection fieldset{border:0;padding:0;margin:var(--space-page) 0}
  .mode-selection legend{padding:0 0 var(--radius);color:var(--text2)}
  .copy-mode-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-page)}
  .copy-mode-choice{display:flex;align-items:flex-start;gap:var(--radius);padding:var(--space-page);background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);min-height:44px}
  .copy-mode-choice:has(input:checked){border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold)}
  .copy-mode-choice input{accent-color:var(--gold);width:20px;height:20px;flex-shrink:0;margin-top:3px}
  .copy-mode-choice>span,.copy-mode-choice>span>span{display:block}
  .copy-mode-choice strong{display:block;margin-bottom:var(--radius);color:var(--text);font-size:var(--font-size-card-title)}
  .copy-mode-choice>span>span{color:var(--text2);line-height:1.6}
  .copy-session-actions{display:flex;align-items:center;justify-content:space-between;gap:var(--radius);flex-shrink:0;padding:var(--radius-sm) 0;border-bottom:1px solid var(--border)}
  .copy-session-actions>span{font-size:var(--font-size-meta);color:var(--text2)}
  .copy-session-actions button{min-height:44px;padding:var(--radius-sm) var(--radius);border:1px solid var(--border);border-radius:var(--radius);color:var(--text);background:var(--bg2);font-weight:600}
  .ended-copying{text-align:center}
  @media(max-width:700px){.copy-mode-options{grid-template-columns:1fr}}

  /* Chất liệu pha lê đã duyệt; giữ nguyên giấy, vùng gõ và trạng thái của nút. */
  button,.book-run-actions a,
  :global(body:has(.copy-page) .app-dialog-actions button){
    background-image:linear-gradient(145deg,var(--glass-button-edge),transparent 55%);
    box-shadow:var(--glass-button-shadow);
    transition:box-shadow var(--motion-press) var(--ease-standard),border-color var(--motion-press) var(--ease-standard);
  }
  button:active:not(:disabled),.book-run-actions a:active,
  :global(body:has(.copy-page) .app-dialog-actions button:active:not(:disabled)){
    box-shadow:var(--glass-button-pressed-shadow);
  }
  button:disabled{box-shadow:inset 0 1px 0 var(--glass-button-edge)}
  .copy-mode-choice{background-image:linear-gradient(145deg,var(--glass-button-edge),transparent 60%);box-shadow:var(--glass-button-shadow)}
  .copy-mode-choice:has(input:checked){box-shadow:inset 0 0 0 1px var(--gold),var(--glass-button-shadow)}
  .copy-save-dialog,.copy-review,.copy-reference-toc-dialog,.bottom-sheet-dialog,.options-panel{
    background-color:var(--dialog-surface-background,var(--card));
    background-image:linear-gradient(145deg,color-mix(in srgb,var(--glass-button-edge) 55%,transparent),transparent 55%);
    border-color:var(--dialog-surface-border,var(--border));
    box-shadow:var(--dialog-surface-shadow,var(--shadow-xl));
  }
  .copy-save-dialog::backdrop,.copy-reference-toc-dialog::backdrop,.bottom-sheet-dialog::backdrop{
    backdrop-filter:blur(calc(var(--radius-sm) - 2px));
    -webkit-backdrop-filter:blur(calc(var(--radius-sm) - 2px));
  }
  .copy-save-dialog h2{padding-top:0;text-align:center;line-height:1.5}
  .copy-save-dialog-header h2{flex:1}
  .copy-save-actions,.copy-save-dialog-actions,
  :global(body:has(.copy-page) .app-dialog-actions){
    display:grid;
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:var(--radius);
    align-items:stretch;
    margin-top:var(--space-page);
  }
  .copy-save-actions>button,.copy-save-dialog-actions>button,
  :global(body:has(.copy-page) .app-dialog-actions>button){
    display:flex;
    align-items:center;
    justify-content:center;
    box-sizing:border-box;
    width:100%;
    min-width:var(--touch-target-size);
    min-height:calc(var(--touch-target-size) + var(--radius));
    height:100%;
    padding:var(--radius) var(--radius-sm);
    border-radius:var(--radius-control);
    font-size:var(--font-size-label);
    font-weight:600;
    white-space:normal;
    overflow-wrap:anywhere;
    text-align:center;
  }
  .copy-save-actions>button:only-child,.copy-save-dialog-actions>button:only-child,
  :global(body:has(.copy-page) .app-dialog-actions>button:only-child){grid-column:1/-1}
  .normal-copy-action-buttons,.normal-copy-reference-buttons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--radius-sm)}
  .normal-copy-reference-buttons{margin-top:var(--radius-sm)}
  .normal-copy-action-buttons>button,.normal-copy-reference-buttons>button{display:flex;align-items:center;justify-content:center;gap:var(--radius-sm);min-width:var(--touch-target-size);min-height:var(--touch-target-size);padding:var(--radius-sm);font-size:var(--font-size-label)}
  .normal-copy-reference-buttons>button:last-child{grid-column:1/-1}
  @media(max-width:700px){
    /* Chữ thường: dành chỗ cho bản chép khi bàn phím mở, không đổi giấy/chữ đã gõ. */
    .copy-writing.normal-keyboard .writing-bar{min-height:calc(var(--touch-target-size) + var(--radius-xs) * 2);padding-block:var(--radius-xs);margin-bottom:var(--radius-sm);gap:var(--radius-sm)}
    .copy-writing.normal-keyboard .writing-bar .icon-button{width:var(--touch-target-size);height:var(--touch-target-size);padding:0}
    .copy-writing.normal-keyboard .writing-title h1{font-size:var(--font-size-label);line-height:1.3;margin:0}
    .copy-writing.normal-keyboard .writing-title .normal-keyboard-context{display:flex;align-items:center;justify-content:center;gap:calc(var(--radius-sm) / 2);font-size:var(--font-size-meta);line-height:1.3;margin:0}
    .normal-keyboard-context .normal-keyboard-book{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .normal-keyboard-context .normal-keyboard-section{flex-shrink:0}
    .copy-writing.normal-keyboard .copy-session-actions,.copy-writing.normal-keyboard .copy-chapter-location,.copy-writing.normal-keyboard .chapter-progress,.copy-writing.normal-keyboard .review-actions,.copy-writing.normal-keyboard .source-tools,.copy-writing.normal-keyboard .source-tools-trigger{display:none}
    .copy-writing.normal-keyboard .writing-grid{gap:var(--radius-sm)}
    .copy-writing.normal-keyboard .source-panel,.copy-writing.normal-keyboard .source-panel:has(.tools-open){flex:0 0 auto;max-height:none}
    .copy-writing.normal-keyboard .source-heading{height:var(--touch-target-size);min-height:var(--touch-target-size);flex-shrink:0;padding-block:0}
    .copy-writing.normal-keyboard .editor-heading{height:auto;min-height:calc(var(--touch-target-size) + 6px);flex-shrink:0;padding:3px 8px}
    .copy-writing.normal-keyboard .source{flex:0 1 auto;min-height:0;max-height:calc(var(--touch-target-size) + var(--radius-sm) * 2);padding:0 var(--radius-sm);line-height:1.4}
    .copy-writing.normal-keyboard.normal-keyboard-short .editor-heading{display:none}
    .copy-writing.normal-keyboard.normal-keyboard-short .source{max-height:1.4em}
    .copy-writing.normal-keyboard.normal-keyboard-tiny .source-heading{display:none}
    .copy-writing.normal-keyboard.normal-keyboard-tiny .source{max-height:calc(var(--touch-target-size) + var(--radius-sm) * 2)}
    .copy-writing.normal-keyboard.normal-keyboard-tiny .source-hidden .source-panel{display:none}
  }
  @media(prefers-reduced-motion:reduce){
    button,.book-run-actions a,:global(body:has(.copy-page) .app-dialog-actions button){transition:none}
  }
  @media(prefers-reduced-transparency:reduce){
    .copy-save-dialog,.copy-review,.copy-reference-toc-dialog,.bottom-sheet-dialog,.options-panel{
      background:var(--card);
      backdrop-filter:none;
      -webkit-backdrop-filter:none;
    }
    .copy-save-dialog::backdrop,.copy-reference-toc-dialog::backdrop,.bottom-sheet-dialog::backdrop{backdrop-filter:none;-webkit-backdrop-filter:none}
  }
</style>
