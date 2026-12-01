import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser = await chromium.launch();
const page = await browser.newPage();
const component = fs.readFileSync('src/lib/components/practice/thanh-tinh/EightPreceptsPanel.svelte','utf8');
const styles = component.match(/<style>([\s\S]*?)<\/style>/)[1];
const globalStyles = fs.readFileSync('src/lib/styles/guide-page.css','utf8');
const tokens = fs.readFileSync('src/lib/styles/tokens.css','utf8');
for (const width of [375,1440]) for (const dark of [false,true]) {
 await page.setViewportSize({width,height:900});
 for (const cls of ['guide-step','eight-guide-step']) {
  await page.setContent(`<style>${tokens}${globalStyles}${styles}</style><main style="max-width:680px;margin:auto;padding:20px"><section class="${cls}"><h3>Phát nguyện giữ tám giới</h3><p>Đọc, hiểu đủ tám điều bên trên. Theo nghi thức đã được hướng dẫn, phát nguyện gìn giữ trong thời hạn đã chọn; không tự sửa nội dung giới.</p></section></main>`);
  await page.evaluate(dark=>document.documentElement.setAttribute('data-theme',dark?'dark':'light'),dark);
  const heading=await page.locator('h3').boundingBox(); const body=await page.locator('p').boundingBox();
  console.log(JSON.stringify({width,dark,cls,headingWidth:heading.width,bodyBelow:body.y>=heading.y+heading.height}));
  if(cls==='eight-guide-step' && (heading.width<250 || body.y<heading.y+heading.height)) throw Error('layout regression');
 }
}
await browser.close();

