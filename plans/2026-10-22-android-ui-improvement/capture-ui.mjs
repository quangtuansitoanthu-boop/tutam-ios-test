import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const output = fileURLToPath(new URL('./', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await page.goto('http://127.0.0.1:4174/');
await page.locator('.daily-dhammapada-card').waitFor();
await page.evaluate(() => document.fonts.ready);
const results = [];
for (const theme of ['light', 'dark']) {
  await page.evaluate((value) => document.documentElement.dataset.theme = value, theme);
  for (const width of [360, 390, 412, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    results.push({ theme, width, ...await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth, greetingThenCalendar: Boolean(document.querySelector('.home-container > .home-greeting-header:first-child + .home-calendar')) })) });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${output}home-${theme}.png` });
  await page.locator('.buddhist-daily-art-card').screenshot({ path: `${output}calendar-${theme}.png`, animations:'disabled' });
}
await page.evaluate(() => document.documentElement.dataset.theme = 'light');
const portals = page.locator('.core-practice-portals');
for (const [name, file] of [['Tu tập', 'practice'], ['Kinh sách', 'books'], ['Pháp thoại', 'talks']]) {
  await portals.getByRole('button', { name, exact: true }).click();
  await portals.locator('.portal-card').last().waitFor();
  await portals.screenshot({ path: `${output}portals-${file}.png` });
}
fs.writeFileSync(`${output}responsive-final.json`, JSON.stringify(results, null, 2));
if (results.some((result) => result.overflow || !result.greetingThenCalendar)) throw new Error('Responsive check failed');
await page.getByRole('navigation', { name: 'Điều hướng nhanh' }).getByRole('link', { name: 'Tu tập', exact: true }).click();
await page.locator('.tt-mode-card--thien').waitFor();
  await page.locator('.tt-hub-section:not(.tt-hub-section--companion)').first().screenshot({ path: `${output}practice-modes.png`, animations:'disabled', style:'.qts-bottom-nav,.qts-shell > header,.qts-shell > nav{visibility:hidden!important}' });
  await page.locator('.tt-hub-section--companion').screenshot({ path: `${output}practice-companion.png`, animations:'disabled', style:'.qts-bottom-nav,.qts-shell > header,.qts-shell > nav{visibility:hidden!important}' });
const colors = await page.locator('.tt-mode-card').evaluateAll((cards) => cards.map((card) => {
  const style = getComputedStyle(card);
  return { kind: card.className, color: style.color, start: style.getPropertyValue('--mode-start').trim(), end: style.getPropertyValue('--mode-end').trim(), gradient: style.backgroundImage };
}));
const luminance = (hex) => hex.match(/[\da-f]{2}/gi).map((value) => parseInt(value, 16) / 255).map((value) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
for (const color of colors) {
  const rgb = color.color.match(/\d+/g).slice(0,3).map(Number);
  const text = luminance(rgb.map(n=>n.toString(16).padStart(2,'0')).join(''));
  color.minimumContrast = Math.min(...[color.start,color.end].map(hex=>{const bg=luminance(hex);return (Math.max(bg,text)+.05)/(Math.min(bg,text)+.05);}));
  if (color.minimumContrast < 4.5 || color.gradient === 'none') throw new Error(`Unreadable practice card: ${color.kind}`);
}
fs.writeFileSync(`${output}practice-colors.json`, JSON.stringify(colors, null, 2));
console.log(`${results.length} responsive/theme checks passed`);
await browser.close();
