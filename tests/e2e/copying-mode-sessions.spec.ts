import { readFileSync } from 'node:fs';
import { normalizeCopyText } from '../../src/lib/domain/practice/scripture-copying';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { beginScriptureCopying, chooseCopyReference, deferStartupNotification } from './runtime-helpers';

const editor = (page: Page) => page.getByRole('textbox', { name: 'Tự gõ bản chép của bạn', exact: true });
const version = 'word-rev2-400aa28e606f74278649';
const draftKey = (chapter = 1) => `tt_copy_v1:guest:dia-tang:${version}:${chapter}`;
const manifestKey = `tt_copy_book_v1:guest:dia-tang:${version}`;
async function read(page: Page, key: string) {
  return page.evaluate(key => new Promise<Record<string, unknown> | undefined>((resolve, reject) => {
    const request = indexedDB.open('tutam-scripture-copying-v1', 1);
    request.onsuccess = () => {
      const db = request.result, tx = db.transaction('drafts', 'readonly'), value = tx.objectStore('drafts').get(key);
      tx.oncomplete = () => { resolve(value.result); db.close(); }; tx.onerror = () => reject(tx.error);
    };
    request.onerror = () => reject(request.error);
  }), key);
}
async function open(page: Page, mode: 'normal' | 'ghost') {
  await deferStartupNotification(page);
  await page.goto('/tu-tap/chep-kinh');
  await expect(page.getByTestId('start-copying')).toBeEnabled();
  await beginScriptureCopying(page, mode);
  await expect(editor(page)).toBeVisible();
}
async function expectBalancedActions(dialog: Locator) {
  const buttons=dialog.locator('.copy-save-actions > button');
  await expect(buttons).toHaveCount(2);
  const boxes=await buttons.evaluateAll(nodes=>nodes.map(node=>{
    const rect=node.getBoundingClientRect();
    return {width:rect.width,height:rect.height,overflow:node.scrollWidth>node.clientWidth+1};
  }));
  expect(boxes[0].width).toBeCloseTo(boxes[1].width,0);
  expect(boxes[0].height).toBeCloseTo(boxes[1].height,0);
  for(const box of boxes){expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);expect(box.overflow).toBe(false);}
}
async function end(page: Page) {
  await page.getByRole('button', { name: 'Kết thúc chép', exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Kết thúc lượt chép?', exact: true });
  await expect(dialog).toContainText('bạn sẽ phải chép lại từ đầu');
  await expect(dialog).toContainText('Bản cũ vẫn được giữ để xem lại.');
  // The writing gesture requests fullscreen; restore the browser before responsive checks.
  await page.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen();});
  for(const width of [375,1440])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:900});
    await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
    await expectBalancedActions(dialog);
  }
  await dialog.getByRole('button', { name: 'Kết thúc chép', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Đã kết thúc lượt chép', exact: true })).toBeVisible();
}

test('a copying mode is required before the first keystroke', async ({ page }) => {
  await deferStartupNotification(page);
  await page.goto('/tu-tap/chep-kinh');
  await page.getByTestId('start-copying').click();
  await page.getByTestId('confirm-copying-guide').click();
  await expect(page.getByRole('heading', { name: 'Chọn cách chép kinh', exact: true })).toBeVisible();
  await expect(editor(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Bắt đầu chép', exact: true })).toBeDisabled();
  for (const width of [375, 1440]) for (const theme of ['light', 'dark']) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  await page.getByRole('radio', { name: /^Chép chữ mờ/ }).check();
  await page.getByRole('radio', { name: /^Chép chữ thường/ }).check();
  await expect(page.getByRole('radio', { name: /^Chép chữ mờ/ })).not.toBeChecked();
  await page.getByRole('button', { name: 'Bắt đầu chép', exact: true }).click();
  await expect(editor(page)).toHaveAttribute('data-has-ghost', 'false');
  await expect(page.getByRole('button', { name: 'Chữ mờ', exact: true })).toHaveCount(0);
});

test('normal mode stays locked across chapters and reopening; ending keeps exact archived copies and starts empty', async ({ page }) => {
  test.setTimeout(90_000);
  const writes: string[] = [];
  page.on('request', request => { if (request.method() !== 'GET' && new URL(request.url()).pathname.startsWith('/api/practice/copying')) writes.push(request.method()); });
  await open(page, 'normal');
  const raw = 'TỊNH KHẨU NGHIỆP CHƠN NGÔN\nTu rị tu rị, ma ha tu rị tu tu rị, ta bà ha.\nTỊNH TAM NGHIỆP CHÂN NGÔN\nÁn ta phạ bà phạ, truật đà ta phạ, đạt mạ ta phạ, bà phạ truật độ hám.\nTinh PHAP GIOI CHAN NG ngon\nan lam toa ha\n\n\nan tho';
  await editor(page).pressSequentially(raw);
  await expect.poll(async () => (await read(page, draftKey()))?.texts).toEqual([raw, ...Array(41).fill('')]);
  await expect(editor(page).locator('[data-copy-line]').first()).toHaveCSS('text-align', 'left');
  await expect(page.locator('.source-word--current')).toHaveText('THỔ');
  await expect(page.locator('.source-word--current')).toHaveCSS('text-decoration-line', 'none');
  await page.getByRole('button', { name: 'Kết thúc chép', exact: true }).first().click();
  await page.getByRole('dialog', { name: 'Kết thúc lượt chép?' }).getByRole('button', { name: 'Chép tiếp', exact: true }).click();
  expect((await read(page, draftKey()))?.texts).toEqual([raw, ...Array(41).fill('')]);
  await chooseCopyReference(page, 2);
  await editor(page).pressSequentially('KINH ĐỊA TẠNG');
  await chooseCopyReference(page, 0);
  await expect(editor(page)).toHaveText(raw);
  await page.reload();
  await beginScriptureCopying(page);
  await expect(page.getByRole('radio', { name: /^Chép chữ/ })).toHaveCount(0);
  await expect(editor(page)).toHaveText(raw);
  const before = await read(page, draftKey()), other = await read(page, draftKey(2)), manifest = await read(page, manifestKey);
  await end(page);
  expect(await read(page, draftKey() + ':run:' + before!.runId)).toEqual(before);
  expect(await read(page, draftKey(2) + ':run:' + other!.runId)).toEqual(other);
  expect((await read(page, manifestKey))?.runId).not.toBe(manifest!.runId);
  expect((await read(page, manifestKey))?.mode).toBeUndefined();
  await page.getByRole('button', { name: 'Bắt đầu lượt mới', exact: true }).click();
  await page.getByRole('radio', { name: /^Chép chữ mờ/ }).check();
  await page.getByRole('button', { name: 'Bắt đầu chép', exact: true }).click();
  await expect(editor(page)).toHaveAttribute('data-has-ghost', 'true');
  await expect(editor(page)).toHaveText('');
  await expect(page.locator('.source-panel')).toHaveCount(0);
  expect((await read(page, draftKey()))?.revision).toBe(0);
  expect(writes).toEqual([]);
});

test('fixed ghost mode rejects manual spacing and keeps its choice after reopening', async ({ page }) => {
  await open(page, 'ghost');
  await editor(page).pressSequentially('tinh');
  await expect(editor(page)).toHaveText('TỊNH');
  await editor(page).press('Space'); await editor(page).press('Enter');
  await expect(editor(page)).toHaveText('TỊNH');
  await editor(page).pressSequentially('khau');
  await expect(editor(page)).toHaveText('TỊNH KHẨU');
  await expect.poll(async () => ((await read(page, draftKey()))?.texts as string[])[0].trimEnd()).toBe('TỊNH KHẨU');
  await page.reload(); await beginScriptureCopying(page);
  await expect(editor(page)).toHaveAttribute('data-has-ghost', 'true');
  await expect(editor(page)).toHaveText('TỊNH KHẨU');
  expect((await read(page, manifestKey))?.mode).toBe('ghost');
  await expect(page.getByRole('button', { name: 'Chữ mờ', exact: true })).toHaveCount(0);
});


test('Ghost resumes typing after an actual click just beyond the last ink glyph', async ({ page }) => {
  await open(page, 'ghost');
  await editor(page).pressSequentially('tinhkhau');
  await expect.poll(async () => ((await read(page, draftKey()))?.texts as string[])[0].trimEnd()).toBe('TỊNH KHẨU');
  await page.getByText('Chữ mờ · Đã chọn cho lượt này', {exact:true}).click();
  const ink = await editor(page).locator('[data-copy-typed]').last().boundingBox();
  expect(ink).not.toBeNull();
  await page.mouse.click(ink!.x + ink!.width + 2, ink!.y + ink!.height / 2);
  await editor(page).pressSequentially('nghiep');
  await expect.poll(async () => ((await read(page, draftKey()))?.texts as string[])[0].trimEnd()).toBe('TỊNH KHẨU NGHIỆP');
  await expect(editor(page)).toHaveText('TỊNH KHẨU NGHIỆP');
});

for (const scenario of ['normal', 'ghost', 'normal-ime'] as const) test(`finishing the final word in ${scenario} records exactly one whole-book credit and offers the next run`, async ({ page }) => {
  test.setTimeout(90_000);
  const mode = scenario === 'ghost' ? 'ghost' : 'normal';
  const source = JSON.parse(readFileSync(new URL('../../src/lib/data/scripture-copying/duoc-su.json', import.meta.url), 'utf8'));
  const key = `tt_copy_v1:guest:duoc-su:${source.version}:1`;
  const manifestKey = `tt_copy_book_v1:guest:duoc-su:${source.version}`;
  const logs = () => page.evaluate(() => JSON.parse(localStorage.getItem('quangtu_principal_v1:anonymous:tt_practice_logs_v1') || '[]').filter((log: {type:string}) => log.type === 'Chép kinh'));
  await deferStartupNotification(page);
  async function resume() {
    await page.goto('/tu-tap/chep-kinh');
    await expect(page.locator('.books button').last()).toBeEnabled();
    await page.locator('.books button').filter({ hasText: 'KINH DƯỢC SƯ' }).click();
    await expect(page.getByTestId('confirm-copying-guide')).toBeEnabled();
    await page.getByTestId('confirm-copying-guide').click();
    const choice = page.getByRole('heading', { name:'Chọn cách chép kinh', exact:true });
    await expect(choice.or(editor(page))).toBeVisible();
    if(await choice.isVisible()){
      await page.getByRole('radio',{name:mode==='ghost'?'Chép chữ mờ':'Chép chữ thường',exact:true}).check();
      await page.getByRole('button',{name:'Bắt đầu chép',exact:true}).click();
    }
  }
  await resume();
  const original = (await read(page,key))!;
  const texts = (source.chapters[0].blocks as string[]).map(normalizeCopyText);
  let last = texts.length - 1;
  while(!texts[last]) last--;
  const words = texts[last].split(' '), finalWord = words.pop()!;
  texts[last] = words.join(' ') + ' ';
  // Fixture setup simulates an existing almost-finished copy. Final letters use the real editor.
  await page.evaluate(({key,draft})=>new Promise<void>((resolve,reject)=>{
    const r=indexedDB.open('tutam-scripture-copying-v1',1);r.onsuccess=()=>{
      const db=r.result, tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').put(draft,key);
      tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);
    };r.onerror=()=>reject(r.error);
  }),{key,draft:{...original,texts,block:last}});
  await resume();
  expect(await logs()).toHaveLength(0);
  await expect(page.getByRole('dialog',{name:'Đã chép xong 1 biến kinh',exact:true})).toHaveCount(0);
  await editor(page).press('ControlOrMeta+End');
  if (scenario === 'normal-ime') await editor(page).dispatchEvent('compositionstart', {data:''});
  await editor(page).pressSequentially(finalWord);
  await expect.poll(async () => ((await read(page,key))?.texts as string[])[last]).toBe(texts[last] + finalWord);
  const completed=page.getByRole('dialog',{name:'Đã chép xong 1 biến kinh',exact:true});
  await expect(completed).toBeVisible();
  await expectBalancedActions(completed);
  if(scenario==='normal')await completed.screenshot({path:test.info().outputPath('copying-crystal-completed.png')});
  await expect.poll(logs).toHaveLength(1);
  expect((await logs())[0]).toMatchObject({type:'Chép kinh',count:1,note:'KINH DƯỢC SƯ'});
  const finished=await read(page,key);
  if(mode==='normal'){
    await completed.getByRole('button',{name:'Chép lượt tiếp theo',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Chọn cách chép kinh',exact:true})).toBeVisible();
    expect((await read(page,key))?.texts).toEqual(Array(texts.length).fill(''));
    expect(await read(page,key+':run:'+finished!.runId)).toEqual(finished);
    expect((await read(page,manifestKey))?.mode).toBeUndefined();
  }else{
    await completed.getByRole('button',{name:'Về trang Tu tập',exact:true}).click();
    await expect(page).toHaveURL(/\/tu-tap$/);
    await page.locator('.tt-mode-card--tracker').click();
    const journal = page.getByRole('dialog', {name:'Công phu của tôi',exact:true});
    const entry = journal.locator('.tt-tracker__log-item').filter({hasText:'KINH DƯỢC SƯ'});
    await expect(entry).toHaveCount(1);
    await expect(entry.locator('.tt-tracker__log-count')).toHaveText('1 lượt');
    await journal.locator('.tt-tracker__close').click();
    await resume();
    await expect(completed).toHaveCount(0);
    expect((await read(page,key))?.texts).toEqual(finished!.texts);
  }
  expect(await logs()).toHaveLength(1);
});


test('ordinary trailing spaces survive moving to the end before typing the next word', async ({page}) => {
  await open(page,'normal');
  await editor(page).pressSequentially('nam  ');
  await editor(page).press('ControlOrMeta+End');
  await editor(page).pressSequentially('mo');
  await expect.poll(async()=>((await read(page,draftKey()))?.texts as string[])[0]).toBe('nam  mo');
});
