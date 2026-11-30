import { beginScriptureCopying, chooseCopyReference, deferStartupNotification, openCopyReferenceToc } from './runtime-helpers';
import { test, expect, type Locator, type Page } from '@playwright/test';
import book from '../../src/lib/data/scripture-copying/dia-tang.json' with { type: 'json' };
import { normalizeCopyText } from '../../src/lib/domain/practice/scripture-copying';
import { copySourceLayoutLines, copySourceText } from '../../src/lib/domain/practice/copying-formatting';
import { copyingSentences } from '../../src/lib/domain/practice/copying-follow';
import { cleanVietnameseTextForSpeech } from '../../src/lib/components/reader/vietnamese-speech-normalizer';
import type { CopyDraft } from '../../src/lib/browser/scripture-copying-workspace';
import type { CopyBookRunManifest } from '../../src/lib/browser/scripture-copying-book-runs';
test.beforeEach(async ({ page }) => {
  await deferStartupNotification(page);
  page.on('dialog', dialog => dialog.accept());
  // Các bài hồi quy cũ giữ nháp local khi quay lại; hành vi xác nhận được kiểm tra riêng.
  await page.addLocatorHandler(page.getByRole('dialog', { name: /^(Lưu bản chép trước khi rời\?|Save your copy before leaving\?)$/ }), dialog =>
    dialog.getByRole('button', { name: /^(Rời không lưu|Leave without saving)$/ }).click());
});

async function acceptAppConfirm(page: Page, message: string) {
  const dialog = page.locator('dialog[data-app-message]');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(message);
  await dialog.getByRole('button', { name: 'Đồng ý', exact: true }).click();
}

async function storedCopyText(page: Page, block: number) {
  return page.evaluate(block => new Promise<string>((resolve, reject) => {
    const request = indexedDB.open('tutam-scripture-copying-v1');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result, transaction = db.transaction('drafts');
      const read = transaction.objectStore('drafts').getAll();
      transaction.oncomplete = () => { resolve(read.result.find(row => row.sutraId === 'dia-tang' && row.chapter === 1)?.texts[block] ?? ''); db.close(); };
      transaction.onerror = () => { reject(transaction.error); db.close(); };
    };
  }), block);
}

async function storedCopyDraft(page: Page, chapter = 1) {
  return page.evaluate(({ id, version, chapter }) => new Promise<CopyDraft>((resolve, reject) => {
    const request = indexedDB.open('tutam-scripture-copying-v1');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result, transaction = db.transaction('drafts');
      const read = transaction.objectStore('drafts').get(`tt_copy_v1:guest:${id}:${version}:${chapter}`);
      transaction.oncomplete = () => { resolve(read.result); db.close(); };
      transaction.onerror = () => { reject(transaction.error); db.close(); };
    };
  }), { id: book.id, version: book.version, chapter });
}

type StoredCopyBookRun = { manifest: CopyBookRunManifest; drafts: CopyDraft[]; archives: CopyDraft[] };
async function storedCopyBookRun(page: Page, scope = 'guest') {
  return page.evaluate(({ id, version, chapters, scope }) => new Promise<StoredCopyBookRun>((resolve, reject) => {
    const request = indexedDB.open('tutam-scripture-copying-v1');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result, transaction = db.transaction('drafts');
      const store = transaction.objectStore('drafts'), keys = store.getAllKeys(), records = store.getAll();
      transaction.oncomplete = () => {
        db.close();
        const values = new Map(keys.result.map((key, index) => [String(key), records.result[index]]));
        const owner = encodeURIComponent(scope);
        // Existing owners: copyBookRunKey and copyDraftKey; this transaction only reads their persisted records.
        const manifest = values.get(`tt_copy_book_v1:${owner}:${id}:${version}`) as CopyBookRunManifest | undefined;
        if (!manifest) { reject(new Error('copy_book_manifest_missing')); return; }
        const chapterKeys = chapters.map(number => `tt_copy_v1:${owner}:${id}:${version}:${number}`);
        const drafts = chapterKeys.map(key => values.get(key) as CopyDraft | undefined);
        const previous = manifest.previousRuns[0];
        const archives = previous ? chapterKeys.map((key, index) => values.get(`${key}:run:${previous.chapterRunIds[index]}`) as CopyDraft | undefined) : [];
        if (drafts.some(value => !value) || archives.some(value => !value)) {
          reject(new Error('copy_book_records_missing')); return;
        }
        resolve({ manifest, drafts: drafts as CopyDraft[], archives: archives as CopyDraft[] });
      };
      transaction.onerror = () => { reject(transaction.error); db.close(); };
    };
  }), { id: book.id, version: book.version, chapters: book.chapters.map(chapter => chapter.number), scope });
}

async function expectSecondCopyBookRun(page: Page, first: StoredCopyBookRun, scope = 'guest') {
  await expect.poll(async () => (await storedCopyBookRun(page, scope)).manifest.runId).not.toBe(first.manifest.runId);
  const second = await storedCopyBookRun(page, scope);
  expect(first.manifest.previousRuns).toHaveLength(0);
  expect(second.manifest.previousRuns).toEqual([{ runId: first.manifest.runId, chapterRunIds: first.drafts.map(draft => draft.runId) }]);
  expect(second.drafts).toHaveLength(book.chapters.length);
  second.drafts.forEach((draft, index) => {
    expect(draft).toMatchObject({ runId: second.manifest.runId, bookRunId: second.manifest.runId,
      practiceRunId: second.manifest.runId, sutraId: book.id, sourceVersion: book.version,
      chapter: book.chapters[index].number, texts: book.chapters[index].blocks.map(() => ''),
      savedTexts: book.chapters[index].blocks.map(() => ''), revision: 0, savedAt: null, pending: null, block: 0 });
    expect(draft.previousRuns).toContain(first.drafts[index].runId);
  });
  expect(second.archives).toEqual(first.drafts);
  return second;
}

async function withPassageSelector(page: Page, action: (select: Locator) => Promise<void>) {
  const options = page.locator('#copy-options');
  const alreadyOpen = await options.isVisible();
  const editor = page.locator('#copy-text');
  const restoreFocus = await editor.evaluate(node => node === document.activeElement);
  if (!alreadyOpen) await page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true }).click();
  const select = options.locator('#mobile-copy-block');
  await expect(select).toBeVisible();
  await expect(select).toBeEnabled();
  try { await action(select); }
  finally {
    if (!alreadyOpen) {
      await options.getByRole('button', { name: 'Đóng tùy chọn', exact: true }).click();
      await expect(options).toHaveCount(0);
      if (restoreFocus) await editor.focus();
    }
  }
}

async function selectPassage(page: Page, block: number) {
  await withPassageSelector(page, async select => {
    await select.selectOption(String(block));
    await expect(select).toHaveValue(String(block));
    await expect(select.locator('option:checked')).toContainText(new RegExp(`^${block + 1}\\s*/`));
  });
  await expect.poll(async () => (await storedCopyDraft(page)).block).toBe(block);
}

async function expectStoredBlock(page: Page, block: number, chapter = 1) {
  await expect.poll(async () => (await storedCopyDraft(page, chapter)).block).toBe(block);
}

test('leaving and reopening during composition does not leave passage navigation locked', async ({ page }) => {
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  const editor = page.locator('#copy-text');
  await editor.dispatchEvent('compositionstart');
  await page.getByRole('button', { name: 'Đổi kinh hoặc phẩm', exact: true }).click();
  await expect(editor).toHaveCount(0);
  await beginScriptureCopying(page);
  await selectPassage(page, 1);
});

test('passage select keeps the requested value through input and change events', async ({ page }, testInfo) => {
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  await withPassageSelector(page, async select => {
    await expect(select).toHaveValue('0');
    await select.evaluate(node => {
      const events: Record<string, unknown>[] = [];
      Object.assign(window, { __copySelectDiagnostic: events });
      const record = (phase: string) => (event: Event) => {
        if (event.target !== node) return;
        const target = node as HTMLSelectElement & { __value?: unknown };
        events.push({ type: event.type, phase, value: target.value, index: target.selectedIndex,
          modelValue: target.__value, source: document.getElementById('copy-source-title')?.textContent });
      };
      for (const type of ['input', 'change']) {
        document.addEventListener(type, record('capture'), true);
        window.addEventListener(type, record('bubble'));
      }
    });
    try {
      await select.selectOption({ value: '1' });
      await expect(select).toHaveValue('1');
      await expect(select.locator('option:checked')).toContainText(/^2\s*\//u);
    } finally {
      const diagnostic = await page.evaluate(() => ({
        events: (window as Window & { __copySelectDiagnostic?: unknown[] }).__copySelectDiagnostic,
        finalValue: (document.getElementById('mobile-copy-block') as HTMLSelectElement | null)?.value,
        source: document.getElementById('copy-source-title')?.textContent,
      }));
      await testInfo.attach('passage-select-events.json', { body: JSON.stringify(diagnostic, null, 2), contentType: 'application/json' });
    }
  });
  await expectStoredBlock(page, 1);
});

test('the fifteen reference entries open actual chapter drafts without changing their stored contents', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => { if (new URL(request.url()).pathname === '/api/practice/copying') requests.push(request.method()); });
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  const editor = page.locator('#copy-text');
  const typed = 'Bản chép đang dở'.normalize('NFD');
  await editor.pressSequentially(typed);
  await expect.poll(() => storedCopyText(page, 0)).toBe(typed);
  const before = await storedCopyDraft(page);
  const runBefore = await storedCopyBookRun(page, 'guest');
  const reference = page.locator('.reference-counter');
  const source = page.locator('#copy-source-text');
  const toc = await openCopyReferenceToc(page);
  const entries = toc.getByRole('navigation', { name: 'Mục lục kinh mẫu', exact: true }).getByRole('button');
  await expect(entries).toHaveCount(15);
  await expect(entries.nth(1).locator('span')).toContainText(`2. ${book.chapters[0].title}`);
  // The first chapter starts inside block 19; its fresh cursor is still in the opening.
  await chooseCopyReference(page, 1, 0);
  await expectStoredBlock(page, 19);
  await expect(editor).toHaveText('');
  expect(await storedCopyDraft(page)).toEqual({ ...before, block: 19 });
  await expect(source).toContainText('TỊNH KHẨU NGHIỆP CHƠN NGÔN');
  await selectPassage(page, 20);
  await expect(reference).toHaveText('Phẩm 2/15');
  await expect(source).toContainText('Còn Thánh nữ Bà La Môn đó, nay là Địa Tạng Bồ Tát vậy');
  await expect(editor).toHaveText('');
  expect(await storedCopyDraft(page)).toEqual({ ...before, block: 20 });
  const closingToc = await openCopyReferenceToc(page);
  await expect(closingToc.getByRole('navigation').getByRole('button').nth(14).locator('span'))
    .toHaveText('15. PHÁT NGUYỆN & HỒI HƯỚNG');
  await chooseCopyReference(page, 14, 13);
  await expectStoredBlock(page, 9, 13);
  await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[12].title);
  await expect(editor).toHaveText('');
  expect(await storedCopyDraft(page, 13)).toEqual({ ...runBefore.drafts[12], block: 9 });
  // Move the real chapter-13 cursor beyond its shared closing cut to read the full closing.
  await withPassageSelector(page, async select => { await select.selectOption('10'); });
  await expectStoredBlock(page, 10, 13);
  await expect(reference).toHaveText('Phẩm 15/15');
  await expect(source).toContainText('Liên Trì Hải Hội Phật');
  await page.getByRole('button', { name: 'Đoạn trước', exact: true }).click();
  await expect(reference).toHaveText('Phẩm 14/15');
  await expectStoredBlock(page, 0, 13);
  await page.getByRole('button', { name: 'Đoạn sau', exact: true }).click();
  await expect(reference).toHaveText('Phẩm 14/15');
  await expectStoredBlock(page, 9, 13);
  await expect(editor).toHaveText('');
  expect(await storedCopyDraft(page)).toEqual({ ...before, block: 20 });
  await chooseCopyReference(page, 0);
  await expectStoredBlock(page, 0);
  await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[0].title);
  await expect(editor).toHaveText(typed);
  await expect(source).toContainText('TỊNH KHẨU NGHIỆP CHƠN NGÔN');
  expect(await storedCopyDraft(page)).toEqual(before);
  const runAfter = await storedCopyBookRun(page, 'guest');
  expect(runAfter.manifest).toEqual(runBefore.manifest);
  expect(runAfter.archives).toEqual(runBefore.archives);
  expect(runAfter.drafts.map(({ block, ...data }) => data))
    .toEqual(runBefore.drafts.map(({ block, ...data }) => data));
  expect(requests).toEqual([]);
});

for (const form of ['NFC', 'NFD'] as const) {
  test(`undo does not restore the previous passage after an equal blank transition (${form})`, async ({ page }) => {
    const writes: string[] = [];
    page.on('request', request => { if (request.method() !== 'GET' && new URL(request.url()).pathname === '/api/practice/copying') writes.push(request.method()); });
    await page.goto('/tu-tap/chep-kinh');
    await beginScriptureCopying(page);
    const editor = page.locator('#copy-text');
    await editor.pressSequentially('Nam mô Địa Tạng'.normalize(form));
    await editor.press('ControlOrMeta+A');
    await editor.press('Backspace');
    await expect(editor).toHaveText('');
    await selectPassage(page, 1);
    await editor.click();
    await editor.press('ControlOrMeta+Z');
    await expect(editor).toHaveText('');
    await selectPassage(page, 0);
    await expect(editor).toHaveText('');
    await page.reload();
    await beginScriptureCopying(page);
    await expect(editor).toHaveText('');
    expect(writes).toEqual([]);
  });
}

declare global {
  interface Window {
    __copyingSpoken: SpeechSynthesisUtterance[];
    __copyingBlockAck: { held: boolean; released: boolean; delayedWrites: number; release(): boolean };
  }
}

async function mockCopyingSpeech(page: Page, locale: 'vi' | 'en' = 'vi') {
  await page.addInitScript(language => {
    localStorage.setItem('tutam_locale', language);
    const spoken: SpeechSynthesisUtterance[] = [];
    Object.assign(window, { __copyingSpoken: spoken });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class {
      constructor(public text: string) {}
    } });
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      cancel() {}, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {},
      getVoices: () => [{ lang: 'vi-VN', name: 'Vietnamese' }, { lang: 'en-US', name: 'English' }],
      speak(utterance: SpeechSynthesisUtterance) {
        if (!utterance.text) return;
        spoken.push(utterance);
        utterance.onstart?.(new Event('start') as SpeechSynthesisEvent);
      },
    } });
  }, locale);
}

test('English copying controls retain Vietnamese speech for the canonical sutra', async ({ page }) => {
  await mockCopyingSpeech(page, 'en');
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  await chooseCopyReference(page, 14, 13);
  await expectStoredBlock(page, 9, 13);
  await expect(page.locator('#copy-text')).toHaveText('');
  await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[12].title);
  await page.locator('.sample-speech').click();
  await expect(page.locator('.reference-counter')).toHaveText('Chapter 14/15');
  await expect.poll(() => page.evaluate(() => window.__copyingSpoken.filter(utterance => utterance.text).map(utterance => utterance.lang))).toEqual(['vi-VN']);
  await expect(page.locator('#copy-source-text')).toHaveAttribute('lang', 'vi');
  await page.locator('.sample-speech').click();
});

test('sample speech stops without replaying when composition prevents passage advancement', async ({ page }) => {
  await mockCopyingSpeech(page);
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  const chunks = await page.locator('#copy-source-text .source-line[data-copy-sentence]')
    .evaluateAll(lines => new Set(lines.map(line => line.getAttribute('data-copy-sentence'))).size);
  expect(chunks).toBeGreaterThan(0);
  await page.locator('#copy-text').dispatchEvent('compositionstart');
  await page.locator('.sample-speech').click();
  for (let index = 0; index < chunks; index++) {
    await expect.poll(() => page.evaluate(() => window.__copyingSpoken.length)).toBe(index + 1);
    await page.evaluate(i => {
      const utterance = window.__copyingSpoken[i];
      utterance.onend?.(new Event('end') as SpeechSynthesisEvent);
    }, index);
  }
  await expect(page.locator('.sample-speech')).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => window.__copyingSpoken.length)).toBe(chunks);
  await expectStoredBlock(page, 0);
  await page.locator('#copy-text').dispatchEvent('compositionend');
});

test('manual passage selection stops speech after an automatic speech advance', async ({ page }) => {
  await mockCopyingSpeech(page);
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  const chunks = await page.locator('#copy-source-text .source-line[data-copy-sentence]')
    .evaluateAll(lines => new Set(lines.map(line => line.getAttribute('data-copy-sentence'))).size);
  await page.locator('.sample-speech').click();
  for (let index = 0; index < chunks; index++) {
    await expect.poll(() => page.evaluate(() => window.__copyingSpoken.length)).toBe(index + 1);
    await page.evaluate(i => {
      const utterance = window.__copyingSpoken[i];
      utterance.onend?.(new Event('end') as SpeechSynthesisEvent);
    }, index);
  }
  await expectStoredBlock(page, 1);
  await expect.poll(() => page.evaluate(() => window.__copyingSpoken.length)).toBe(chunks + 1);
  // Vượt cửa sổ bảo vệ120ms cũ để kiểm tra dependency, không chỉ timer chuyển đoạn.
  await page.waitForTimeout(150);
  await selectPassage(page, 0);
  await expect(page.locator('.sample-speech')).toHaveAttribute('aria-pressed', 'false');
});

async function prepareBookDraft(page: Page, chapter: number, allChapters: boolean, scope = 'guest') {
  await page.evaluate(({ book, chapter, allChapters, scope }) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('tutam-scripture-copying-v1', 1);
    request.onsuccess = () => {
      const db = request.result, tx = db.transaction('drafts', 'readwrite'), store = tx.objectStore('drafts');
      for (const item of book.chapters) {
        const key = `tt_copy_v1:${encodeURIComponent(scope)}:${book.id}:${book.version}:${item.number}`;
        const read = store.get(key);
        read.onsuccess = () => {
          const draft = read.result;
          if (!draft) { tx.abort(); return; }
          if (allChapters || item.number === chapter) draft.texts = item.blocks.map((text: string) => text);
          if (item.number === chapter) { draft.block = item.blocks.length - 1; draft.texts[draft.block] = ''; }
          store.put(draft, key);
        };
      }
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
    request.onerror = () => reject(request.error);
  }), { book, chapter, allChapters, scope });
  await page.reload();
  if (chapter !== 1) await page.locator('#copy-chapter').selectOption({ value: String(chapter) });
  await beginScriptureCopying(page);
}

async function finishLastPassage(page: Page, chapter: number) {
  await page.getByRole('textbox', { name: 'Tự gõ bản chép của bạn', exact: true }).evaluate((element, value) => {
    element.textContent = value;
    element.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
  }, normalizeCopyText(book.chapters[chapter - 1].blocks.at(-1)!));
}

test('finishing a chapter automatically opens the next chapter without crediting a whole book', async ({ page }) => {
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  await prepareBookDraft(page, 1, false);
  await expectStoredBlock(page, book.chapters[0].blocks.length - 1);
  await finishLastPassage(page, 1);
  await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[1].title);
  await expectStoredBlock(page, 0, 2);
  await expect(page.getByRole('textbox', { name: 'Tự gõ bản chép của bạn', exact: true })).toBeFocused();
  await expect(page.getByText('Đã ghi nhận 1 lượt vào Công phu của tôi. Bản chép được giữ nguyên.', { exact: true })).toHaveCount(0);
});

test('the final chapter points back to unfinished chapters instead of awarding a full book', async ({ page }) => {
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  await prepareBookDraft(page, book.chapters.length, false);
  await finishLastPassage(page, book.chapters.length);
  await expect(page.getByText('Đã chép trọn bộ kinh', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Tiếp tục phẩm/quyển chưa hoàn thành: 1', exact: true }).click();
  await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[0].title);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('quangtu_principal_v1:anonymous:tt_practice_logs_v1') ?? '[]').length)).toBe(0);
});

test('an archived cloud chapter is shown without relabelling it as the new book run', async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: 'quangtu_session', value: 'e2e-google-admin-session-token', url: baseURL!, httpOnly: true, sameSite: 'Lax' }]);
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  await prepareBookDraft(page, book.chapters.length, true, 'account:e2e-google-admin');
  await finishLastPassage(page, book.chapters.length);
  await expect(page.getByRole('button', { name: 'Bắt đầu lượt 2', exact: true })).toBeEnabled();
  const first = await storedCopyBookRun(page, 'account:e2e-google-admin');
  await page.getByRole('button', { name: 'Bắt đầu lượt 2', exact: true }).click();
  const second = await expectSecondCopyBookRun(page, first, 'account:e2e-google-admin');
  const oldRun = await page.evaluate(({ id, version }) => new Promise<string>((resolve, reject) => {
    const request = indexedDB.open('tutam-scripture-copying-v1', 1);
    request.onsuccess = () => {
      const db = request.result, tx = db.transaction('drafts'), read = tx.objectStore('drafts').get(`tt_copy_book_v1:account%3Ae2e-google-admin:${id}:${version}`);
      tx.oncomplete = () => { resolve(read.result.previousRuns[0].chapterRunIds[0]); db.close(); };
      tx.onerror = () => reject(tx.error);
    };
  }), book);
  await page.route('**/api/practice/copying?**', route => route.fulfill({ json: new URL(route.request().url()).searchParams.has('run')
    ? { copy: { runId: oldRun, sourceVersion: book.version, texts: book.chapters[0].blocks, revision: 1, savedAt: '2026-10-30T00:00:00Z' } }
    : { copies: [{ runId: oldRun, sourceVersion: book.version, revision: 1, savedAt: '2026-10-30T00:00:00Z', complete: true }], nextCursor: null } }));
  await page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true }).click();
  await page.getByRole('button', { name: 'Xem bản đã lưu trên hệ thống' }).click();
  await page.getByRole('button', { name: 'Mở bản này' }).click();
  await acceptAppConfirm(page, 'Mở bản hệ thống để tiếp tục?');
  await expect(page.getByText('Đây là bản của lượt trước. Chỉ mở để xem, không thay bản đang chép hoặc cộng lại công phu.', { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(page.locator('.archive-preview')).not.toBeEmpty();
  await page.getByRole('button', { name: 'Đóng tùy chọn', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Tự gõ bản chép của bạn', exact: true })).toHaveText('');
  expect(await storedCopyBookRun(page, 'account:e2e-google-admin')).toEqual(second);
});

test('one full book earns one completion and a new run preserves every old chapter', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => { if (new URL(request.url()).pathname === '/api/practice/copying') requests.push(request.method()); });
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  await prepareBookDraft(page, book.chapters.length, true);
  await finishLastPassage(page, book.chapters.length);
  await expect(page.getByText('Đã chép trọn bộ kinh', { exact: true })).toBeVisible();
  await expect(page.getByText('Đã ghi nhận 1 lượt vào Công phu của tôi. Bản chép được giữ nguyên.', { exact: true })).toBeVisible();
  const copyLogs = () => page.evaluate(() => (JSON.parse(localStorage.getItem('quangtu_principal_v1:anonymous:tt_practice_logs_v1') ?? '[]') as Array<{type:string}>).filter(log => log.type === 'Chép kinh').length);
  expect(await copyLogs()).toBe(1);
  await page.evaluate(async () => { if (document.fullscreenElement) await document.exitFullscreen(); });
  for (const width of [375, 1440]) for (const theme of ['light', 'dark']) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(value => document.documentElement.setAttribute('data-theme', value), theme);
    await expect(page.getByRole('button', { name: 'Bắt đầu lượt 2', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: `test-results/copying-book-complete-${width}-${theme}.png`, fullPage: true });
  }
  const first = await storedCopyBookRun(page);
  await page.getByRole('button', { name: 'Bắt đầu lượt 2', exact: true }).click();
  await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[0].title);
  await expect(page.getByRole('textbox', { name: 'Tự gõ bản chép của bạn', exact: true })).toHaveText('');
  const second = await expectSecondCopyBookRun(page, first);
  expect(await copyLogs()).toBe(1);
  const archives = await page.evaluate(() => new Promise<number>((resolve, reject) => {
    const request = indexedDB.open('tutam-scripture-copying-v1', 1);
    request.onsuccess = () => {
      const db = request.result, tx = db.transaction('drafts'), read = tx.objectStore('drafts').getAllKeys();
      tx.oncomplete = () => { resolve(read.result.filter(key => String(key).includes(':run:')).length); db.close(); };
      tx.onerror = () => reject(tx.error);
    };
  }));
  expect(archives).toBe(book.chapters.length);
  await page.reload();
  await beginScriptureCopying(page);
  const reopened = await expectSecondCopyBookRun(page, first);
  expect(reopened).toEqual(second);
  expect(await copyLogs()).toBe(1);
  await page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true }).click();
  await page.getByRole('button', { name: 'Xem lượt chép 1', exact: true }).click();
  await expect(page.locator('.archive-preview')).not.toBeEmpty();
  expect(requests).toEqual([]);
});

for (const width of [375, 1440]) test(`idle completion respects composition and cancels when choosing again at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  const input = page.getByRole('textbox', { name: 'Tự gõ bản chép của bạn', exact: true });
  const completed = normalizeCopyText(book.chapters[0].blocks[0]);
  await input.evaluate((element, value) => {
    element.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    element.textContent = value;
    element.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', isComposing: true }));
  }, completed);
  await page.waitForTimeout(750); // Deliberately cross the 600ms auto-advance deadline.
  await expectStoredBlock(page, 0);
  await input.dispatchEvent('compositionend');
  await expectStoredBlock(page, 1);
  await expect(input).toBeFocused();
  // Skip the parenthetical-only note so the second edit arms auto-advance.
  await selectPassage(page, 2);
  await input.focus();
  const nextPassage = normalizeCopyText(book.chapters[0].blocks[2]);
  await page.keyboard.insertText(nextPassage);
  await expect(input).toHaveAttribute('data-empty', 'false');
  await page.getByRole('button', { name: 'Đổi kinh hoặc phẩm', exact: true }).click();
  await page.waitForTimeout(750);
  await beginScriptureCopying(page);
  await expectStoredBlock(page, 2);
  await expect(input).toHaveAttribute('data-empty', 'false');
});

test('auto-advance keeps the next reference word visible after a delayed local-write acknowledgement', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.addInitScript(({ id, version }) => {
    const completion = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete');
    if (!completion?.get || !completion.set) throw new Error('IndexedDB completion fixture is unavailable');
    const put = IDBObjectStore.prototype.put;
    const marked = new WeakSet<IDBTransaction>();
    let releaseCompletion: (() => void) | undefined;
    const control = {
      held: false, released: false, delayedWrites: 0,
      release() {
        if (!releaseCompletion) return false;
        const release = releaseCompletion; releaseCompletion = undefined;
        control.released = true; release(); return true;
      },
    };
    window.__copyingBlockAck = control;
    IDBObjectStore.prototype.put = function(this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      const draft = value as { block?: number } | null;
      if (control.delayedWrites === 0 && this.name === 'drafts' && this.transaction.mode === 'readwrite'
        && key === `tt_copy_v1:guest:${id}:${version}:1` && draft?.block === 3) {
        marked.add(this.transaction); control.delayedWrites++;
      }
      return key === undefined ? put.call(this, value) : put.call(this, value, key);
    };
    Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
      ...completion,
      set: function(this: IDBTransaction, listener: IDBTransaction['oncomplete']) {
        const transaction = this;
        completion.set!.call(transaction, listener === null ? null : function(event: Event) {
          if (marked.has(transaction)) {
            control.held = true;
            releaseCompletion = () => listener!.call(transaction, event);
          } else listener!.call(transaction, event);
        });
      },
    });
  }, { id: book.id, version: book.version });
  await page.goto('/tu-tap/chep-kinh', { waitUntil: 'domcontentloaded' });
  await beginScriptureCopying(page);
  await selectPassage(page, 2);
  const input = page.getByRole('textbox', { name: 'Tự gõ bản chép của bạn', exact: true });
  const source = page.locator('#copy-source-text');
  const activeWord = source.locator('.source-word--current');
  // Real keys finish the block; the existing idle advance runs without another key.
  await input.pressSequentially(normalizeCopyText(book.chapters[0].blocks[2]));
  await expect.poll(() => page.evaluate(() => window.__copyingBlockAck.held)).toBe(true);
  // The real transaction has committed. Only its acknowledgement to the workspace is held.
  await expect.poll(() => storedCopyDraft(page).then(draft => draft.block)).toBe(3);
  await expect(input).toHaveText('');
  await expect(activeWord).toHaveCount(1);
  await expect.poll(() => activeWord.innerText().then(text => text.trim().toLowerCase()))
    .toBe(normalizeCopyText(book.chapters[0].blocks[3]).split(' ')[0]);
  const followed = () => source.evaluate(panel => {
    const word = panel.querySelector<HTMLElement>('.source-word--current');
    const bounds = panel.getBoundingClientRect(), rect = word?.getBoundingClientRect();
    return { scrolled: panel.scrollTop > 0, visible: Boolean(rect && rect.height > 0
      && rect.top >= bounds.top && rect.bottom <= bounds.bottom) };
  });
  await expect.poll(followed).toEqual({ scrolled: true, visible: true });
  expect(await page.evaluate(() => window.__copyingBlockAck.release())).toBe(true);
  // Let the actual selectBlock/tick continuations and their animation frame finish.
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await expect.poll(followed).toEqual({ scrolled: true, visible: true });
  expect(await page.evaluate(() => ({ released: window.__copyingBlockAck.released,
    delayedWrites: window.__copyingBlockAck.delayedWrites }))).toEqual({ released: true, delayedWrites: 1 });
});

test('finishing a passage with Enter advances once and preserves the completed draft', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => { if (new URL(request.url()).pathname === '/api/practice/copying') requests.push(request.method()); });
  await page.goto('/tu-tap/chep-kinh', { waitUntil: 'domcontentloaded' });
  await beginScriptureCopying(page);
  const input = page.getByRole('textbox', { name: 'Tự gõ bản chép của bạn', exact: true });
  const completed = normalizeCopyText(book.chapters[0].blocks[0]);
  // Commit the last word and Enter in the same task, before the idle advance timer.
  await input.evaluate((element, value) => {
    element.textContent = value;
    element.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
    element.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertParagraph' }));
  }, completed);
  await expectStoredBlock(page, 1);
  await expect(input).toHaveText('');
  await expect(input).toBeFocused();
  await withPassageSelector(page, async select => {
    await expect(select).toHaveValue('1');
    await expect(select.locator('option:checked')).toContainText(`2 / ${book.chapters[0].blocks.length}`);
  });
  await input.pressSequentially('Bản chép đoạn tiếp theo');
  // The compact phone layout hides this status; verify the durable draft itself.
  await expect.poll(() => storedCopyText(page, 1)).toBe('Bản chép đoạn tiếp theo');
  const savedStatus = page.getByText('Đã lưu trên máy', { exact: true });
  await expect(savedStatus).toHaveText('Đã lưu trên máy');
  if ((page.viewportSize()?.width ?? 1440) > 700) await expect(savedStatus).toBeVisible();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await beginScriptureCopying(page);
  await expectStoredBlock(page, 1);
  await expect(input).toHaveText('Bản chép đoạn tiếp theo');
  await selectPassage(page, 0);
  await withPassageSelector(page, async select => {
    await expect(select.locator('option:checked')).toContainText(`1 / ${book.chapters[0].blocks.length}`);
  });
  await expect.poll(() => storedCopyText(page, 0)).toContain(completed);
  if ((page.viewportSize()?.width ?? 1440) > 700) await expect(input).toContainText(completed);
  else {
    // The approved phone default is continuous writing, so the complete stored passage remains visible.
    await expect(input).toHaveText(completed);
  }
  expect(requests).toEqual([]);
});

test('only an administrator can paste plain text into the copying editor for testing', async ({ page, baseURL }) => {
  const secure = baseURL!.startsWith('https:');
  await page.context().addCookies([{ name: secure ? '__Host-quangtu_session' : 'quangtu_session', value: 'e2e-google-admin-session-token', url: baseURL!, httpOnly: true, secure, sameSite: 'Lax' }]);
  const writes: string[] = [];
  page.on('request', request => { if (request.url().includes('/api/practice/copying') && request.method() !== 'GET') writes.push(request.method()); });
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  const input = page.getByRole('textbox', { name: 'Tự gõ bản chép của bạn', exact: true });
  await expect(page.getByText('Quản trị · Cho phép dán', { exact: true })).toBeVisible();
  await input.focus();
  await input.evaluate(element => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', 'Nam mô Phật <img>');
    clipboardData.setData('text/html', '<img src="/invalid-test-image">');
    element.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }));
  });
  await expect(input).toHaveText('Nam mô Phật <img>');
  await expect(input.locator('img')).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('three-step copying expands the editor and preserves local text when choosing again', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => { if (new URL(request.url()).pathname === '/api/practice/copying') requests.push(request.method()); });
  await page.goto('/tu-tap/chep-kinh');
  const input = page.getByLabel('Tự gõ bản chép của bạn', { exact: true });
  await expect(page.getByRole('heading', { name: 'Bạn muốn chép bộ kinh nào?' })).toBeVisible();
  await expect(input).toHaveCount(0);
  await beginScriptureCopying(page);
  await expect(input).toBeVisible();
  const navigation = page.getByRole('navigation', { name: 'Tu Tập Phật Pháp', exact: true });
  await expect(navigation).toBeHidden();
  await expect(page.getByRole('navigation', { name: 'Điều hướng nhanh' })).toBeHidden();
  const before = (await input.boundingBox())!;
  await page.getByRole('button', { name: 'Thu gọn', exact: true }).click();
  await expect(page.locator('#copy-source-text')).toHaveCount(0);
  const expanded = (await input.boundingBox())!;
  expect(expanded.width * expanded.height).toBeGreaterThan(before.width * before.height * 1.1);
  await input.pressSequentially('Nam mô Phật');
  await expect(page.getByText('Đã lưu trên máy', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Đổi kinh hoặc phẩm', exact: true }).click();
  await expect(input).toHaveCount(0);
  await expect(navigation).toBeVisible();
  await beginScriptureCopying(page);
  await expect(input).toHaveText('Nam mô Phật');
  await page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Bản đã lưu trong tài khoản' })).toBeVisible();
  expect(requests).toEqual([]);
});

test('copying keeps drafts locally and never saves until an authenticated explicit click', async ({ page }) => {
  const writes: string[] = [];
  const copyRequests: string[] = [];
  page.on('request', request => { if (request.url().includes('/api/practice/copying')) copyRequests.push(request.method()); });
  page.on('request', request => { if (request.url().includes('/api/practice/copying') && request.method() !== 'GET') writes.push(request.method()); });
  await page.goto('/tu-tap/chep-kinh');
  await expect(page.getByRole('heading', { name: 'Bản chép được lưu ở đâu?' })).toBeVisible();
  await page.getByRole('button', { name: 'Đã hiểu', exact: true }).click();
  await beginScriptureCopying(page);
  const input = page.getByLabel('Tự gõ bản chép của bạn');
  await expect(input).toBeVisible();
  const source = page.locator('.source-panel .source');
  await expect(source).not.toContainText('{align:');
  await expect(source).not.toContainText('**');
  await expect(source).toHaveCSS('font-size', '20px');
  await page.getByRole('button', {name:'Tăng cỡ chữ',exact:true}).click();
  await expect(source).toHaveCSS('font-size', '22px');
  await page.getByRole('button', {name:'Giảm cỡ chữ',exact:true}).click();
  await expect(source).toHaveCSS('font-size', '20px');
  await input.pressSequentially('Nam mo');
  await expect(page.getByText('Đã lưu trên máy', { exact: true })).toBeVisible();
  await expect.poll(() => writes.length).toBe(0);
  await page.reload();
  await beginScriptureCopying(page);
  await expect(input).toHaveText('Nam mo');
  await input.pressSequentially(' Phat');
  await expect(page.getByText('Đã lưu trên máy', { exact: true })).toBeVisible();
  await page.evaluate(() => { window.dispatchEvent(new Event('online')); document.dispatchEvent(new Event('visibilitychange')); });
  expect(copyRequests).toEqual([]);
  await page.getByRole('button', { name: 'Rà soát đoạn này' }).click();
  await expect(page.getByRole('list', { name: 'Vị trí cần sửa' })).toBeVisible();
  await page.getByRole('button', { name: 'Đóng rà soát', exact: true }).click();
  await input.dispatchEvent('paste');
  await expect(input).toHaveText('Nam mo Phat');
  await page.getByRole('button', { name: 'Lưu lên máy chủ', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Đăng nhập bằng Google', exact: true })).toBeVisible();
  expect(writes).toEqual([]);
});

test('authenticated save acknowledges exactly the submitted snapshot and restores it explicitly', async ({ page, baseURL }) => {
  const secure = baseURL!.startsWith('https:');
  await page.context().addCookies([{ name: secure ? '__Host-quangtu_session' : 'quangtu_session', value: 'e2e-google-admin-session-token', url: baseURL!, httpOnly: true, secure, sameSite: 'Lax' }]);
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  await page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true }).click();
  await expect(page.getByText('Bạn có thể lưu cả khi chép dở.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Đóng tùy chọn', exact: true }).click();
  const input = page.getByLabel('Tự gõ bản chép của bạn');
  await expect(input).toBeVisible();
  const writes: string[] = [];
  page.on('request', request => { if (request.url().includes('/api/practice/copying') && request.method() === 'PUT') writes.push(request.method()); });
  await input.pressSequentially('Nam mo');
  await expect(page.getByText('Đã lưu trên máy', { exact: true })).toBeVisible();
  expect(writes).toHaveLength(0);
  await page.getByRole('button', { name: 'Lưu lên máy chủ', exact: true }).click();
  await expect(page.getByText('Đã lưu thành công trên máy chủ.', { exact: true })).toBeVisible();
  expect(writes).toHaveLength(1);
  await page.getByRole('button', { name: 'Lưu lên máy chủ', exact: true }).click();
  expect(writes).toHaveLength(1);
  await page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true }).click();
  await page.getByRole('button', { name: 'Xem bản đã lưu trên hệ thống' }).click();
  await expect(page.getByRole('button', { name: 'Mở bản này' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Mở bản này' }).first().click();
  await acceptAppConfirm(page, 'Mở bản hệ thống để tiếp tục?');
  await acceptAppConfirm(page, 'Đã tải được bản hệ thống. Thay bản đang chép trên máy bằng bản này?');
  await expect(page.getByText('Đã mở bản hệ thống trên thiết bị này.').filter({ visible: true })).toBeVisible();
  await expect(input).toHaveText('Nam mo');
  expect(writes).toHaveLength(1);
});

test('copying remains usable on narrow screens in light and dark', async ({ page }) => {
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await page.evaluate(async () => { if (document.fullscreenElement) await document.exitFullscreen(); });
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  await expect(page.getByLabel('Tự gõ bản chép của bạn')).toBeVisible();
  for (const width of [320, 390, 1440]) for (const theme of ['light', 'dark']) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(value => document.documentElement.setAttribute('data-theme', value), theme);
    await page.getByLabel('Tự gõ bản chép của bạn').scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: `output/scripture-copying/${width}-${theme}.png`, fullPage: true });
  }
});

test('login keeps the guest draft separate until the user explicitly adopts and saves it', async ({ page, baseURL }) => {
  await page.route('**/api/practice/copying?latest=1', route => route.fulfill({ json: { copy: null } }));
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  const input = page.getByLabel('Tự gõ bản chép của bạn');
  await expect(input).toBeVisible();
  await input.pressSequentially('Ban chep khach');
  await expect(page.getByText('Đã lưu trên máy', { exact: true })).toBeVisible();
  const requests: string[] = [];
  page.on('request', request => { if (request.url().includes('/api/practice/copying')) requests.push(request.method()); });
  const secure = baseURL!.startsWith('https:');
  await page.context().addCookies([{ name: secure ? '__Host-quangtu_session' : 'quangtu_session', value: 'e2e-google-admin-session-token', url: baseURL!, httpOnly: true, secure, sameSite: 'Lax' }]);
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  await expect(page.getByRole('button', { name: 'Tiếp tục bản chép khách trong tài khoản' })).toBeVisible();
  await expect(input).toHaveText('');
  expect(requests).toEqual(['GET']);
  await page.getByRole('button', { name: 'Tiếp tục bản chép khách trong tài khoản' }).click();
  await acceptAppConfirm(page, 'Tiếp tục bản chép khách trong tài khoản này?');
  await expect(input).toHaveText('Ban chep khach');
  expect(requests).toEqual(['GET']);
  await page.getByRole('button', { name: 'Lưu lên máy chủ', exact: true }).click();
  await expect(page.getByText('Đã lưu thành công trên máy chủ.', { exact: true })).toBeVisible();
  expect(requests).toEqual(['GET', 'PUT']);
  await page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true }).click();
  await page.getByRole('button', { name: 'Giữ bản trên máy thành lượt chép riêng' }).click();
  await acceptAppConfirm(page, 'Giữ nguyên nội dung trên máy thành một lượt chép riêng?');
  await expect(page.getByText('Đã giữ thành lượt riêng trên máy. Chưa gửi lên hệ thống.').filter({ visible: true })).toBeVisible();
  await expect(input).toHaveText('Ban chep khach');
  expect(requests).toEqual(['GET', 'PUT']);
});

test('speech follows the chapter heading inside a shared block and a manual reference choice stays stopped', async ({ page }) => {
  const block = 19, heading = 'KINH ĐỊA TẠNG BỒ TÁT BỔN NGUYỆN';
  const spokenHeading = `${heading}.`;
  const source = copySourceText(book.chapters[0].blocks[block]);
  const sentences = copyingSentences(book.chapters[0].blocks, block,
    copySourceLayoutLines(book.chapters[0].blocks[block], book.layouts[0][block]));
  const originalChunks = sentences.map(sentence => sentence.parts.map(part => part.text).join(''));
  expect(originalChunks.join('')).toBe(source);
  expect(source.indexOf(heading)).toBe(465);
  const headingSentence = originalChunks.findIndex(text => text.trim() === heading);
  expect(headingSentence).toBeGreaterThan(0);
  const chunks = originalChunks.flatMap((text, sourceIndex) => {
    const spoken = cleanVietnameseTextForSpeech(text).trim();
    return spoken ? [{ text: spoken, sourceIndex }] : [];
  });
  const target = chunks.findIndex(chunk => chunk.sourceIndex === headingSentence);
  expect(target).toBeGreaterThan(0);
  expect(target).toBeLessThan(chunks.length - 1);
  expect(chunks[target].text).toBe(spokenHeading);

  await mockCopyingSpeech(page);
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  await selectPassage(page, block);
  const editor = page.locator('#copy-text'), typed = 'Đều phát'.normalize('NFD');
  await editor.pressSequentially(typed);
  await expect.poll(() => storedCopyText(page, block)).toBe(typed);
  const before = await storedCopyDraft(page);
  const reference = page.locator('.reference-counter'), speech = page.locator('.sample-speech');
  await expect(reference).toHaveText('Phẩm 1/15');
  await speech.click();
  // Walk the complete mixed source, not the currently selected opening's DOM word count.
  for (let index = 0; index < target; index++) {
    await expect.poll(() => page.evaluate(() => window.__copyingSpoken.length)).toBe(index + 1);
    expect(await page.evaluate(i => window.__copyingSpoken[i].text, index)).toBe(chunks[index].text);
    await page.evaluate(i => window.__copyingSpoken[i].onend?.(new Event('end') as SpeechSynthesisEvent), index);
  }
  await expect.poll(() => page.evaluate(() => window.__copyingSpoken.length)).toBe(target + 1);
  expect(await page.evaluate(i => window.__copyingSpoken[i].text, target)).toBe(spokenHeading);
  await page.evaluate(i => window.__copyingSpoken[i].onboundary?.({ charIndex: 0, charLength: 4, name: 'word' } as SpeechSynthesisEvent), target);
  await expect(reference).toHaveText('Phẩm 2/15');
  await expect(speech).toHaveAttribute('aria-pressed', 'true');
  const reading = page.locator(`#copy-source-text .source-line--reading[data-copy-sentence="${headingSentence}"]`);
  await expect(reading).toContainText(heading);
  await expect(reading.locator('.source-word--reading')).toHaveText('KINH');
  await expect(reading.locator('.source-word--reading')).toBeVisible();
  expect(await storedCopyDraft(page)).toEqual(before);

  await chooseCopyReference(page, 0);
  await expectStoredBlock(page, block);
  await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[0].title);
  await expect(speech).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#copy-source-text .source-word--reading')).toHaveCount(0);
  // A late callback from the canceled utterance must neither restart speech nor override the manual entry.
  await page.evaluate(i => {
    const utterance = window.__copyingSpoken[i];
    utterance.onboundary?.({ charIndex: 0, charLength: 4, name: 'word' } as SpeechSynthesisEvent);
    utterance.onend?.(new Event('end') as SpeechSynthesisEvent);
  }, target);
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await expect(reference).toHaveText('Phẩm 1/15');
  await expect(speech).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => window.__copyingSpoken.length)).toBe(target + 1);
  await expect(editor).toHaveText(typed);
  expect(await storedCopyDraft(page)).toEqual(before);
});
