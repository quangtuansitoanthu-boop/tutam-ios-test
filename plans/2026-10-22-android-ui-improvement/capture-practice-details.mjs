import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
const output = fileURLToPath(new URL('./', import.meta.url));
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
await context.route('**/api/**', (route) => route.abort('failed'));
const results = [];
for (const [kind, target] of [['thien','.meditation-chooser'],['chuoi','.tt-rosary'],['le-phat','.lp'],['thanh-tinh','.thanh-tinh-overlay'],['kinh','.tt-section-view'],['tri-chu','.tt-section-view'],['nghi-thuc','.tt-section-view'],['rec','.practice-recommendations'],['tracker','.tt-tracker__card']]) {
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4174/');
  await page.locator('.daily-dhammapada-card').waitFor();
  await page.evaluate(() => { window.CapacitorCustomPlatform = { name: 'android' }; window.Capacitor = { ...window.Capacitor, isNativePlatform: () => true }; });
  await page.getByRole('navigation', { name: 'Điều hướng nhanh' }).getByRole('link', { name: 'Tu tập', exact: true }).click();
  await page.locator(`.tt-mode-card--${kind}`).click();
  if (kind === 'chuoi') await page.locator('.practice-confirm__primary').click();
  await page.locator(target).waitFor();
  await page.evaluate(() => document.fonts.ready);
  const theme = await page.locator(target).evaluate((element) => {
    const frame = element.closest('.practice-theme') ?? element.querySelector('.practice-theme');
    return { theme: frame?.getAttribute('data-practice'), overflow: document.documentElement.scrollWidth > innerWidth };
  });
  if (!theme.theme || theme.overflow) throw new Error(`Missing theme or overflow: ${kind}`);
  for (const mode of ['light','dark']) {
    await page.evaluate((value) => document.documentElement.dataset.theme = value, mode);
    await page.screenshot({ path: `${output}detail-${kind}-${mode}.png`, animations:'disabled' });
  }
  results.push({ kind, ...theme });
  await page.close();
}
const page = await context.newPage();
await page.addInitScript(() => localStorage.setItem('tutam_personal_lunar_events', JSON.stringify([
  { id:'qa-refuge', title:'', type:'quy-y', lunarDay:9, lunarMonth:1, frequency:'yearly', createdAt:'2026-10-22' },
  { id:'qa-family', title:'Ngày tưởng niệm ông bà trong gia đình', type:'gio-chap', lunarDay:15, lunarMonth:0, frequency:'monthly', note:'Cùng gia đình tụng kinh và hồi hướng.', createdAt:'2026-10-22' },
])));
await page.goto('http://127.0.0.1:4174/');
await page.locator('.personal-list-item').last().waitFor();
for (const mode of ['light','dark']) {
  await page.evaluate((value) => document.documentElement.dataset.theme = value, mode);
  await page.locator('.home-daily-reminders').screenshot({ path:`${output}personal-reminders-${mode}.png`, animations:'disabled', style:'.qts-bottom-nav,.qts-shell > header,.qts-shell > nav{visibility:hidden!important}' });
}
fs.writeFileSync(`${output}practice-details-qa.json`, JSON.stringify(results, null, 2));
console.log(`${results.length} practice detail screens captured in both themes`);
await browser.close();
