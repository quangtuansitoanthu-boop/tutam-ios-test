import {test,expect,type Page} from '@playwright/test';
import {deferStartupNotification,chooseCopyReference,openCopyReferenceToc} from './runtime-helpers';
import book from '../../src/lib/data/scripture-copying/dia-tang.json' with {type:'json'};
import {copySourceText} from '../../src/lib/domain/practice/copying-formatting';

async function saved(page:Page){return page.evaluate(()=>new Promise<Array<{chapter:number;block:number;texts:string[];runId:string;savedTexts:string[];revision:number;pending:unknown}>>((resolve,reject)=>{const request=indexedDB.open('tutam-scripture-copying-v1');request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,tx=db.transaction('drafts'),read=tx.objectStore('drafts').getAll();tx.oncomplete=()=>{resolve(read.result.filter(row=>row.sutraId==='dia-tang'));db.close();};tx.onerror=()=>reject(tx.error);};}));}
async function begin(page:Page,chapter:number,mode:'normal'|'ghost'='normal'){
 await page.goto('/tu-tap/chep-kinh');
 await page.locator('.books button').filter({hasText:/KINH ĐỊA TẠNG/i}).click();
 await expect(page.getByTestId('copying-preparation')).toBeVisible();
 await page.locator('#copy-chapter').selectOption(String(chapter));
 await expect(page.getByTestId('confirm-copying-guide')).toBeEnabled();
 await page.getByTestId('confirm-copying-guide').click();
 const modeHeading=page.getByRole('heading',{name:/^(Chọn cách chép kinh|Choose how to copy)$/});
 await expect(modeHeading.or(page.locator('#copy-text'))).toBeVisible();
 if(await modeHeading.isVisible()){
  await page.getByRole('radio',{name:mode==='ghost'?/^(Chép chữ mờ|Trace faint text)/:/^(Chép chữ thường|Free writing)/}).check();
  await page.getByRole('button',{name:/^(Bắt đầu chép|Start copying)$/}).click();
 }
 await expect(page.locator('#copy-text')).toBeVisible();
}
async function selectBlock(page:Page,block:number){await page.getByRole('button',{name:'Tùy chọn và bản đã lưu',exact:true}).click();await page.locator('#mobile-copy-block').selectOption(String(block));await page.getByRole('button',{name:'Đóng tùy chọn',exact:true}).click();}
const words=(text:string)=>text.normalize('NFC').replace(/\s+/gu,' ').trim();

test('Dia Tang 2 → 1 → 2 keeps both durable drafts and ghost follows the selected actual draft after reopening',async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:393,height:851});await deferStartupNotification(page);page.on('dialog',dialog=>dialog.accept());
 const writes:string[]=[];page.on('request',r=>{if(new URL(r.url()).pathname==='/api/practice/copying')writes.push(r.method());});
 await begin(page,2);await selectBlock(page,1);
 const editor=page.locator('#copy-text');
 const secondPrefix=copySourceText(book.chapters[1].blocks[1]).slice(0,45);
 await editor.pressSequentially(secondPrefix);
 await expect.poll(async()=> (await saved(page)).find(row=>row.chapter===2)?.texts[1]).toBe(secondPrefix);
 const second=(await saved(page)).find(row=>row.chapter===2)!;
 await chooseCopyReference(page,1,0);
 await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[0].title);
 await expect(editor).toBeEmpty();
 await editor.pressSequentially('BÀI KỆ KHAI KINH');
 await expect.poll(async()=> (await saved(page)).find(row=>row.chapter===1)?.texts[19]).toBe('BÀI KỆ KHAI KINH');
 const first=(await saved(page)).find(row=>row.chapter===1)!;
 expect((await saved(page)).find(row=>row.chapter===1)).toEqual(first);
 expect((await saved(page)).find(row=>row.chapter===2)).toEqual(second);
 await chooseCopyReference(page,2);
 await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[1].title);
 await expect.poll(async()=>words(await editor.innerText())).toBe(words(secondPrefix));
 expect((await saved(page)).find(row=>row.chapter===2)).toEqual(second);
 await page.reload();await begin(page,2);
 await expect(editor).toHaveAttribute('data-has-ghost','false');
 await expect.poll(async()=>words(await editor.innerText())).toBe(words(secondPrefix));
 expect((await saved(page)).find(row=>row.chapter===1)).toEqual(first);
 expect((await saved(page)).find(row=>row.chapter===2)).toEqual(second);
 await page.getByRole('button',{name:'Kết thúc chép',exact:true}).first().click();
 const endDialog=page.getByRole('dialog',{name:'Kết thúc lượt chép?'});
 await expect(endDialog).toBeVisible();
 await endDialog.getByRole('button',{name:'Kết thúc lượt này',exact:true}).click();
 await page.getByRole('button',{name:'Bắt đầu lượt mới',exact:true}).click();
 await page.getByRole('radio',{name:/^Chép chữ mờ/}).check();
 await page.getByRole('button',{name:'Bắt đầu chép',exact:true}).click();
 await expect(editor).toHaveAttribute('data-has-ghost','true');
 await expect(page.locator('.source-panel')).toHaveCount(0);
 await expect(page.locator('.rich-copy-ghost')).toContainText('THẦN THÔNG');
 await expect(page.locator('.rich-copy-ghost')).not.toContainText('PHÂN THÂN TẬP HỘI');
 await page.reload();await begin(page,2,'ghost');
 await expect(editor).toHaveAttribute('data-has-ghost','true');
 expect(writes).toEqual([]);
});

test('a delayed durable write blocks chapter switching and ghost until the outgoing draft is saved',async({page})=>{
 test.setTimeout(60000);await page.setViewportSize({width:393,height:851});await deferStartupNotification(page);
 await page.addInitScript(()=>{
  const state=window as Window & {holdCopyWrites?:boolean;heldCopyWrites?:Array<()=>void>};state.heldCopyWrites=[];
  const descriptor=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete')!;
  Object.defineProperty(IDBTransaction.prototype,'oncomplete',{
   configurable:true,get(){return descriptor.get!.call(this);},
   set(listener){descriptor.set!.call(this,listener && function(this:IDBTransaction,event:Event){
    if(state.holdCopyWrites && this.db.name==='tutam-scripture-copying-v1' && this.mode==='readwrite')state.heldCopyWrites!.push(()=>listener.call(this,event));
    else listener.call(this,event);
   });},
  });
 });
 await begin(page,1);const editor=page.locator('#copy-text');
 await editor.pressSequentially('TỊNH KHẨU');
 await expect.poll(async()=> (await saved(page)).find(row=>row.chapter===1)?.texts[0]).toBe('TỊNH KHẨU');
 await page.evaluate(()=>{(window as Window & {holdCopyWrites?:boolean}).holdCopyWrites=true;});
 await editor.pressSequentially(' NGHIỆP');
 await expect.poll(()=>page.evaluate(()=>(window as Window & {heldCopyWrites?:Array<()=>void>}).heldCopyWrites?.length??0)).toBeGreaterThan(0);
 const toc=await openCopyReferenceToc(page);
 await toc.getByRole('navigation').getByRole('button').nth(2).click();
 await expect(page.getByRole('button',{name:'Tùy chọn và bản đã lưu',exact:true})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Lưu lên máy chủ',exact:true})).toBeDisabled();
 await expect(editor).toHaveAttribute('contenteditable','false');
 await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[0].title);
 await page.evaluate(()=>{const state=window as Window & {holdCopyWrites?:boolean;heldCopyWrites?:Array<()=>void>};state.holdCopyWrites=false;state.heldCopyWrites!.splice(0).forEach(done=>done());});
 await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[1].title);
 await expect(editor).toHaveAttribute('contenteditable','true');
 await expect.poll(async()=> (await saved(page)).find(row=>row.chapter===1)?.texts[0]).toBe('TỊNH KHẨU NGHIỆP');
 await expect(editor).toBeEmpty();
});

test('a failed target read preserves every existing draft and reopening recovers the original chapter',async({page})=>{
 test.setTimeout(60000);await page.setViewportSize({width:393,height:851});await deferStartupNotification(page);page.on('dialog',dialog=>dialog.accept());
 await page.addInitScript(()=>{
  const state=window as Window & {failCopyChapterRead?:boolean},get=IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get=function(key){
   if(state.failCopyChapterRead && this.transaction.db.name==='tutam-scripture-copying-v1' && typeof key==='string' && key.startsWith('tt_copy_v1:') && key.endsWith(':2'))throw new DOMException('QA target read failed','UnknownError');
   return get.call(this,key);
  };
 });
 await begin(page,1);await page.locator('#copy-text').pressSequentially('TỊNH KHẨU NGHIỆP');
 await expect.poll(async()=> (await saved(page)).find(row=>row.chapter===1)?.texts[0]).toBe('TỊNH KHẨU NGHIỆP');
 const before=await saved(page);
 await page.evaluate(()=>{(window as Window & {failCopyChapterRead?:boolean}).failCopyChapterRead=true;});
 const toc=await openCopyReferenceToc(page);await toc.getByRole('navigation').getByRole('button').nth(2).click();
 await expect(page.getByText('Không thể đọc bộ nhớ ứng dụng. Bản cũ được giữ nguyên. Hãy thử mở lại.',{exact:true})).toBeVisible();
 expect(await saved(page)).toEqual(before);
 await page.reload();await begin(page,1);
 await expect(page.locator('#copy-text')).toHaveText('TỊNH KHẨU NGHIỆP');
 expect(await saved(page)).toEqual(before);
});

test('a failed outgoing save keeps the current chapter and retries its complete text before switching',async({page})=>{
 test.setTimeout(60000);await page.setViewportSize({width:393,height:851});await deferStartupNotification(page);
 await page.addInitScript(()=>{
  const state=window as Window & {failCopyWrite?:boolean},put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(state.failCopyWrite && this.transaction.db.name==='tutam-scripture-copying-v1')throw new DOMException('QA disk full','QuotaExceededError');
   return put.call(this,value,key);
  };
 });
 await begin(page,1);const editor=page.locator('#copy-text');await editor.pressSequentially('TỊNH KHẨU');
 await expect.poll(async()=> (await saved(page)).find(row=>row.chapter===1)?.texts[0]).toBe('TỊNH KHẨU');
 const before=await saved(page);
 await page.evaluate(()=>{(window as Window & {failCopyWrite?:boolean}).failCopyWrite=true;});
 await editor.pressSequentially(' NGHIỆP');
 const toc=await openCopyReferenceToc(page);await toc.getByRole('navigation').getByRole('button').nth(2).click();
 await expect(page.getByText('Không thể lưu trên máy. Hãy giữ màn hình này và thử lại.',{exact:true})).toBeVisible();
 await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[0].title);
 await expect(editor).toHaveText('TỊNH KHẨU NGHIỆP');
 expect(await saved(page)).toEqual(before);
 await page.evaluate(()=>{(window as Window & {failCopyWrite?:boolean}).failCopyWrite=false;});
 await chooseCopyReference(page,2);
 await expect.poll(async()=> (await saved(page)).find(row=>row.chapter===1)?.texts[0]).toBe('TỊNH KHẨU NGHIỆP');
 await expect(page.locator('.copy-chapter-location')).toHaveText(book.chapters[1].title);
 await expect(editor).toBeEmpty();
});
