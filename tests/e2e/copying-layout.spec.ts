import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { copySourceText } from '../../src/lib/domain/practice/copying-formatting';
import { normalizeCopyText } from '../../src/lib/domain/practice/scripture-copying';
import { copyingBlockCompleted, copyingTextCompletion } from '../../src/lib/domain/practice/copying-completion-progress';
import type { CopyDraft } from '../../src/lib/browser/scripture-copying-workspace';
import { beginScriptureCopying, chooseCopyReference, deferStartupNotification, loginAsAdmin, openCopyReferenceToc } from './runtime-helpers';
const book = JSON.parse(readFileSync(new URL('../../src/lib/data/scripture-copying/dia-tang.json', import.meta.url), 'utf8'));

test('copying chooser follows enlarged UI text without overflowing phone or desktop', async ({ page }) => {
  await deferStartupNotification(page);
  await page.goto('/tu-tap/chep-kinh');
  await expect(page.locator('.books button').first()).toBeEnabled();
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => document.documentElement.style.setProperty('--ui-font-scale', '1'));
    const originalSize = await page.locator('.books strong').first().evaluate(node => parseFloat(getComputedStyle(node).fontSize));
    await page.evaluate(() => document.documentElement.style.setProperty('--ui-font-scale', '1.4'));
    await expect.poll(() => page.locator('.books strong').first().evaluate(node => parseFloat(getComputedStyle(node).fontSize)))
      .toBeCloseTo(originalSize * 1.4, 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    expect(await page.locator('.books').evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  }
});

const editorFor = (page: Page) => page.getByRole('textbox', { name: 'Tự gõ bản chép của bạn', exact: true });
async function expectReferenceAbsent(page: Page) {
  await expect(page.locator('.source-panel')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Kinh mẫu', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Mục lục', exact: true })).toHaveCount(0);
  await expect(page.locator('#copy-source-text, #copy-source-tools, .source-tools-trigger, #copy-reference-toc')).toHaveCount(0);
}
async function expectEditorFillsWorkspace(page: Page) {
  await expect.poll(() => page.locator('.writing-grid').evaluate(grid => {
    const workspace = grid.getBoundingClientRect();
    const editor = grid.querySelector('.editor-panel')!.getBoundingClientRect();
    return Math.max(Math.abs(editor.left - workspace.left), Math.abs(editor.right - workspace.right),
      Math.abs(editor.top - workspace.top), Math.abs(editor.bottom - workspace.bottom));
  })).toBeLessThanOrEqual(1);
}
test.beforeEach(async ({ page }) => {
  await deferStartupNotification(page);
  page.on('dialog', dialog => dialog.accept());
  // Các bài hồi quy cũ giữ nháp local khi quay lại; hành vi xác nhận được kiểm tra riêng.
  await page.addLocatorHandler(page.getByRole('dialog', { name: /^(Lưu bản chép trước khi rời\?|Save your copy before leaving\?)$/ }), dialog =>
    dialog.getByRole('button', { name: /^(Rời không lưu|Leave without saving)$/ }).click());
});

function longImperfectDraft(): string {
  const source = normalizeCopyText(book.chapters[0].blocks[0]);
  const words = source.split(' ');
  // Keep the ending for reference-following, but omit 20% from the middle so
  // the existing completion timer cannot move this layout fixture to block 2.
  words.splice(Math.floor(words.length / 3), Math.ceil(words.length * .2));
  words[0] = 'sai';
  const typed = words.join(' ');
  expect(copyingTextCompletion(source, typed).accepted).toBe(false);
  expect(copyingBlockCompleted(source, typed)).toBe(false);
  return typed;
}
test('Nguyện xin stays in one reference paragraph without changing the saved draft', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => { if (new URL(request.url()).pathname === '/api/practice/copying') requests.push(request.method()); });
  await open(page);
  const prayerText = 'Nguyện xin các vị gia hộ cho con:';
  const prayerBlock = book.chapters[0].blocks.findIndex((text: string) => text.includes(prayerText));
  expect(prayerBlock).toBeGreaterThanOrEqual(0);
  await selectPassage(page, prayerBlock);
  const prefix = book.chapters[0].blocks[prayerBlock].split(prayerText)[0];
  const typed = normalizeCopyText(prefix) + ' xin các vị gia hộ cho con:';
  await editorFor(page).pressSequentially(typed);
  const prayer = page.locator('#copy-source-text .source-line').filter({ hasText: prayerText });
  for (const width of [375, 1440]) for (const theme of ['light', 'dark']) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(value => document.documentElement.setAttribute('data-theme', value), theme);
    await expect(prayer).toContainText(prayerText);
    await expect(prayer).toHaveCSS('text-align', 'justify');
    await prayer.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `test-results/copying-prayer-${width}-${theme}.png` });
  }
  await expect.poll(() => localText(page, prayerBlock)).toBe(typed);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await beginScriptureCopying(page);
  await expect(prayer).toContainText(prayerText);
  expect(await localText(page, prayerBlock)).toBe(typed);
  expect(requests).toEqual([]);
});

test('native Android shell keeps navigation hidden and reserves the status-bar inset', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tu-tap/chep-kinh', { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('start-copying')).toBeVisible();
  await page.evaluate(() => { document.documentElement.dataset.nativeApp = 'true'; document.documentElement.style.setProperty('--app-safe-top', '48px'); });
  await beginScriptureCopying(page);
  await expect.soft(page.getByRole('navigation', { name: 'Điều hướng nhanh' })).toBeHidden();
  const header = await page.locator('.source-heading').boundingBox();
  expect.soft(header!.y).toBeGreaterThanOrEqual(48);
});

test('native iOS keeps the copying workspace inside the safe area without WebKit fullscreen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tu-tap/chep-kinh', { waitUntil: 'domcontentloaded' });
  await page.getByTestId('start-copying').click();
  await page.evaluate(() => {
    // Install the bridge after the local web fixture finishes loading its draft.
    Object.assign(window, { webkit: { messageHandlers: { bridge: {} } } });
    document.documentElement.dataset.nativeApp = 'true';
    document.documentElement.style.setProperty('--app-safe-top', '59px');
    document.documentElement.dataset.fullscreenRequested = 'false';
    Object.defineProperty(document, 'fullscreenEnabled', { value: true });
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      value: async () => { document.documentElement.dataset.fullscreenRequested = 'true'; },
    });
  });
  await page.getByTestId('confirm-copying-guide').click();
  await expect(page.getByTestId('copying-page')).toHaveClass(/\bcopy-ios\b/);
  const contents = await openCopyReferenceToc(page);
  await contents.getByRole('button', { name: 'Đóng', exact: true }).click();
  await expect(contents).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('data-fullscreen-requested', 'false');
  const back = page.getByRole('button', { name: 'Đổi kinh hoặc phẩm', exact: true });
  expect((await back.boundingBox())!.y).toBeGreaterThanOrEqual(59);
  await editorFor(page).focus();
  await page.setViewportSize({ width: 390, height: 440 });
  await page.evaluate(() => {
    // WKWebView báo cùng độ dịch bàn phím qua body và visualViewport.
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 1 });
    Object.defineProperty(window.visualViewport!, 'offsetTop', { configurable: true, value: 300 });
    document.body.style.setProperty('top', '-300px', 'important');
    // Model the native viewport pan without introducing a second, scrollable body.
    document.body.style.setProperty('overflow', 'clip', 'important');
    document.body.style.setProperty('height', `${window.innerHeight + window.visualViewport!.offsetTop}px`, 'important');
    window.visualViewport!.dispatchEvent(new Event('scroll'));
  });
  await expect.poll(() => page.getByTestId('copying-page').evaluate(node => Math.round(node.getBoundingClientRect().top))).toBe(0);
  const sourceBounds = (await page.locator('.source-panel').boundingBox())!;
  expect(sourceBounds.y + sourceBounds.height).toBeLessThanOrEqual(440);
  await editorFor(page).pressSequentially('Nam mô Phật');
  await expect.poll(() => localText(page)).toBe('Nam mô Phật');
  expect(await page.evaluate(() => document.body.scrollTop)).toBe(0);
  expect(await page.getByTestId('copying-page').evaluate(node => Math.round(node.getBoundingClientRect().top))).toBe(0);
  await page.getByRole('button', { name: 'Rà soát đoạn này', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Rà soát đoạn này', exact: true })).toBeVisible();
});

test('fullscreen and compact mobile settings preserve the draft and default to continuous scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true }).click();
  await page.getByRole('button', { name: 'Thoát toàn màn hình', exact: true }).click();
  await page.getByRole('button', { name: 'Đóng tùy chọn', exact: true }).click();
  const editorOptions = page.locator('.editor-tools-trigger');
  await expect(editorOptions).toHaveAccessibleName('Tùy chọn');
  await editorOptions.click();
  await expect(editorOptions).toHaveAccessibleName('Thu gọn');
  await expect(page.locator('#copy-editor-tools')).toBeVisible();
  await editorOptions.click();
  await expect(editorOptions).toHaveAccessibleName('Tùy chọn');
  await expect(page.locator('#copy-editor-tools')).toBeHidden();
  await editorOptions.click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  const continuousMode = page.locator('.editor-scroll-mode-toggle');
  await expect(continuousMode).toHaveAttribute('aria-pressed', 'true');
  await expect(continuousMode).toBeHidden();
  await expect(page.locator('.editor-pages')).toHaveCount(0);
  await editorFor(page).pressSequentially('Nam mô Địa Tạng Bồ Tát');
  await page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true }).click();
  await page.locator('#mobile-copy-font').selectOption('mali');
  await page.locator('#mobile-source-size').selectOption({ value: '24' });
  await page.locator('#mobile-editor-size').selectOption({ value: '24' });
  await page.getByRole('button', { name: 'Đóng tùy chọn', exact: true }).click();
  await expect(page.locator('#copy-source-text')).toHaveCSS('font-size', '24px');
  await expect(editorFor(page)).toHaveCSS('font-size', '24px');
  await expect.poll(() => localText(page)).toBe('Nam mô Địa Tạng Bồ Tát');
  await expect(page.locator('.block-toolbar')).toBeHidden();
  await page.screenshot({ path: 'test-results/copying-mobile-settings.png' });
});
test('desktop pointer can select and replace text after the viewport shrinks', async ({ page }) => {
  // A laptop can expose touch points while its primary pointer is a mouse.
  await page.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 10 }));
  await page.setViewportSize({ width: 1366, height: 900 });
  await open(page);
  const editor = editorFor(page);
  await editor.pressSequentially('Nam mô Địa Tạng Bồ Tát');
  await page.evaluate(async () => { if (document.fullscreenElement) await document.exitFullscreen(); });
  await page.setViewportSize({ width: 700, height: 700 });
  await expect(page.locator('.copy-writing')).not.toHaveClass(/keyboard-open/);
  await editor.selectText();
  await editor.pressSequentially('Con thành tâm');
  await expect.poll(() => localText(page)).toBe('Con thành tâm');
  const bounds = await editor.boundingBox();
  await page.mouse.move(bounds!.x + 15, bounds!.y + 20);
  await page.mouse.down();
  await page.mouse.move(bounds!.x + 100, bounds!.y + 20, { steps: 8 });
  await page.mouse.up();
  await expect(editor).toBeFocused();
  await editor.press('End');
  await editor.pressSequentially(' đảnh lễ');
  await expect.poll(() => localText(page)).toContain('đảnh lễ');
});
test.describe('touch keyboard', () => {
test.use({ hasTouch: true });
test('mobile keyboard reserves writing space and keeps the reference word visible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await page.evaluate(async () => { if (document.fullscreenElement) await document.exitFullscreen(); });
  await editorFor(page).focus();
  await page.setViewportSize({ width: 390, height: 430 });
  await expect(page.locator('.copy-writing')).toHaveClass(/keyboard-open/);
  await expect(page.locator('.block-toolbar')).toBeHidden();
  const bounds = await editorFor(page).boundingBox();
  expect(bounds!.height).toBeGreaterThan(110);
  const typed = normalizeCopyText(book.chapters[0].blocks[0]).split(' ').slice(0, 75).join(' ');
  await editorFor(page).pressSequentially(typed);
  const caretOffset = () => editorFor(page).evaluate(node => {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !selection.isCollapsed || !node.contains(selection.focusNode)) return null;
    const range = document.createRange(); range.selectNodeContents(node);
    range.setEnd(selection.focusNode!, selection.focusOffset);
    return range.toString().length;
  });
  await expect.poll(caretOffset).toBe(typed.length);
  const source = page.locator('#copy-source-text');
  await expect.poll(() => source.evaluate(panel => {
    const anchor = panel.querySelector('.source-word--current');
    if (!anchor) return false;
    const view = panel.getBoundingClientRect(), word = anchor.getBoundingClientRect();
    return word.top >= view.top && word.bottom <= view.bottom;
  })).toBe(true);
  await page.screenshot({ path: 'test-results/copying-mobile-keyboard.png' });
  const currentWord = await source.locator('.source-word--current').innerText();
  const ghost = page.getByRole('button', { name: 'Chữ mờ', exact: true });
  // Mô phỏng mousedown tương thích đã xuất hiện sau pointerdown bị hủy trên iOS thật.
  expect(await ghost.evaluate(button => !button.dispatchEvent(new MouseEvent('mousedown', {
    bubbles: true, cancelable: true,
  })))).toBe(true);
  await ghost.click();
  await expect(ghost).toHaveAttribute('aria-pressed', 'true');
  await expectReferenceAbsent(page);
  await expectEditorFillsWorkspace(page);
  await expect(editorFor(page)).toBeFocused();
  await expect(page.locator('.copy-writing')).toHaveClass(/keyboard-open/);
  const tracedDraft = (await editorFor(page).textContent())!;
  expect(normalizeCopyText(tracedDraft)).toBe(typed);
  await expect.poll(caretOffset).toBe(tracedDraft.length);
  await expect(editorFor(page)).toHaveCSS('font-family', /Bookerly/);
  await ghost.click();
  await expect(ghost).toHaveAttribute('aria-pressed', 'false');
  await expect(editorFor(page)).toBeFocused();
  await expect(page.locator('.copy-writing')).toHaveClass(/keyboard-open/);
  await expect(editorFor(page)).toHaveText(tracedDraft, { useInnerText: false });
  await expect.poll(caretOffset).toBe(tracedDraft.length);
  await expect(editorFor(page)).toHaveCSS('font-family', /Bookerly/);
  await expect(source).toBeVisible();
  await expect(source.locator('.source-word--current')).toHaveText(currentWord);
  await expect.poll(() => source.evaluate(panel => {
    const anchor = panel.querySelector('.source-word--current');
    if (!anchor) return false;
    const view = panel.getBoundingClientRect(), word = anchor.getBoundingClientRect();
    return word.top >= view.top && word.bottom <= view.bottom;
  })).toBe(true);
  await expect.poll(() => localText(page)).toBe(tracedDraft);
});
});
async function open(page: Page) {
  await page.goto('/tu-tap/chep-kinh', { waitUntil: 'domcontentloaded' });
  await beginScriptureCopying(page);
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await page.evaluate(async () => { if (document.fullscreenElement) await document.exitFullscreen(); });
}
async function localText(page: Page, block = 0) {
  return page.evaluate(block => new Promise<string>((resolve, reject) => {
    const request = indexedDB.open('tutam-scripture-copying-v1');
    request.onsuccess = () => {
      const db = request.result, transaction = db.transaction('drafts');
      const read = transaction.objectStore('drafts').getAll();
      transaction.oncomplete = () => { resolve(read.result.find(row => row.sutraId === 'dia-tang' && row.chapter === 1)?.texts[block] ?? ''); db.close(); };
      transaction.onerror = () => reject(transaction.error);
    };
  }), block);
}

async function localBlock(page: Page, chapter = 1) {
  return page.evaluate(({ id, version, chapter }) => new Promise<number>((resolve, reject) => {
    const request = indexedDB.open('tutam-scripture-copying-v1');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result, transaction = db.transaction('drafts');
      const read = transaction.objectStore('drafts').get(`tt_copy_v1:guest:${id}:${version}:${chapter}`);
      transaction.oncomplete = () => { resolve(read.result.block); db.close(); };
      transaction.onerror = () => { reject(transaction.error); db.close(); };
    };
  }), { id: book.id, version: book.version, chapter });
}

async function localDraft(page: Page, chapter = 1) {
  return page.evaluate(({ id, version, chapter }) => new Promise<CopyDraft>((resolve, reject) => {
    const request = indexedDB.open('tutam-scripture-copying-v1');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result, transaction = db.transaction('drafts');
      const read = transaction.objectStore('drafts').get(`tt_copy_v1:guest:${id}:${version}:${chapter}`);
      transaction.oncomplete = () => { resolve(read.result); db.close(); };
      transaction.onerror = () => { reject(transaction.error); db.close(); };
    };
  }), { id: book.id as string, version: book.version as string, chapter });
}

async function selectPassage(page: Page, block: number) {
  const options = page.locator('#copy-options');
  const alreadyOpen = await options.isVisible();
  const editor = editorFor(page);
  const restoreFocus = await editor.evaluate(node => node === document.activeElement);
  if (!alreadyOpen) await page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true }).click();
  const select = options.locator('#mobile-copy-block');
  await expect(select).toBeVisible();
  await expect(select).toBeEnabled();
  try {
    await select.selectOption(String(block));
    await expect(select).toHaveValue(String(block));
    await expect(select.locator('option:checked')).toContainText(new RegExp(`^${block + 1}\\s*/`));
  } finally {
    if (!alreadyOpen) {
      await options.getByRole('button', { name: 'Đóng tùy chọn', exact: true }).click();
      await expect(options).toHaveCount(0);
      if (restoreFocus) await editor.focus();
    }
  }
  await expect.poll(() => localBlock(page)).toBe(block);
}

test('switching from a late passage to a shorter chapter never mixes old draft layout or throws 500', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await open(page);
  await selectPassage(page, 34);
  await editorFor(page).pressSequentially('Bản nháp đoạn cuối');
  await page.getByRole('button', { name: 'Đổi kinh hoặc phẩm', exact: true }).click();
  await page.locator('#copy-chapter').selectOption({ value: '2' });
  await beginScriptureCopying(page);
  await expect(editorFor(page)).toBeVisible();
  await expect.poll(() => localBlock(page, 2)).toBe(0);
  await expect(page.locator('#copy-source-text')).not.toBeEmpty();
  await expect(page.getByText('Internal Error', { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a locally saved copy can leave through every main navigation tab after confirmation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await editorFor(page).pressSequentially('Nam mô Phật');
  await expect.poll(() => localText(page)).toBe('Nam mô Phật');
  await page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true }).click();
  await page.getByRole('dialog', { name: 'Cài đặt chép kinh', exact: true })
    .getByRole('button', { name: 'Lưu lên hệ thống', exact: true }).click();
  await expect(page).toHaveURL(/\/ca-nhan\?tab=account/);
  await page.goto('/tu-tap/chep-kinh');
  const dialogs: string[] = [];
  page.on('dialog', async dialog => { dialogs.push(dialog.type()); await dialog.dismiss(); });
  for (const [name, path] of [['Kinh sách', '/kinh-sach'], ['Tu tập', '/tu-tap'], ['Pháp thoại', '/phap-thoai'], ['Cá nhân', '/ca-nhan'], ['Trang chủ', '/']]) {
    await page.getByRole('navigation', { name: 'Điều hướng nhanh' }).getByRole('link', { name, exact: true }).click();
    await expect(page.locator('.copy-page')).toHaveCount(0);
    await expect.poll(() => new URL(page.url()).pathname).toBe(path);
    await expect(page.locator('dialog[data-app-message]')).toHaveCount(0);
  }
  expect(dialogs).toEqual([]);
  expect(await localText(page)).toBe('Nam mô Phật');
  await expect(page.locator('body')).not.toHaveClass(/copying-workspace-open/);
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
});

test('reference follows a long imperfect copy, returns with the caret, and review stays advisory', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const scrollMode = page.getByRole('button', { name: 'Cuộn liên tục', exact: true });
  await expect(scrollMode).toBeVisible();
  await scrollMode.click();
  await expect(scrollMode).toHaveAttribute('aria-pressed', 'false');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#copy-source-text').evaluate(node => {
    const target = node as HTMLElement & { scrollCalls: number };
    target.scrollCalls = 0;
    const original = target.scrollTo.bind(target);
    target.scrollTo = ((options: ScrollToOptions) => { target.scrollCalls++; original(options); }) as typeof target.scrollTo;
  });
  const typed = longImperfectDraft();
  await editorFor(page).pressSequentially(typed);
  await expect.poll(() => localText(page)).toBe(typed);
  await expect(page.getByRole('list', { name: 'Vị trí cần sửa' })).toHaveCount(0);
  const source = page.locator('#copy-source-text');
  await expect(source.locator('.source-line').first()).toHaveCSS('text-align', 'center');
  await expect(source.locator('.source-line').first().locator('strong').first()).toBeVisible();
  await expect.poll(() => source.evaluate(node => node.scrollTop)).toBeGreaterThan(50);
  await expect(source.locator('.source-word--current')).toContainText(/ni/i);
  expect(await source.evaluate(node => (node as HTMLElement & { scrollCalls: number }).scrollCalls)).toBeLessThan(40);
  await page.locator('.editor-tools-trigger').click();
  const previousPage = page.getByRole('button', { name: 'Trang gõ trước', exact: true });
  await expect(previousPage).toBeVisible();
  while (await previousPage.isEnabled()) await previousPage.click();
  await editorFor(page).press('Control+Home');
  await expect.poll(() => source.evaluate(node => node.scrollTop)).toBeLessThan(5);
  await page.getByRole('button', { name: 'Rà soát đoạn này', exact: true }).click();
  await expect(page.getByRole('list', { name: 'Vị trí cần sửa' })).toBeVisible();
  await page.getByRole('button', { name: 'Đóng rà soát', exact: true }).click();
  await expect(page.getByRole('list', { name: 'Vị trí cần sửa' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Rà soát đoạn này', exact: true })).toBeFocused();
  expect(await localText(page)).toBe(typed);
});

test('writing pages reflow across fonts, viewport changes and reload without rewriting text', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  const scrollMode = page.getByRole('button', { name: 'Cuộn liên tục', exact: true });
  await expect(scrollMode).toBeVisible();
  await scrollMode.click();
  await expect(scrollMode).toHaveAttribute('aria-pressed', 'false');
  await page.setViewportSize({ width: 390, height: 844 });
  const typed = longImperfectDraft();
  await editorFor(page).pressSequentially(typed);
  await expect.poll(() => localText(page)).toBe(typed);
  for (const font of ['mali', 'hipsteria', 'autogate', 'brignola', 'reader']) {
    await page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true }).click();
    await page.locator('#mobile-copy-font').selectOption(font);
    await page.getByRole('button', { name: 'Đóng tùy chọn', exact: true }).click();
    await expect.poll(() => editorFor(page).evaluate(node => {
      const style = getComputedStyle(node); return document.fonts.check(`${style.fontSize} ${style.fontFamily}`);
    })).toBe(true);
    await expect.poll(async () => editorFor(page).evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
    expect(await localText(page)).toBe(typed);
  }
  for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await expect(page.getByRole('button', { name: 'Rà soát đoạn này', exact: true })).toBeInViewport();
    expect(await localText(page)).toBe(typed);
  }
  // Re-entering defaults to continuous; explicitly select the PC page mode again.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await beginScriptureCopying(page);
  // Leave browser fullscreen through the real desktop control before resizing.
  await page.getByRole('button', { name: 'Thoát toàn màn hình', exact: true }).click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  await expect(scrollMode).toHaveAttribute('aria-pressed', 'true');
  await scrollMode.click();
  await expect(scrollMode).toHaveAttribute('aria-pressed', 'false');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.editor-tools-trigger').click();
  await expect(page.locator('.editor-scroll-mode-toggle')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.editor-scroll-mode-toggle')).toBeHidden();
  await expect.poll(async () => Number((await page.locator('.editor-pages output').textContent())!.split('/')[1])).toBeGreaterThan(1);
  await expect.poll(async () => editorFor(page).evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
  expect(await localText(page)).toBe(typed);
});

test('administrator can copy and paste the entire reference into its matching passages without a cloud save', async ({ page, context, browserName }) => {
  await context.grantPermissions(browserName === 'webkit' ? ['clipboard-read'] : ['clipboard-read', 'clipboard-write']);
  await loginAsAdmin(page);
  await open(page);
  const writes: string[] = [];
  page.on('request', request => { if (['/api/practice/copying', '/api/sync'].includes(new URL(request.url()).pathname) && request.method() !== 'GET') writes.push(request.method()); });
  await page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true }).click();
  await page.getByRole('button', { name: 'Sao chép toàn bộ kinh mẫu', exact: true }).click();
  const copyStatus = page.getByRole('dialog', { name: 'Cài đặt chép kinh', exact: true })
    .getByRole('status').filter({ hasText: 'Đã sao chép toàn bộ kinh mẫu của phẩm/quyển.' });
  await expect(copyStatus).toHaveText('Đã sao chép toàn bộ kinh mẫu của phẩm/quyển.');
  await expect(copyStatus).toBeVisible();
  const closeOptions = page.getByRole('button', { name: 'Đóng tùy chọn', exact: true });
  await closeOptions.evaluate(button => {
    // Start the actual clipboard read inside the trusted click, as WebKit requires.
    button.addEventListener('click', () => {
      Reflect.set(window, '__copyingLayoutClipboardRead', navigator.clipboard.readText().then(
        text => ({ text }), error => ({ error: String(error) }),
      ));
    }, { once: true, capture: true });
  });
  await closeOptions.click();
  const copied = await page.evaluate(async () => {
    const result = await Reflect.get(window, '__copyingLayoutClipboardRead') as { text?: string; error?: string } | undefined;
    Reflect.deleteProperty(window, '__copyingLayoutClipboardRead');
    if (!result || typeof result.text !== 'string') throw new Error(result?.error ?? 'Trusted clipboard read did not start');
    return result.text;
  });
  expect(copied.replace(/\r\n?/g, '\n')).toBe(copySourceText(book.chapters[0].blocks.join('\n\n')));
  await editorFor(page).evaluate((node, text) => {
    const clipboardData = new DataTransfer(); clipboardData.setData('text/plain', text);
    node.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
  }, copied);
  await expect(page.getByText('Đã chép xong phẩm/quyển này', { exact: true })).toBeVisible();
  await expect.poll(() => localText(page)).toBe(copySourceText(book.chapters[0].blocks[0]));
  expect(writes).toEqual([]);
});

test('ghost input without keyup follows the committed caret and backward corrections without cloud writes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const requests: string[] = [];
  page.on('request', request => { if (new URL(request.url()).pathname === '/api/practice/copying') requests.push(request.method()); });
  await open(page);
  const ghost = page.getByRole('button', { name: 'Chữ mờ', exact: true });
  await ghost.click();
  await expect(ghost).toHaveAttribute('aria-pressed', 'true');
  await expectReferenceAbsent(page);
  const editor = editorFor(page);
  await editor.click();
  // Touch keyboards may deliver beforeinput without a physical keyup event.
  const typeWithoutKeyup = (data: string) => editor.evaluate((node, key) => node.dispatchEvent(new InputEvent('beforeinput', {
    inputType: 'insertText', data: key, bubbles: true, cancelable: true,
  })), data);
  for (let index = 0; index < 6; index++) await typeWithoutKeyup('x');
  await expect(editor).toHaveText('');
  await expect(page.getByRole('status').filter({ hasText: 'Cần gõ:' })).toContainText('TỊNH');
  for (const [key, expected] of [['t', 'T'], ['i', 'TỊ'], ['n', 'TỊN'], ['h', 'TỊNH'], [' ', 'TỊNH '], ['k', 'TỊNH K']]) {
    await typeWithoutKeyup(key);
    await expect(editor).toHaveText(expected);
  }
  await expect.poll(() => editor.evaluate(node => {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !selection.isCollapsed || !node.contains(selection.focusNode)) return null;
    const range = document.createRange(); range.selectNodeContents(node);
    range.setEnd(selection.focusNode!, selection.focusOffset);
    return range.toString().length;
  })).toBe('TỊNH K'.length);
  // Restoring the reference must use the committed caret without another keystroke.
  await ghost.click();
  await expect(ghost).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#copy-source-text')).toBeVisible();
  const activeWord = page.locator('#copy-source-text .source-word--current');
  await expect(activeWord).toHaveText('KHẨU');
  await editor.press('Home');
  await expect(activeWord).toHaveText('TỊNH');
  await editor.press('End');
  await expect(activeWord).toHaveText('KHẨU');
  await expect.poll(() => localText(page)).toBe('TỊNH K');
  expect(requests).toEqual([]);
});

test('reference follows selection-only caret corrections without editing or cloud writes', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => { if (new URL(request.url()).pathname === '/api/practice/copying') requests.push(request.method()); });
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  const editor = editorFor(page);
  const text = 'TỊNH K';
  await editor.pressSequentially(text);
  const activeWord = page.locator('#copy-source-text .source-word--current');
  await expect(activeWord).toHaveText('KHẨU');
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  // Native selection controls can move the range without input, keyup or click.
  await editor.evaluate(node => {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const first = walker.nextNode()!;
    const range = document.createRange(); range.setStart(first, 0); range.collapse(true);
    window.getSelection()!.removeAllRanges(); window.getSelection()!.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  });
  await expect(activeWord).toHaveText('TỊNH');
  await expect(editor).toHaveText(text);
  await expect.poll(() => localText(page)).toBe(text);
  expect(requests).toEqual([]);
});

for (const form of ['NFC', 'NFD'] as const) test(`plain-text IME keeps the caret after consecutive Enter edits (${form})`, async ({ page }) => {
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);
  const editor = editorFor(page);
  await editor.focus();
  const raw = 'Nam mô'.normalize(form);
  await editor.evaluate((node, raw) => {
    node.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    node.textContent = raw;
    const range = document.createRange(); range.selectNodeContents(node); range.collapse(false);
    window.getSelection()!.removeAllRanges(); window.getSelection()!.addRange(range);
    node.dispatchEvent(new InputEvent('input', { inputType: 'insertCompositionText', bubbles: true }));
    node.dispatchEvent(new CompositionEvent('compositionend', { data: 'mô', bubbles: true }));
    for (const inputType of ['insertParagraph', 'insertLineBreak']) {
      node.dispatchEvent(new InputEvent('beforeinput', { inputType, bubbles: true, cancelable: true }));
    }
  }, raw);
  await expect.poll(() => editor.textContent()).toBe(raw + '\n\n');
  await editor.pressSequentially('Phật');
  await expect.poll(() => editor.textContent()).toBe(raw + '\n\nPhật');
  await expect.poll(() => localText(page)).toBe(raw + '\n\nPhật');
});

test('ghost copying keeps typed optional notes through reload and resumes with the next canonical letter', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => { if (new URL(request.url()).pathname === '/api/practice/copying') requests.push(request.method()); });
  await open(page);
  const toggle = page.getByRole('button', { name: 'Chữ mờ', exact: true });
  await toggle.click();
  await expectReferenceAbsent(page);
  const editor = editorFor(page);
  await editor.focus();
  await editor.pressSequentially('tinh (3 lần) ');
  const first = 'TỊNH (3 lần) ';
  await expect(editor).toHaveText(first, { useInnerText: false });
  await expect(editor.locator('em')).toHaveText('(3 lần)');
  await expect.poll(() => localText(page)).toBe(first);
  await page.reload();
  await beginScriptureCopying(page);
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expectReferenceAbsent(page);
  await expect(editor.locator('em')).toHaveText('(3 lần)');
  await editor.press('Control+End');
  await editor.press('k');
  await expect.poll(() => localText(page)).toBe(first + 'K');
  await expect(editor).toHaveText(first + 'K');
  expect(requests).toEqual([]);
});

test('ghost text fills the workspace and restores the reference while preserving font and draft', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tu-tap/chep-kinh');
  await beginScriptureCopying(page);

  // Sample scripture is initially visible
  await expect(page.locator('#copy-source-text')).toBeVisible();
  const ghostBtn = page.getByRole('button', { name: 'Chữ mờ', exact: true });
  const paperBackground = () => page.locator('.rich-copy-container')
    .evaluate(node => getComputedStyle(node, '::before').backgroundImage);
  await expect(ghostBtn).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.rich-copy-ghost')).toHaveCount(0);
  await expect.poll(paperBackground).toMatch(/linear-gradient/);

  // Turn ON ghost text
  await ghostBtn.click();
  await expect(ghostBtn).toHaveAttribute('aria-pressed', 'true');
  await expectReferenceAbsent(page);
  await expectEditorFillsWorkspace(page);
  // Ghost text layer appears
  const ghostLayer = page.locator('.rich-copy-ghost');
  await expect(ghostLayer).toBeVisible();
  await expect(ghostLayer).toContainText('TỊNH KHẨU NGHIỆP CHƠN NGÔN');
  await expect(ghostLayer).not.toContainText('(3 lần)');
  await expect.poll(() => ghostLayer.evaluate(ghost => {
    const container = ghost.closest('.rich-copy-container')!;
    const ink = container.querySelector('#copy-text')!;
    return [getComputedStyle(container, '::before').zIndex, getComputedStyle(ghost).zIndex,
      getComputedStyle(ink).zIndex].map(Number);
  })).toEqual([0, 1, 2]);

  // Verify font change synchronizes to ghost layer
  await page.locator('.editor-tools-trigger').click();
  const display = page.locator('.compact-editor-display');
  await display.getByRole('button', { name: 'Phông chữ: Bookerly', exact: true }).click();
  await page.getByRole('listbox', { name: 'Danh sách phông chữ' }).getByRole('option', { name: 'Mali (viết tay)', exact: true }).click();
  await expect(ghostLayer).toHaveCSS('font-family', /CopyMali/);

  // Trace the heading with unaccented letters, then compare the actual ink and ghost glyphs.
  const editor = page.locator('#copy-text');
  await editor.click();
  await editor.pressSequentially('tin');
  await expect(editor).toHaveText(/^TỊN/);
  await page.evaluate(() => document.fonts.ready);
  const glyphDisplacement = () => page.evaluate(() => {
    const ink = document.querySelector('#copy-text')!;
    const ghost = document.querySelector('.rich-copy-ghost')!;
    const firstText = (node: Element) => document.createTreeWalker(node, NodeFilter.SHOW_TEXT).nextNode()!;
    const typedText = firstText(ink), referenceText = firstText(ghost);
    let maximum = 0;
    for (let index = 0; index < 2; index++) {
      const typed = document.createRange(), reference = document.createRange();
      typed.setStart(typedText, index); typed.setEnd(typedText, index + 1);
      reference.setStart(referenceText, index); reference.setEnd(referenceText, index + 1);
      const a = typed.getBoundingClientRect(), b = reference.getBoundingClientRect();
      maximum = Math.max(maximum, Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    }
    return maximum;
  });
  await expect.poll(glyphDisplacement).toBeLessThanOrEqual(0.5);

  // Backspace steps back one character
  await editor.press('Backspace');
  await expect(editor).toHaveText(/^TỊ$/);

  await page.evaluate(async () => { if (document.fullscreenElement) await document.exitFullscreen(); });
  // Verify responsiveness and no overflow on 320px and 375px
  for (const width of [320, 375, 1440]) for (const theme of ['light', 'dark']) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(value => document.documentElement.setAttribute('data-theme', value), theme);
    const heading = page.locator('.editor-heading');
    expect(await heading.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect((await ghostBtn.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expectReferenceAbsent(page);
    await expectEditorFillsWorkspace(page);
    await expect(editor).toHaveText('TỊ');
    await expect(editor).toHaveCSS('font-family', /CopyMali/);
    await expect.poll(glyphDisplacement).toBeLessThanOrEqual(0.5);
    await page.screenshot({ path: `test-results/copying-ghost-aligned-${width}-${theme}.png` });
  }

  await ghostBtn.click();
  await expect(ghostBtn).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#copy-source-text')).toBeVisible();
  await expect(editor).toHaveText('TỊ');
  await expect(editor).toHaveCSS('font-family', /CopyMali/);
  await ghostBtn.click();
  await expect(ghostBtn).toHaveAttribute('aria-pressed', 'true');
  await expectReferenceAbsent(page);
  await expect(editor).toHaveCSS('font-family', /CopyMali/);

  // Reload preserves the device preference and draft; font choice is session-only.
  await expect.poll(() => localText(page)).toBe('TỊ');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('tt_copy_ghost_v1'))).toBe('1');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await beginScriptureCopying(page);
  await expect(ghostBtn).toHaveAttribute('aria-pressed', 'true');
  await expectReferenceAbsent(page);
  await expectEditorFillsWorkspace(page);
  await expect(editor).toHaveText('TỊ');
  await expect(editor).toHaveCSS('font-family', /Bookerly/);
  expect(await localText(page)).toBe('TỊ');

  // Restore the phone's existing reference-tool controls when turning ghost text off.
  await page.evaluate(async () => { if (document.fullscreenElement) await document.exitFullscreen(); });
  await page.setViewportSize({ width: 375, height: 844 });
  await ghostBtn.click();
  await expect(ghostBtn).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.rich-copy-ghost')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('tt_copy_ghost_v1'))).toBe('0');
  expect(await localText(page)).toBe('TỊ');
  await expect(page.locator('#copy-source-text')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Kinh mẫu', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mục lục', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tùy chọn kinh mẫu', exact: true })).toBeVisible();
  await expect(page.locator('#copy-source-text .source-word--current')).toHaveText('TỊNH');
  await expect(editor).toHaveText('TỊ');
  await expect(editor).toHaveCSS('font-family', /Bookerly/);
  await expect.poll(paperBackground).toMatch(/linear-gradient/);

  // Independent reference collapse still works after leaving ghost mode.
  await page.getByRole('button', { name: 'Tùy chọn kinh mẫu', exact: true }).click();
  await page.locator('#copy-source-tools').getByRole('button', { name: 'Thu gọn', exact: true }).click();
  await expect(page.locator('#copy-source-text')).toBeHidden();
  await page.getByRole('button', { name: 'Hiện kinh mẫu', exact: true }).click();
  await expect(page.locator('#copy-source-text')).toBeVisible();
  await expect(ghostBtn).toHaveAttribute('aria-pressed', 'false');
  await expect(editor).toHaveText('TỊ');
  expect(await localText(page)).toBe('TỊ');
});

test('review keeps both actions visible while ten issues scroll on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page);
  const source = normalizeCopyText(book.chapters[0].blocks[0]).split(' ');
  const prefix = source.slice(0, 26).map((word, index) => index % 2 === 0 && index < 20 ? 'saitừ' : word).join(' ');
  await editorFor(page).fill(prefix);
  const trigger = page.getByRole('button', { name: 'Rà soát đoạn này', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Rà soát đoạn này', exact: true });
  await expect(dialog.getByText('10 vị trí cần rà soát')).toBeVisible();
  const entries = dialog.getByRole('listitem');
  await expect(entries).toHaveCount(10);
  const footer = dialog.locator('footer');
  const before = await footer.boundingBox();
  await entries.last().getByRole('button').scrollIntoViewIfNeeded();
  await expect.poll(() => dialog.locator('.copy-review-body').evaluate(node => node.scrollTop)).toBeGreaterThan(0);
  expect(await footer.boundingBox()).toEqual(before);
  await expect(dialog.getByRole('button', { name: 'Đóng', exact: true })).toBeInViewport();
  await expect(dialog.getByRole('button', { name: 'Về chỗ cần sửa', exact: true })).toBeInViewport();
  await dialog.getByRole('button', { name: 'Về chỗ cần sửa', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(editorFor(page)).toBeFocused();
});

test('a freeform draft switches smoothly to fixed ghost layout without losing raw text or accepting manual spacing', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const editor = editorFor(page);
  const typed = 'TỊNH KHẨU NGHIỆP CHƠN NGÔN\n Tu rị tu rị, ma ha tu rị tu tu rị, ta bà ha.\n TỊNH TAM NGHIỆP CHÂN NGÔN\n Án ta phạ bà phạ, truật đà ta phạ, đạt mạ ta phạ, bà phạ truật độ hám.\nTinh PHAP GIOI CHAN NG ngon\nan lam toa ha\n\n\n';
  await editor.pressSequentially(typed);
  await expect.poll(() => localText(page).then(text => text.endsWith('\n\n\n'))).toBe(true);
  const original = await localText(page);
  await expect(editor.locator('[data-copy-line]')).toHaveCount(1);
  const ghost = page.getByRole('button', { name: 'Chữ mờ', exact: true });
  await ghost.click();
  await expectReferenceAbsent(page);
  await expect(editor.locator('[data-copy-line="4"]')).toContainText('NG ngon');
  await expect(editor.locator('[data-copy-line="5"]')).toContainText('an lam toa ha');
  await expect.poll(() => page.evaluate(() => {
    const ink = document.querySelector('#copy-text [data-copy-line="5"]')!.getBoundingClientRect();
    const future = document.querySelector('.rich-copy-ghost [data-copy-line="6"]')!.getBoundingClientRect();
    return Math.abs(future.top - ink.bottom);
  })).toBeLessThanOrEqual(1);
  for (const key of ['Space', 'Enter', 'Space', 'Enter']) await editor.press(key);
  await page.waitForTimeout(150);
  expect(await localText(page)).toBe(original);
  await editor.pressSequentially('x');
  expect(await localText(page)).toBe(original);
  await editor.pressSequentially('antho');
  await expect.poll(() => localText(page)).toBe(original + 'AN THỔ');
  const after = await localText(page);
  await ghost.click();
  await expect(editor.locator('[data-copy-line]')).toHaveCount(1);
  await expect(editor).toContainText('AN THỔ');
  await expect(page.locator('#copy-source-text .source-word--current')).toHaveText('THỔ');
  expect(await localText(page)).toBe(after);
  await ghost.click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await beginScriptureCopying(page);
  await expectReferenceAbsent(page);
  await expect(editor.locator('[data-copy-line="6"]')).toContainText('AN THỔ');
  expect(await localText(page)).toBe(after);
});

test('continuous ghost typing keeps ink aligned through headings and chants and survives toggles and reopening', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const ghost = page.getByRole('button', { name: 'Chữ mờ', exact: true });
  await ghost.click();
  await expectReferenceAbsent(page);
  const editor = editorFor(page);
  await editor.click();
  for (const [chunk, line] of [
    ['TINH KHAU NGHIEP CHON NGON', 0],
    [' Tu ri tu ri, ma ha tu ri tu tu ri, ta ba ha.', 1],
    [' TINH TAM NGHIEP CHAN NGON', 2],
    [' An ta pha ba pha, truat da ta pha, dat ma ta pha, ba pha truat do ham.', 3],
    [' TINH PHAP GIOI CHAN NGON', 4],
    [' An lam, toa ha', 5],
    [' AN THO DIA CHAN NGON', 6],
  ] as const) {
    await editor.pressSequentially(chunk);
    await expect.poll(() => editor.evaluate(node => {
      const ink = [...node.querySelectorAll('[data-copy-typed]')].filter(span => span.textContent?.trim()).at(-1);
      return ink?.closest('[data-copy-line]')?.getAttribute('data-copy-line');
    })).toBe(String(line));
    await expect.poll(() => page.evaluate(index => {
      const ink = document.querySelector('#copy-text [data-copy-line="' + index + '"]');
      const reference = document.querySelector('.rich-copy-ghost [data-copy-line="' + index + '"]');
      if (!ink || !reference) return Infinity;
      const textNode = (element: Element) => document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode();
      const a = textNode(ink), b = textNode(reference);
      if (!a || !b) return Infinity;
      const match = /[\p{L}\p{N}]/u.exec(a.textContent ?? '');
      if (!match) return Infinity;
      const rect = (node: Node) => {
        const range = document.createRange(); range.setStart(node, match.index); range.setEnd(node, match.index + match[0].length);
        return range.getBoundingClientRect();
      };
      const left = rect(a), right = rect(b);
      return Math.max(Math.abs(left.x - right.x), Math.abs(left.y - right.y));
    }, line)).toBeLessThanOrEqual(1);
  }
  await expect.poll(() => localText(page)).toContain('AN THỔ ĐỊA CHÂN NGÔN');
  const stored = await localText(page);
  await ghost.click();
  await expect(page.locator('#copy-source-text')).toBeVisible();
  await expect(editor.locator('[data-copy-line]')).toHaveCount(1);
  await expect(editor).toContainText('AN THỔ ĐỊA CHÂN NGÔN');
  expect(await localText(page)).toBe(stored);
  await ghost.click();
  await expectReferenceAbsent(page);
  expect(await localText(page)).toBe(stored);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await beginScriptureCopying(page);
  await expectReferenceAbsent(page);
  await expect(editor).toContainText('AN THỔ ĐỊA CHÂN NGÔN');
  expect(await localText(page)).toBe(stored);
});

test('ordinary writing stays freeform while the reference follows unaccented words with a filled highlight', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const editor = editorFor(page);
  const prefix = 'TỊNH KHẨU NGHIỆP CHƠN NGÔN\n Tu rị tu rị, ma ha tu rị tu tu rị, ta bà ha.\n TỊNH TAM NGHIỆP CHÂN NGÔN\n Án ta phạ bà phạ, truật đà ta phạ, đạt mạ ta phạ, bà phạ truật độ hám.\n';
  await editor.pressSequentially(prefix);
  let suffix = '';
  for (const [chunk, word] of [['Tinh', 'TỊNH'], [' PHAP', 'PHÁP'], [' GIOI', 'GIỚI'], [' CHAN', 'CHÂN'], [' NGON', 'Án'], ['\nAN', 'Án'], [' lam,', 'lam'], [' toa', 'tóa'], [' ha', 'AN'], ['\nan', 'AN'], [' th', 'THỔ'], ['o', 'THỔ']] as const) {
    await editor.pressSequentially(chunk);
    suffix += chunk;
    await expect.poll(() => localText(page).then(text => text.replaceAll('\u00a0', ' ').endsWith(suffix))).toBe(true);
    await expect(editor.locator('[data-copy-line]')).toHaveCount(1);
    await expect(editor.locator('[data-copy-line]')).toHaveCSS('text-align', 'left');
    await expect(page.locator('#copy-source-text .source-word--current')).toHaveText(word);
  }
  const highlighted = page.locator('#copy-source-text .source-word--current');
  await expect(highlighted).toHaveCSS('text-decoration-line', 'none');
  expect(await highlighted.evaluate(node => getComputedStyle(node).backgroundColor))
    .not.toBe(await page.locator('#copy-source-text .source-line--current').evaluate(node => getComputedStyle(node).backgroundColor));
  await expect(editor.locator('strong')).toHaveCount(0);
  const stored = await localText(page);
  const ghost = page.getByRole('button', { name: 'Chữ mờ', exact: true });
  await ghost.click();
  await expectReferenceAbsent(page);
  await ghost.click();
  await expect(editor.locator('[data-copy-line]')).toHaveCount(1);
  await expect(editor).toContainText('AN lam, toa ha');
  expect(await localText(page)).toBe(stored);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await beginScriptureCopying(page);
  await expect(editor.locator('[data-copy-line]')).toHaveCount(1);
  await expect(editor).toContainText('an tho');
  expect(await localText(page)).toBe(stored);
});

test('normal reference resumes at the typed chant after ghost mode with an omitted title', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const typed = 'TỊNH KHẨU NGHIỆP CHƠN NGÔN\n Tu rị tu rị, ma ha tu rị tu tu rị, ta bà ha.\n TỊNH TAM NGHIỆP CHÂN NGÔN\n Án ta phạ bà phạ, truật đà ta phạ, đạt mạ ta phạ, bà phạ truật độ hám.\nan lam ';
  const editor = editorFor(page);
  await editor.pressSequentially(typed);
  await expect.poll(() => localText(page)).toContain('an lam');
  const stored = await localText(page);
  const ghost = page.getByRole('button', { name: 'Chữ mờ', exact: true });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await ghost.click();
    await expectReferenceAbsent(page);
    await ghost.click();
    const source = page.locator('#copy-source-text');
    const current = source.locator('.source-word--current');
    await expect(current).toHaveText('lam');
    const chant = editor.locator('[data-copy-line="0"]');
    await expect(chant).toContainText('an lam');
    await expect(chant).toHaveCSS('text-align', 'left');
    expect(await chant.evaluate(node => [...node.querySelectorAll('*')].every(child => getComputedStyle(child).textTransform !== 'uppercase'))).toBe(true);
    await expect.poll(() => current.evaluate(node => {
      const panel = node.closest('#copy-source-text')!.getBoundingClientRect();
      const word = node.getBoundingClientRect();
      return word.top >= panel.top && word.bottom <= panel.bottom;
    })).toBe(true);
    expect(await localText(page)).toBe(stored);
  }
});

test('reference highlights and scrolls along typed IME words after switching from ghost mode to normal text', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const ghostBtn = page.getByRole('button', { name: 'Chữ mờ', exact: true });
  await ghostBtn.click();
  await expect(ghostBtn).toHaveAttribute('aria-pressed', 'true');
  await expectReferenceAbsent(page);

  const editor = editorFor(page);
  await editor.click();
  await editor.pressSequentially('TỊNH KHẨU NGHIỆP CHƠN NGÔN');
  await expect(editor).toHaveText('TỊNH KHẨU NGHIỆP CHƠN NGÔN');

  // Switch from Chữ mờ to normal text (Chữ thường)
  await ghostBtn.click();
  await expect(ghostBtn).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.rich-copy-ghost')).toHaveCount(0);
  await expect(page.locator('#copy-source-text')).toBeVisible();
  await expect(editor).toHaveText('TỊNH KHẨU NGHIỆP CHƠN NGÔN');

  // Type subsequent words continuously in IME composition mode (without idle gaps resetting composing=false)
  const words = normalizeCopyText(book.chapters[0].blocks[0]).split(' ').slice(5, 72);
  await editor.evaluate((node, additions) => {
    node.focus();
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(node);
    range.collapse(false);
    sel?.removeAllRanges();
    sel?.addRange(range);
    node.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    const chunk = ' ' + additions.join(' ');
    const targetNode = node.querySelector('span')?.lastChild ?? node;
    if (targetNode.nodeType === 3) (targetNode as Text).appendData(chunk);
    else targetNode.appendChild(document.createTextNode(chunk));
    const endRange = document.createRange();
    endRange.selectNodeContents(node);
    endRange.collapse(false);
    sel?.removeAllRanges();
    sel?.addRange(endRange);
    node.dispatchEvent(new InputEvent('input', { inputType: 'insertCompositionText', data: chunk, bubbles: true }));
  }, words);

  const source = page.locator('#copy-source-text');
  const lastWord = words.at(-1)!;
  await expect(source.locator('.source-word--current')).toContainText(new RegExp(lastWord, 'i'));
  await expect.poll(() => source.evaluate(node => node.scrollTop)).toBeGreaterThan(20);
});

// Real app shell/CSS regression; native flags model layout only, not native plugins.
test.describe('copying chooser header spacing', () => {
  const shells = [
    { name: 'web', native: false, safeTop: 0 },
    { name: 'native Android CSS', native: true, safeTop: 48 },
    { name: 'native iOS CSS', native: true, safeTop: 59 },
  ] as const;
  for (const width of [375, 390]) for (const shell of shells) for (const theme of ['light', 'dark'] as const) {
    test('chooser follows the actual header at ' + width + 'px / ' + shell.name + ' / ' + theme, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/tu-tap/chep-kinh', { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('start-copying')).toBeEnabled();
      await page.evaluate(async ({ native, safeTop, theme }) => {
        const root = document.documentElement;
        root.dataset.nativeApp = String(native);
        root.style.setProperty('--app-safe-top', String(safeTop) + 'px');
        root.dataset.theme = theme;
        await document.fonts.ready;
        window.scrollTo(0, 0);
      }, { native: shell.native, safeTop: shell.safeTop, theme });
      const header = page.locator('.qts-shell > .qts-nav');
      await expect(header).toBeVisible();
      await expect(page.locator('.tt-topbar')).toHaveCount(0);
      await expect(page.locator('.copy-page:not(.copy-writing) .choose-header')).toBeVisible();
      await expect(page.locator('.books')).toBeVisible();
      const geometry = await page.evaluate(() => {
        const header = document.querySelector<HTMLElement>('.qts-shell > .qts-nav')!;
        const chooser = document.querySelector<HTMLElement>('.copy-page:not(.copy-writing) .choose-header')!;
        const eyebrow = chooser.querySelector<HTMLElement>('.eyebrow')!;
        const headerRect = header.getBoundingClientRect();
        const chooserRect = chooser.getBoundingClientRect();
        const eyebrowRect = eyebrow.getBoundingClientRect();
        return {
          headerPosition: getComputedStyle(header).position,
          headerBottom: headerRect.bottom,
          chooserTop: chooserRect.top,
          eyebrowTop: eyebrowRect.top,
          contentGap: chooserRect.top - headerRect.bottom,
          eyebrowGap: eyebrowRect.top - headerRect.bottom,
          inlineLeading: eyebrowRect.top - chooserRect.top,
          lineHeight: Number.parseFloat(getComputedStyle(chooser).lineHeight),
          pageSpace: Number.parseFloat(getComputedStyle(chooser).getPropertyValue('--space-page')),
          scrollY: window.scrollY,
        };
      });
      expect(['static', 'relative', 'sticky']).toContain(geometry.headerPosition);
      expect(geometry.scrollY).toBe(0);
      expect(geometry.pageSpace).toBeGreaterThan(0);
      expect(geometry.contentGap).toBeGreaterThanOrEqual(-1);
      expect(geometry.contentGap).toBeLessThanOrEqual(geometry.pageSpace + 1);
      // Inline text ink may begin below its block line box; no second header may be reserved.
      expect(geometry.inlineLeading).toBeGreaterThanOrEqual(-1);
      expect(geometry.inlineLeading).toBeLessThanOrEqual(geometry.lineHeight);
      expect(geometry.eyebrowGap).toBeLessThanOrEqual(geometry.pageSpace + Math.max(0, geometry.inlineLeading) + 1);
    });
  }
});


test('reference contents keeps fifteen sections and modal dismissal preserves the draft while selection opens its actual chapter', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const requests: string[] = [];
  page.on('request', request => { if (new URL(request.url()).pathname === '/api/practice/copying') requests.push(request.method()); });
  await open(page);
  const editor = editorFor(page);
  const typed = 'Nam mô Phật';
  await editor.pressSequentially(typed);
  await expect.poll(() => localText(page)).toBe(typed);
  const originalBlock = await localBlock(page);
  const originalDraft = await localDraft(page);
  const closingDraft = await localDraft(page, 13);
  const source = page.locator('#copy-source-text');
  const originalReference = await source.textContent();
  const counter = page.locator('output.reference-counter');
  const trigger = page.getByRole('button', { name: 'Mục lục', exact: true });
  await expect(counter).toHaveText('Phẩm 1/15');
  await expect(page.locator('.source-heading select')).toHaveCount(0);
  await trigger.focus();
  let toc = await openCopyReferenceToc(page);
  const rows = () => toc.getByRole('navigation', { name: 'Mục lục kinh mẫu', exact: true }).getByRole('button');
  await expect(rows()).toHaveCount(15);
  await expect(rows().first()).toHaveAttribute('aria-current', 'true');
  await expect(toc.getByText('Đang xem', { exact: true })).toHaveCount(1);
  expect(await toc.evaluate(node => (node as HTMLDialogElement).open && node.matches(':modal'))).toBe(true);
  await toc.getByRole('button', { name: 'Đóng', exact: true }).click();
  await expect(toc).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(counter).toHaveText('Phẩm 1/15');
  toc = await openCopyReferenceToc(page);
  await toc.press('Escape');
  await expect(toc).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page.locator('.copy-writing')).toBeVisible();
  await expect(counter).toHaveText('Phẩm 1/15');
  expect(await localDraft(page)).toEqual(originalDraft);
  await chooseCopyReference(page, 14, 13);
  await expect(counter).toHaveText('Phẩm 14/15');
  await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[12].title);
  await expect.poll(() => localBlock(page, 13)).toBe(9);
  await expect.poll(() => source.textContent()).not.toBe(originalReference);
  toc = await openCopyReferenceToc(page);
  await expect(rows()).toHaveCount(15);
  await expect(rows().nth(13)).toHaveAttribute('aria-current', 'true');
  await expect(rows().last()).not.toHaveAttribute('aria-current', 'true');
  await expect(toc.locator('nav button[aria-current="true"]')).toHaveCount(1);
  await expect(toc.getByText('Đang xem', { exact: true })).toHaveCount(1);
  await toc.getByRole('button', { name: 'Đóng', exact: true }).click();
  await expect(toc).toHaveCount(0);
  await expect(editor).toHaveText('');
  expect(await localText(page)).toBe(typed);
  expect(await localBlock(page)).toBe(originalBlock);
  expect(await localDraft(page)).toEqual(originalDraft);
  expect(await localDraft(page, 13)).toEqual({ ...closingDraft, block: 9 });
  expect(requests).toEqual([]);
});

for (const profile of [
  { name: '375px web portrait', width: 375, height: 812, native: false, safeTop: 0 },
  { name: '390px web portrait', width: 390, height: 844, native: false, safeTop: 0 },
  { name: 'native CSS landscape', width: 844, height: 390, native: true, safeTop: 24 },
]) {
  test('continuous mobile writing keeps the full 20 control visible: ' + profile.name, async ({ page }) => {
    await page.setViewportSize({ width: profile.width, height: profile.height });
    await open(page);
    // CSS native scope only; no plugin bridge or remote backend is introduced.
    await page.evaluate(({ native, safeTop }) => {
      document.documentElement.dataset.nativeApp = String(native);
      document.documentElement.style.setProperty('--app-safe-top', String(safeTop) + 'px');
    }, profile);
    const tools = page.locator('.editor-tools-trigger');
    if (await tools.isVisible()) await tools.click();
    const mode = page.locator('.editor-scroll-mode-toggle');
    await expect(mode).toHaveAttribute('aria-pressed', 'true');
    await expect(mode).toBeHidden();
    await expect(page.locator('.editor-pages')).toHaveCount(0);
    const size = page.locator('.compact-editor-display .size-select-btn');
    await expect(size).toHaveAccessibleName('Cỡ chữ bản chép: 20px');
    await expect(size.locator('.btn-text')).toHaveText('20');
    await expect(size).toBeInViewport();
    const geometry = await size.evaluate(button => {
      const label = button.querySelector<HTMLElement>('.btn-text')!;
      const arrow = button.querySelector('svg')!;
      const control = button.getBoundingClientRect(), digits = label.getBoundingClientRect(), icon = arrow.getBoundingClientRect();
      return { width: control.width, height: control.height, textWidth: label.clientWidth, textScrollWidth: label.scrollWidth,
        left: control.left, right: control.right, digitsLeft: digits.left, digitsRight: digits.right, arrowLeft: icon.left };
    });
    expect(geometry.width).toBeGreaterThanOrEqual(64);
    expect(geometry.height).toBeGreaterThanOrEqual(44);
    expect(geometry.textScrollWidth - geometry.textWidth).toBeLessThanOrEqual(1);
    expect(geometry.digitsLeft).toBeGreaterThanOrEqual(geometry.left);
    expect(geometry.digitsRight).toBeLessThanOrEqual(geometry.right);
    expect(geometry.digitsRight).toBeLessThanOrEqual(geometry.arrowLeft + 1);
    const typed = longImperfectDraft();
    await editorFor(page).fill(typed);
    await expect.poll(() => localText(page)).toBe(typed);
    await expect(mode).toHaveAttribute('aria-pressed', 'true');
    await expect(mode).toBeHidden();
    await expect(page.locator('.editor-pages')).toHaveCount(0);
  });
}

test('PC writing can switch between pages and continuous mode without changing the draft', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  const mode = page.getByRole('button', { name: 'Cuộn liên tục', exact: true });
  await expect(mode).toBeVisible();
  await expect(mode).toHaveAttribute('aria-pressed', 'true');
  const typed = 'Nam mô Địa Tạng Bồ Tát';
  await editorFor(page).pressSequentially(typed);
  await expect.poll(() => localText(page)).toBe(typed);
  await mode.click();
  await expect(mode).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.editor-pages')).toBeVisible();
  await expect(page.locator('.editor-pages output')).toHaveText(/^\d+\/\d+$/);
  expect(await localText(page)).toBe(typed);
  await mode.click();
  await expect(mode).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.editor-pages')).toHaveCount(0);
  expect(await localText(page)).toBe(typed);
});

test.describe('compact Normal keyboard layout', () => {
  test.use({ hasTouch: true });
  for (const profile of [
    { width: 411, fullHeight: 916, keyboardHeight: 526, minPaperHeight: 250 },
    { width: 375, fullHeight: 812, keyboardHeight: 265, minPaperHeight: 95 },
  ]) {
    test(`keeps the draft and relocated actions reachable at ${profile.width}x${profile.keyboardHeight}`, async ({ page }) => {
      // Giữ cửa sổ browser thường để mô phỏng resize do bàn phím, tránh race fullscreen native.
      await page.addInitScript(() => { Element.prototype.requestFullscreen = async () => {}; });
      await page.setViewportSize({ width: profile.width, height: profile.fullHeight });
      await page.goto('/tu-tap/chep-kinh', { waitUntil: 'domcontentloaded' });
      await beginScriptureCopying(page, 'normal');
      await page.evaluate(async () => { if (document.fullscreenElement) await document.exitFullscreen(); });
      const editor = editorFor(page);
      const typed = 'tinh khau nghiep chon ngon\ntu ri tu ri, ma ha tu ri';
      await editor.fill(typed);
      await expect.poll(() => localText(page)).toBe(typed);
      await editor.focus();
      await page.setViewportSize({ width: profile.width, height: profile.keyboardHeight });
      const workspace = page.getByTestId('copying-page');
      await expect(workspace).toHaveClass(/\bnormal-keyboard\b/);
      await expect(page.locator('.copy-session-actions')).toBeHidden();
      await expect(page.locator('.review-actions')).toBeHidden();
      for (const theme of ['light', 'dark']) {
        await page.evaluate(value => document.documentElement.dataset.theme = value, theme);
        const bounds = (await page.locator('.rich-copy-container').boundingBox())!;
        expect(bounds.height).toBeGreaterThan(profile.minPaperHeight);
        expect(bounds.y + bounds.height).toBeLessThanOrEqual(profile.keyboardHeight + 1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
        const hitTargets = await workspace.locator('.writing-bar button, .source-heading button, .editor-heading button').evaluateAll(nodes =>
          nodes.map(node => node.getBoundingClientRect()).filter(rect => rect.width && rect.height)
            .every(rect => rect.width >= 44 && rect.height >= 44));
        expect(hitTargets).toBe(true);
        await expect.poll(() => localText(page)).toBe(typed);
      }
      await expect.poll(() => page.locator('#copy-source-text').evaluate(panel => {
        const word = panel.querySelector('.source-word--current');
        if (!word) return false;
        const view = panel.getBoundingClientRect(), current = word.getBoundingClientRect();
        return current.top >= view.top - 1 && current.bottom <= view.bottom + 1;
      })).toBe(true);
      const trigger = page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true });
      await trigger.click();
      const options = page.getByRole('dialog', { name: 'Cài đặt chép kinh', exact: true });
      await expect(options).toBeVisible();
      await expect(options.getByRole('button', { name: 'Kết thúc chép', exact: true })).toBeVisible();
      await expect(page.locator('.copy-session-actions')).toHaveAttribute('inert', '');
      await expect(page.locator('.writing-grid')).toHaveAttribute('inert', '');
      await options.getByRole('button', { name: 'Rà soát đoạn này', exact: true }).click();
      const review = page.getByRole('dialog', { name: 'Rà soát đoạn này', exact: true });
      await expect(review).toBeVisible();
      await expect(options).toBeHidden();
      await review.getByRole('button', { name: 'Đóng rà soát', exact: true }).click();
      await expect(trigger).toBeFocused();
      await trigger.click();
      await options.getByRole('button', { name: 'Kết thúc chép', exact: true }).click();
      const finish = page.getByRole('dialog', { name: 'Kết thúc lượt chép?', exact: true });
      await expect(finish).toBeVisible();
      await expect(options).toBeHidden();
      await finish.getByRole('button', { name: 'Chép tiếp', exact: true }).click();
      await expect(trigger).toBeFocused();
      await page.setViewportSize({ width: profile.width, height: profile.fullHeight });
      await expect(workspace).not.toHaveClass(/\bnormal-keyboard\b/);
      await expect(page.locator('.copy-session-actions')).toBeVisible();
      await expect(page.locator('.review-actions')).toBeVisible();
      expect(await localText(page)).toBe(typed);
    });
  }
});
