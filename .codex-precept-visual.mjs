import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:375,height:850}});
await page.goto('http://localhost:8787/tu-tap?action=bat-quan-trai');
await page.waitForFunction(()=>document.querySelector('[data-mounted="1"]'));
await page.getByTestId('eight-prepare').waitFor();
await page.screenshot({path:'.codex-precept-guidance.png'});
await page.getByTestId('eight-prepare').getByRole('checkbox').check();
await page.getByTestId('eight-prepare').getByRole('button',{name:'Tiếp tục',exact:true}).click();
await page.getByTestId('eight-rite').waitFor();
await page.waitForTimeout(200);
await page.screenshot({path:'.codex-precept-rite.png'});
await browser.close();


