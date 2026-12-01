import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
const dir = new URL('./ui-audit-260905/',import.meta.url);
const browser = await chromium.launch();
const results = [];
try {
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await context.addCookies([{name:'quangtu_session',value:'e2e-google-admin-session-token',url:'http://localhost:8787',httpOnly:true,sameSite:'Lax'}]);
 const page=await context.newPage();
 await page.goto('http://localhost:8787/trich-dan-cua-toi');
 const session=await (await context.request.get('http://localhost:8787/api/session')).json();
 const headers={'X-CSRF-Token':session.csrfToken,Origin:'http://localhost:8787'};
 const id=`audit-quote-${Date.now()}`;
 const created=await context.request.post('http://localhost:8787/api/reading/annotations',{headers,data:{id,idempotencyKey:id,anchorStatus:'active',color:'yellow',contentId:'audit-local-only',contentKind:'article',contentVersion:'audit-v1',contextBefore:'',contextAfter:'',locator:{start:0,end:30},note:'Kiểm tra bàn phím và bố cục trên dữ liệu local.',quoteText:'Đoạn trích dẫn dùng để kiểm tra bố cục trên màn hình nhỏ. '.repeat(35)}});
 results.push({action:'create-local-audit-quote',status:created.status()});
 if(created.ok()) {
  await page.reload();
  await page.getByRole('button',{name:'Sửa',exact:true}).last().click();
  await page.waitForTimeout(200);
  results.push(await page.evaluate(()=>({action:'quote-dialog-open',focusInside:!!document.activeElement?.closest('.quote-dialog'),rect:document.querySelector('.quote-dialog')?.getBoundingClientRect().toJSON(),viewport:innerHeight})));
  await page.screenshot({path:new URL('mobile-quote-dialog-long.png',dir).pathname});
  await page.keyboard.press('Escape');
  results.push({action:'quote-escape',stillVisible:await page.locator('.quote-dialog').isVisible()});
  const deleted=await context.request.delete(`http://localhost:8787/api/reading/annotations/${id}`,{headers});
  results.push({action:'cleanup-local-audit-quote',status:deleted.status()});
 }
 await page.goto('http://localhost:8787/tu-tap');
 await page.getByRole('button',{name:/Thiền có hướng dẫn/}).click();
 await page.getByRole('dialog',{name:'Thiền có hướng dẫn'}).getByRole('button',{name:'Bắt đầu thiền',exact:true}).click();
 await page.locator('.meditation-screen').waitFor();
 await page.waitForTimeout(200);
 results.push(await page.evaluate(()=>({action:'meditation-open',focusInside:!!document.activeElement?.closest('.meditation-screen'),activeText:document.activeElement?.textContent?.trim().slice(0,120)})));
 await page.screenshot({path:new URL('mobile-meditation.png',dir).pathname});
 await page.setViewportSize({width:844,height:390});
 results.push(await page.evaluate(()=>({action:'meditation-landscape',viewport:innerHeight,footer:document.querySelector('.meditation-screen footer')?.getBoundingClientRect().toJSON(),screen:document.querySelector('.meditation-screen')?.getBoundingClientRect().toJSON()})));
 await page.screenshot({path:new URL('landscape-meditation.png',dir).pathname});
 await context.close();
} finally {await browser.close();await writeFile(new URL('interaction-observations.json',dir),JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));}
