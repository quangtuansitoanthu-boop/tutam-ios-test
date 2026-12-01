import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const output=fileURLToPath(new URL('./',import.meta.url));
const browser=await chromium.launch();
const results=[];
async function run(name,probe){
  const context=await browser.newContext({viewport:{width:390,height:844}});
  await context.route('**/*',(route)=>{
    const url=new URL(route.request().url());
    return url.origin !== 'http://127.0.0.1:4174' || url.pathname.startsWith('/api/') ? route.abort('failed') : route.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(7000);
  const pageErrors=[];page.on('pageerror',(error)=>pageErrors.push(error.message));
  try{const detail=await probe(page);if(pageErrors.length)throw new Error(pageErrors.join('; '));results.push({name,status:'passed',detail});}
  catch(error){results.push({name,status:'needs-review',error:error.message});await page.screenshot({path:`${output}audit-${name}.png`,animations:'disabled'});}
  await context.close();
}
async function home(page){await page.goto('http://127.0.0.1:4174/');await page.locator('.daily-dhammapada-card').waitFor();}
async function practice(page){
  await home(page);
  await page.evaluate(()=>{window.CapacitorCustomPlatform={name:'android'};window.Capacitor={...window.Capacitor,isNativePlatform:()=>true};});
  await page.getByRole('navigation',{name:'Điều hướng nhanh'}).getByRole('link',{name:'Tu tập',exact:true}).click();
  await page.locator('.tt-mode-card--thien').waitFor();
}
await run('book-reader',async(page)=>{
  await home(page);
  await page.evaluate(()=>{window.CapacitorCustomPlatform={name:'android'};window.Capacitor={...window.Capacitor,isNativePlatform:()=>true};});
  const portals=page.locator('.core-practice-portals');
  await portals.getByRole('button',{name:'Kinh sách',exact:true}).click();
  await portals.locator('.portal-card').filter({hasText:'Ngọc Lịch Bửu Phiêu'}).click();
  await page.locator('.reader-modal').waitFor();
  const pdfPrompt = page.getByRole('button',{name:'Đọc online',exact:true});
  await pdfPrompt.waitFor();
  await pdfPrompt.click();
  await page.locator('.pdf-offline-modal-backdrop').waitFor({state:'hidden'});
  await page.locator('.reader-back').click();
  await page.locator('.reader-modal').waitFor({state:'hidden'});
  return {opensAndCloses:true};
});
await run('manual-journal',async(page)=>{
  await practice(page);
  if(!(await page.locator('.tt-tracker__card').isVisible()))await page.locator('.tt-mode-card--tracker').click();
  await page.locator('.tt-tracker__btn-add').click();
  await page.locator('#practice-log-count').fill('12');
  await page.locator('#practice-log-note').fill('Ghi chép kiểm thử cục bộ');
  await page.locator('.tt-dialog-form .tt-dialog-ok').click();
  await page.locator('.tt-dialog-form').waitFor({state:'hidden'});
  const saved=await page.locator('.tt-tracker__stats strong').allTextContents();
  if(!saved.includes('12'))throw new Error('Journal does not include the saved count');
  await practice(page);
  const panelRestored = await page.locator('.tt-tracker__card').isVisible();
  if(!panelRestored)await page.locator('.tt-mode-card--tracker').click();
  const reloaded=await page.locator('.tt-tracker__stats strong').allTextContents();
  if(!reloaded.includes('12'))throw new Error('Journal count was lost after navigation/reload');
  return {savedCount:12,persists:true,panelRestoredOnReload:panelRestored};
});
await run('meditation-lifecycle',async(page)=>{
  await practice(page);await page.locator('.tt-mode-card--thien').click();
  await page.locator('.meditation-chooser__actions .primary').click();
  await page.locator('.meditation-screen').waitFor();
  await page.locator('.meditation-screen footer .primary').click();
  const resume=page.getByRole('button',{name:/Tiếp tục|Resume/}).last();
  await resume.waitFor();await resume.click();
  await page.locator('.meditation-screen footer button').first().click();
  await page.locator('.meditation-screen footer .primary').click();
  await page.locator('.meditation-screen').waitFor({state:'hidden'});
  return {startsPausesResumesEnds:true};
});
await run('rosary-counter',async(page)=>{
  await practice(page);await page.locator('.tt-mode-card--chuoi').click();
  await page.locator('.practice-confirm__primary').click();
  const counter=page.locator('.tt-rosary__meta strong[aria-live]');await counter.waitFor();
  const before=Number(await counter.innerText());
  await page.locator('.tt-rosary__count-button').click();
  await page.waitForFunction((value)=>Number(document.querySelector('.tt-rosary__meta strong[aria-live]')?.textContent)===value,before+1);
  await page.locator('.tt-rosary__back-btn').click();
  await page.locator('.tt-rosary').waitFor({state:'hidden'});
  return {oneTapAddsOne:true,backReturnsToHub:true};
});
await run('bowing-lifecycle',async(page)=>{
  await practice(page);await page.locator('.tt-mode-card--le-phat').click();
  await page.locator('.lp__action-btn--start').click();
  await page.locator('.lp-fullscreen-screen').waitFor();
  await page.locator('.lp-fullscreen-back-btn').click();
  await page.locator('.lp').waitFor();
  return {startsAndReturnsToSetup:true};
});
await run('clarity-onboarding',async(page)=>{
  await practice(page);await page.locator('.tt-mode-card--thanh-tinh').click();
  await page.locator('.btn-onboarding-join').click();
  await page.locator('.tt-tabs-nav').waitFor();
  await page.locator('.tt-tab-btn--sos').click();
  if(!await page.locator('.tt-tab-btn--sos').evaluate((element)=>element.classList.contains('active')))throw new Error('SOS tab did not open');
  await page.locator('.thanh-tinh-overlay .btn-back').click();
  await page.locator('.thanh-tinh-overlay').waitFor({state:'hidden'});
  return {localOnboardingAndSosNavigation:true};
});
await run('chanting-lifecycle',async(page)=>{
  await practice(page);await page.locator('.tt-mode-card--kinh').click();
  await page.locator('.tt-card').filter({hasText:'KINH DƯỢC SƯ'}).first().click();
  await page.locator('.tt-preview').waitFor();
  await page.locator('.tt-preview__start').click();
  await page.locator('.practice-confirm__primary').click();
  await page.locator('.tt-practice').waitFor();
  const scroll=page.locator('.ttp-auto-scroll');await scroll.click();
  if(await scroll.getAttribute('aria-pressed')!=='true')throw new Error('Auto-scroll did not start');
  await scroll.click();
  await page.locator('.ttp-back').click();await page.locator('.practice-confirm__primary').click();
  await page.locator('.tt-practice').waitFor({state:'hidden'});
  return {opensBundledTextStartsScrollsAndExits:true};
});
await run('guide-search',async(page)=>{
  await page.goto('http://127.0.0.1:4174/huong-dan');
  await page.locator('#guide-search-input').fill('thiền');
  const count=await page.locator('#guide-search-results button').count();
  if(!count)throw new Error('No guide search targets found');
  await page.locator('#guide-search-results button').first().click();
  return {searchTargets:count,openedTarget:true};
});
await run('language-theme',async(page)=>{
  await page.goto('http://127.0.0.1:4174/ca-nhan?tab=settings');
  await page.locator('.cn-lang-toggle-group button').last().click();
  const english=await page.locator('.cn-lang-toggle-group button.active').innerText();
  await page.reload();
  const retained=await page.locator('.cn-lang-toggle-group button.active').innerText();
  if(!english.includes('English')||!retained.includes('English'))throw new Error('Language selection did not persist');
  const before=await page.locator('html').getAttribute('data-theme');
  await page.getByRole('button',{name:/Chuyển sang chế độ/}).first().click();
  const after=await page.locator('html').getAttribute('data-theme');
  if(before===after)throw new Error('Theme did not change');
  await page.reload();
  if(await page.locator('html').getAttribute('data-theme')!==after)throw new Error('Theme selection did not persist');
  return {language:retained,themePersists:true};
});
await run('offline-private-quotes',async(page)=>{
  await page.goto('http://127.0.0.1:4174/trich-dan-cua-toi');
  await page.locator('main').first().waitFor();
  return {title:await page.title(),overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)};
});
fs.writeFileSync(`${output}audit-functional-results.json`,JSON.stringify({results,productionRequests:0},null,2));
console.log(JSON.stringify(results));
await browser.close();
