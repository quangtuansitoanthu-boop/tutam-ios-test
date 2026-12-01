import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import diaTang from '../../src/lib/data/scripture-copying/dia-tang.json' with { type: 'json' };
import phapHoa from '../../src/lib/data/scripture-copying/phap-hoa.json' with { type: 'json' };
import langNghiem from '../../src/lib/data/scripture-copying/lang-nghiem.json' with { type: 'json' };
import duocSu from '../../src/lib/data/scripture-copying/duoc-su.json' with { type: 'json' };
import layouts from '../../src/lib/data/scripture-copying/layouts.json' with { type: 'json' };
import { copySourceText } from '../../src/lib/domain/practice/copying-formatting';
import { buildCopyReferenceSections, projectCopyReferenceSection } from '../../src/lib/domain/practice/copying-reference';
import { withoutCopyNotes, type CopyBook } from '../../src/lib/domain/practice/scripture-copying';
import { chooseCopyReference, deferStartupNotification, openCopyReferenceToc } from './runtime-helpers';

interface ReaderChapter { so_thu_tu: number; tieu_de: string; noi_dung: string }
interface StoredDraft {
  sutraId: string; chapter: number; sourceVersion: string; runId: string; block: number;
  texts: string[]; savedTexts: string[]; pending: unknown; revision: number;
}
const sha = (value: string) => createHash('sha256').update(value).digest('hex');
const words = (text: string) => (text.replace(/\{align:(?:left|center|right|justify)\|/gu, '')
  .replace(/[{}]/gu, '').replace(/\*\*/gu, '').replace(/\(C\)/gu, '').normalize('NFC').toLocaleLowerCase('vi')
  .match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).join(' ');
// These sections start inside a shared stored block. A fresh prefix remains on its left side.
const actualSectionIndex = (bookId: string, index: number) => bookId === 'dia-tang' && (index === 1 || index === 14) ? index - 1 : index;

async function drafts(page: Page): Promise<StoredDraft[]> {
  return page.evaluate(() => new Promise<StoredDraft[]>((resolve, reject) => {
    const request = indexedDB.open('tutam-scripture-copying-v1');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction('drafts');
      const read = transaction.objectStore('drafts').getAll();
      transaction.oncomplete = () => {
        // Book-run manifests share this store but have no chapter cursor or text arrays.
        resolve((read.result as unknown[]).filter((value): value is StoredDraft => {
          const draft = value as Partial<StoredDraft> | null;
          return !!draft && typeof draft.sutraId === 'string' && typeof draft.sourceVersion === 'string'
            && typeof draft.runId === 'string' && Number.isSafeInteger(draft.chapter) && (draft.chapter ?? 0) > 0
            && Array.isArray(draft.texts) && draft.texts.every(text => typeof text === 'string')
            && Array.isArray(draft.savedTexts) && draft.savedTexts.every(text => typeof text === 'string')
            && Number.isSafeInteger(draft.block) && (draft.block ?? -1) >= 0 && (draft.block ?? -1) < draft.texts.length
            && Number.isSafeInteger(draft.revision) && (draft.revision ?? -1) >= 0;
        }));
        db.close();
      };
      transaction.onerror = () => { reject(transaction.error); db.close(); };
    };
  }));
}

async function expectSavedDraftsPreserved(page: Page, before: StoredDraft[]) {
  const after = await drafts(page);
  for (const saved of before) {
    const retained = after.find(row => row.sutraId === saved.sutraId && row.chapter === saved.chapter
      && row.sourceVersion === saved.sourceVersion && row.runId === saved.runId);
    expect(retained, `Keep the saved run for ${saved.sutraId}/${saved.chapter}`).toBeDefined();
    const { block: previousCursor, ...previousPayload } = saved;
    const { block: currentCursor, ...currentPayload } = retained!;
    expect(Number.isSafeInteger(previousCursor) && Number.isSafeInteger(currentCursor)).toBe(true);
    expect(currentPayload).toEqual(previousPayload);
  }
}

test.beforeEach(async ({ page }) => {
  await deferStartupNotification(page);
});

for (const [book, count] of [[diaTang, 15], [phapHoa, 28], [langNghiem, 10], [duocSu, 1]] as const) {
  test(`${book.id}: complete reader TOC opens the matching draft and preserves saved text`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 844 });
    await page.goto('/tu-tap/chep-kinh');
    await expect(page.locator('.books button')).toHaveCount(4);
    await page.locator('.books button').filter({ hasText: new RegExp(book.title, 'i') }).click();
    await expect(page.getByTestId('copying-preparation')).toBeVisible();
    await page.getByTestId('confirm-copying-guide').click();
    const modeHeading = page.getByRole('heading', { name: /^(Chọn cách chép kinh|Choose how to copy)$/ });
    await expect(modeHeading.or(page.locator('#copy-text'))).toBeVisible();
    if (await modeHeading.isVisible()) {
      await page.getByRole('radio', { name: /^(Chép chữ thường|Free writing)/ }).check();
      await page.getByRole('button', { name: /^(Bắt đầu chép|Start copying)$/ }).click();
    }
    const toc = await openCopyReferenceToc(page);
    await expect(toc.getByRole('navigation', { name: 'Mục lục kinh mẫu', exact: true }).getByRole('button')).toHaveCount(count);
    await toc.evaluate(element => {
      const dialog = element as HTMLDialogElement, close = dialog.close;
      dialog.close = function (...args) {
        if (this.open) document.documentElement.dataset.copyTocClosedConnected = String(this.isConnected);
        return close.apply(this, args);
      };
    });
    await toc.getByRole('button', { name: 'Đóng', exact: true }).click();
    await expect(toc).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('data-copy-toc-closed-connected', 'true');
    await expect(page.locator('#copy-text')).toHaveAttribute('data-has-ghost', 'false');
    await expect(page.getByRole('button', { name: 'Tùy chọn và bản đã lưu', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Lưu lên máy chủ', exact: true })).toBeVisible();

    const prefix = copySourceText(book.chapters[0].blocks[0]).slice(0, 45).trimEnd();
    await page.locator('#copy-text').pressSequentially(prefix);
    await expect.poll(async () => (await drafts(page))
      .find(row => row.sutraId === book.id && row.chapter === 1)?.texts[0]).toBe(prefix);
    const before = await drafts(page);
    const requests: string[] = [];
    page.on('request', request => {
      const pathname = new URL(request.url()).pathname;
      if (pathname === '/api/practice/copying' || pathname.startsWith('/api/practice/copying/')) requests.push(request.method());
    });

    const chapters = (JSON.parse(readFileSync(new URL(`../../static/offline-data/chapters/${book.articleId}.json`, import.meta.url), 'utf8')) as ReaderChapter[])
      .sort((left, right) => left.so_thu_tu - right.so_thu_tu);
    expect(chapters).toHaveLength(count);
    const sections = buildCopyReferenceSections(book as CopyBook);
    expect(sections).toHaveLength(count);
    const readerWords = await page.evaluate(htmls => htmls.map(html => {
      const document = new DOMParser().parseFromString(html, 'text/html');
      const parts: string[] = [];
      const blockTags = new Set(['P', 'DIV', 'BR', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'TR']);
      const walk = (node: Node) => {
        if (node.nodeType === Node.TEXT_NODE) { parts.push(node.textContent ?? ''); return; }
        if (node instanceof Element && ['SCRIPT', 'STYLE'].includes(node.tagName)) return;
        const block = node instanceof Element && blockTags.has(node.tagName);
        if (block) parts.push(' ');
        node.childNodes.forEach(walk);
        if (block) parts.push(' ');
      };
      walk(document.body);
      return (parts.join('').replace(/\{align:(?:left|center|right|justify)\|/gu, '')
        .replace(/[{}]/gu, '').replace(/\*\*/gu, '').replace(/\(C\)/gu, '').normalize('NFC').toLocaleLowerCase('vi')
        .match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).join(' ');
    }), chapters.map(chapter => chapter.noi_dung));
    for (const [index, chapter] of chapters.entries()) {
      // Cover every full reader source, including both sides of shared-block boundaries.
      const projection = projectCopyReferenceSection(book as CopyBook, sections[index], layouts[book.id as keyof typeof layouts]);
      const projected = projection.lines.map(line => line.parts.map(part => part.text).join('')).join('\n');
      expect({ section: chapter.tieu_de, words: sha(words(projected)) })
        .toEqual({ section: chapter.tieu_de, words: sha(readerWords[index]) });
      const contents = await openCopyReferenceToc(page);
      const entry = contents.getByRole('navigation', { name: 'Mục lục kinh mẫu', exact: true }).getByRole('button').nth(index);
      await expect(entry.locator('span')).toContainText(`${index + 1}. ${chapter.tieu_de}`);
      const beforeNavigation = await drafts(page);
      const visibleIndex = actualSectionIndex(book.id, index);
      await chooseCopyReference(page, index, visibleIndex);
      await expect(page.locator('#copy-text')).toHaveAttribute('aria-readonly', 'false');
      await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[sections[index].chapter - 1].title);
      expect({ section: chapters[visibleIndex].tieu_de, words: sha(words(await page.locator('#copy-source-text').innerText())) })
        .toEqual({ section: chapters[visibleIndex].tieu_de, words: sha(readerWords[visibleIndex]) });
      const saved = (await drafts(page)).find(row => row.sutraId === book.id && row.chapter === sections[index].chapter && row.sourceVersion === book.version);
      const activeBlock = saved?.block ?? 0;
      expect(sections[index].ranges.some(range => range.block === activeBlock)).toBe(true);
      await expect(page.locator('#copy-text')).toHaveText(saved?.texts[activeBlock] ?? '', { useInnerText: false });
      await expectSavedDraftsPreserved(page, beforeNavigation);
    }
    const selectedToc = await openCopyReferenceToc(page);
    const lastVisibleIndex = actualSectionIndex(book.id, count - 1);
    const selectedEntry = selectedToc.getByRole('navigation', { name: 'Mục lục kinh mẫu', exact: true }).getByRole('button').nth(lastVisibleIndex);
    await expect(selectedEntry).toHaveAttribute('aria-current', 'true');
    await expect(selectedEntry.locator('small')).toHaveText('Đang xem');
    await selectedToc.getByRole('button', { name: 'Đóng', exact: true }).click();
    await expect(selectedToc).toHaveCount(0);
    await expectSavedDraftsPreserved(page, before);
    expect(requests).toEqual([]);
    await page.getByRole('button', { name: 'Chữ mờ', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Chữ mờ', exact: true })).toHaveAttribute('aria-pressed', 'true');
    const lastSection = sections[count - 1];
    const ghostDraft = (await drafts(page)).find(row => row.sutraId === book.id && row.chapter === lastSection.chapter && row.sourceVersion === book.version);
    const ghostBlock = ghostDraft?.block ?? 0;
    const canonicalBlock = withoutCopyNotes(copySourceText(book.chapters[lastSection.chapter - 1].blocks[ghostBlock]), '');
    expect(words((await page.locator('.rich-copy-ghost').textContent()) ?? '')).toBe(words(canonicalBlock));
    // Enabling the existing ghost mode may canonicalize a matching prefix.
    const typedAfterGhost = (await page.locator('#copy-text').textContent()) ?? '';
    if (typedAfterGhost) await expect.poll(async () => (await drafts(page))
      .find(row => row.sutraId === book.id && row.chapter === lastSection.chapter && row.sourceVersion === book.version)?.texts[ghostBlock]).toBe(typedAfterGhost);
    const afterGhost = await drafts(page);
    await expect(page.locator('.source-panel')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Mục lục', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Chữ mờ', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Chữ mờ', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#copy-source-text')).toBeVisible();
    await expectSavedDraftsPreserved(page, afterGhost);
    // Returning between sections restores their own drafts instead of rewriting earlier text.
    for (const index of [0, count - 1]) {
      const beforeNavigation = await drafts(page);
      await chooseCopyReference(page, index, actualSectionIndex(book.id, index));
      await expect(page.locator('#copy-text')).toHaveAttribute('aria-readonly', 'false');
      await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[sections[index].chapter - 1].title);
      await expectSavedDraftsPreserved(page, beforeNavigation);
    }
    expect(requests).toEqual([]);
    expect(await page.locator('#copy-source-text').evaluate(element => getComputedStyle(element).fontFamily)).toContain('Bookerly');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}
