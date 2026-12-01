import fs from 'node:fs';
import { chromium } from '@playwright/test';
const directory = 'build/_app/immutable/chunks';
const chunk = fs.readdirSync(directory).find(name => name.endsWith('.js') && fs.readFileSync(`${directory}/${name}`, 'utf8').includes('404,408,429'));
if (!chunk) throw new Error('Library recovery module not found');
const browser = await chromium.connectOverCDP('http://127.0.0.1:9223', { timeout: 15000 });
try {
  const page = browser.contexts()[0].pages()[0];
  const result = await page.evaluate(async name => {
    const module = await import(`/_app/immutable/chunks/${name}`);
    const load = Object.values(module).find(value => typeof value === 'function' && String(value).includes('404,408,429'));
    if (!load) throw new Error('Library loader export not found');
    const results = [];
    for (const failure of ['503', 'html', 'timeout']) {
      let calls = 0;
      const fetcher = async input => {
        calls++;
        if (!String(input).includes('/api/articles')) return Response.json([]);
        if (failure === '503') return new Response('', { status: 503 });
        if (failure === 'html') return new Response('<html>Unavailable</html>', { headers: { 'content-type': 'text/html' } });
        return new Response(new ReadableStream({ start(controller) { controller.error(new DOMException('Body timed out', 'TimeoutError')); } }));
      };
      const data = await load(fetcher, 'guest', null, undefined, async () => { throw new Error('Downloaded records must not be consulted'); });
      if (!data.offline || !data.articles.length || calls !== 2) throw new Error(`Recovery failed: ${failure}`);
      results.push({ failure, offline: data.offline, books: data.articles.length, fixtureRequests: calls });
    }
    let unauthorizedRejected = false;
    try { await load(async () => new Response('', { status: 401 }), 'guest', null); }
    catch (error) { unauthorizedRejected = error.status === 401; }
    if (!unauthorizedRejected) throw new Error('Authorization failure was bypassed');
    return { platform: window.Capacitor.getPlatform(), online: navigator.onLine, results, unauthorizedRejected };
  }, chunk);
  fs.writeFileSync('plans/2026-10-22-android-ui-improvement/library-recovery-native.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
} finally { await browser.close(); }
