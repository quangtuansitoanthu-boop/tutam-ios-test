import { chromium, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
const output = fileURLToPath(new URL('./', import.meta.url));
const browser = await chromium.launch();
const event = { id:'qa-memorial', title:'gio', type:'gio-chap', lunarDay:15, lunarMonth:7, frequency:'yearly', note:'Giỗ ông', createdAt:'2026-10-22' };
const results = [];
try {
  for (const width of [360,390]) {
    const context = await browser.newContext({viewport:{width,height:844}});
    let writes = 0;
    await context.route('**/api/**', route => { if (new URL(route.request().url()).pathname === '/api/personal-events' && route.request().method() === 'POST') writes++; return route.abort('failed'); });
    await context.addInitScript(value => {
      if (!localStorage.getItem('tutam_personal_lunar_events')) localStorage.setItem('tutam_personal_lunar_events',JSON.stringify([value]));
      localStorage.setItem('tutam_native_session',JSON.stringify({authenticated:true,user:{id:'qa-local',email:'qa@example.test',displayName:'QA',role:'user'},csrfToken:'qa-local',expiresAt:'2099-01-01'}));
    },event);
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4174/');
    await expect(page.locator('.personal-list-item')).toHaveCount(1);
    await page.evaluate(() => document.fonts.ready);
    for (const theme of ['light','dark']) {
      await page.evaluate(value => document.documentElement.dataset.theme=value,theme);
      await page.locator('.personal-reminder-card').screenshot({path:`${output}anniversary-${width}-${theme}.png`,animations:'disabled',style:'.qts-bottom-nav,.qts-shell > header,.qts-shell > nav{visibility:hidden!important}'});
    }
    const date = await page.locator('.personal-item-date').evaluate(el => ({height:el.getBoundingClientRect().height,line:parseFloat(getComputedStyle(el).lineHeight),padding:parseFloat(getComputedStyle(el).paddingTop)}));
    if (date.height-date.padding > date.line+2) throw new Error(`Date unexpectedly wraps at ${width}`);
    const beforeCancel = writes;
    await page.locator('.personal-delete-btn').click();
    const dialog = page.locator('.anniversary-delete-dialog');
    await expect(dialog).toBeVisible();
    async function expectCentered() {
      expect(await dialog.evaluate(el => {
        const r = el.getBoundingClientRect();
        return Math.abs(r.x + r.width / 2 - innerWidth / 2) < 2
          && Math.abs(r.y + r.height / 2 - innerHeight / 2) < 2
          && r.top >= 16 && r.bottom <= innerHeight - 16;
      })).toBe(true);
    }
    await expectCentered();
    await page.screenshot({path:`${output}anniversary-confirm-${width}.png`});
    await expect(dialog.getByRole('button',{name:'Giữ lại'})).toBeFocused();
    await expect(page.locator('.personal-list-item')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.personal-delete-btn')).toBeFocused();
    expect(writes).toBe(beforeCancel);
    await page.locator('.personal-card-action-btn').click();
    await page.locator('.pem-delete-btn').click();
    await expect(dialog).toBeVisible();
    await expectCentered();
    await dialog.getByRole('button',{name:'Giữ lại'}).click();
    await expect(page.locator('.pem-dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.goto('http://127.0.0.1:4174/ca-nhan?tab=settings');
    await page.locator('.personal-inline-card').waitFor();
    for (const theme of ['light','dark']) {
      await page.evaluate(value=>document.documentElement.dataset.theme=value,theme);
      await page.locator('.personal-inline-card').screenshot({path:`${output}anniversary-settings-${width}-${theme}.png`,animations:'disabled',style:'.qts-bottom-nav,.qts-shell > header,.qts-shell > nav{visibility:hidden!important}'});
    }
    await page.locator('.personal-inline-del-btn').click();
    await expect(dialog).toBeVisible();
    await expectCentered();
    await dialog.getByRole('button',{name:'Giữ lại'}).click();
    await expect(page.locator('.personal-inline-card')).toHaveCount(1);
    await page.locator('.personal-inline-del-btn').click();
    await dialog.getByRole('button',{name:'Xóa lịch',exact:true}).click();
    await expect(page.locator('.personal-inline-card')).toHaveCount(0);
    const saved = await page.evaluate(()=>JSON.parse(localStorage.getItem('tutam_personal_lunar_events')));
    expect(saved).toHaveLength(0);
    await page.goto('http://127.0.0.1:4174/');
    await page.locator('.daily-dhammapada-card').waitFor();
    await page.evaluate(()=>{window.CapacitorCustomPlatform={name:'android'};window.Capacitor={...window.Capacitor,isNativePlatform:()=>true};});
    await page.getByRole('navigation',{name:'Điều hướng nhanh'}).getByRole('link',{name:'Tu tập',exact:true}).click();
    await page.locator('.tt-event-banner').waitFor();
    expect(await page.locator('.tt-hero').evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('.tt-event-banner')) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    expect(await page.locator('.tt-hub-section--companion').evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('.tt-hub-section:not(.tt-hub-section--companion)')) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    for (const heading of await page.locator('.tt-hub-header,.tt-hero').all()) expect(await heading.evaluate(el=>getComputedStyle(el).textAlign)).toBe('center');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    results.push({width,confirmation:'all 3 entry points',cancelPreserves:true,cancelWrites:0,confirmedDeletePersists:true,heroThenBannerThenCompanion:true,personalEventPosts:writes});
    await context.close();
  }
  console.log(JSON.stringify(results,null,2));
} finally { await browser.close(); }
