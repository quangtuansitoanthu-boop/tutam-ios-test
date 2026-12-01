import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const output = new URL(process.env.UI_AUDIT_OUTPUT ?? './ui-audit-260905/', import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const results = [];
try {
  for (const [mode, width, height] of [['desktop-light',1440,1000],['mobile-light',390,844],['mobile-dark',390,844],['desktop-dark',1440,1000]]) {
    const context = await browser.newContext({viewport:{width,height},colorScheme:mode.endsWith('dark')?'dark':'light',serviceWorkers:'block'});
    await context.addInitScript(dark => localStorage.setItem('tutam_dark_mode',dark?'1':'0'),mode.endsWith('dark'));
    await context.addCookies([{name:'quangtu_session',value:'e2e-google-admin-session-token',url:'http://localhost:8787',httpOnly:true,sameSite:'Lax'}]);
    const page = await context.newPage();
    for (const route of ['/', '/phap-thoai', '/tu-tap', '/huong-dan', '/tien-do-tu-tap', '/trich-dan-cua-toi', '/admin', '/admin/settings', '/admin/practice', '/admin/books', '/admin/analytics', '/admin/community', '/admin/members']) {
      const errors = [];
      const listener = error => errors.push(error.message);
      page.on('pageerror', listener);
      const response = await page.goto(`http://localhost:8787${route}`);
      await page.locator('[data-mounted="1"]').waitFor({timeout:15000}).catch(()=>{});
      await page.waitForTimeout(450);
      const geometry = await page.evaluate(()=>({
        width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,
        theme:document.documentElement.dataset.theme,
        headings:[...document.querySelectorAll('h1')].map(el=>el.textContent),
        inputs:[...document.querySelectorAll('.facebook-import-settings input,.facebook-import-settings select')].map(el=>({label:el.id,color:getComputedStyle(el).color,background:getComputedStyle(el).backgroundColor})),
      }));
      const file = `${mode}-${route==='/'?'home':route.slice(1).replaceAll('/','-')}.png`;
      await page.screenshot({path:new URL(file,output).pathname,fullPage:true});
      results.push({mode,route,status:response?.status(),errors,...geometry,file});
      page.off('pageerror',listener);
      console.log(JSON.stringify(results.at(-1)));
    }
    await context.close();
  }
} finally { await browser.close(); }
await writeFile(new URL('observations.json',output),JSON.stringify(results,null,2));
