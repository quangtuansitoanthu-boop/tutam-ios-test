import fs from 'node:fs';
import { chromium } from '@playwright/test';
const label = process.argv[2] || 'before';
const native = process.argv.includes('--native');
const browser = native
  ? await chromium.connectOverCDP('http://127.0.0.1:9223', { timeout: 15000 })
  : await chromium.launch();
try {
  const page = native ? browser.contexts()[0].pages()[0] : await browser.newPage({ viewport: { width: 390, height: 844 } });
  if (!native) {
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
      if (url.origin !== 'http://127.0.0.1:4174') return route.abort();
      return route.continue();
    });
    await page.goto('http://127.0.0.1:4174/');
    await page.locator('.home-greeting-header').waitFor();
    await page.evaluate(() => {
      window.CapacitorCustomPlatform = { name: 'android' };
      window.Capacitor = { ...window.Capacitor, isNativePlatform: () => true, getPlatform: () => 'android' };
      document.documentElement.dataset.nativeApp = 'true';
    });
  }
  await page.locator('.qts-bottom-nav a[href="/kinh-sach"]').click();
  await page.locator('.art-card').first().waitFor({ timeout: 20000 });
  if (process.argv.includes('--no-card-skipping')) await page.addStyleTag({ content: '.art-card{content-visibility:visible!important;contain-intrinsic-block-size:none!important}' });
  const client = await page.context().newCDPSession(page);
  await client.send('Performance.enable');
  if (!native) await client.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  const metricsBefore = (await client.send('Performance.getMetrics')).metrics;
  const result = await page.evaluate(async () => {
    scrollTo(0, 0);
    await document.fonts.ready;
    const longTasks = [];
    const observer = new PerformanceObserver(list => longTasks.push(...list.getEntries().map(entry => entry.duration)));
    observer.observe({ type: 'longtask', buffered: false });
    const frames = [];
    const start = performance.now();
    let previous = start;
    await new Promise(resolve => {
      const frame = timestamp => {
        frames.push(timestamp - previous);
        previous = timestamp;
        const elapsed = timestamp - start;
        const travel = Math.min(3200, document.documentElement.scrollHeight - innerHeight);
        scrollTo(0, travel * (elapsed < 2000 ? elapsed / 2000 : Math.max(0, (4000 - elapsed) / 2000)));
        if (elapsed < 4000) requestAnimationFrame(frame); else resolve();
      };
      requestAnimationFrame(frame);
    });
    observer.disconnect();
    frames.sort((first, second) => first - second);
    const percentile = fraction => Math.round(frames[Math.floor((frames.length - 1) * fraction)] * 100) / 100;
    return { books: document.querySelectorAll('.art-card').length, frames: frames.length,
      frameP50: percentile(.5), frameP95: percentile(.95), framesOver50ms: frames.filter(duration => duration > 50).length,
      longTasks: longTasks.length, longTaskMilliseconds: Math.round(longTasks.reduce((sum, duration) => sum + duration, 0)),
      cardContentVisibility: getComputedStyle(document.querySelector('.art-card')).contentVisibility,
      navBackdrop: getComputedStyle(document.querySelector('.qts-nav')).backdropFilter,
      activeAnimations: document.getAnimations().filter(animation => animation.playState === 'running').length };
  });
  const metricsAfter = (await client.send('Performance.getMetrics')).metrics;
  const metrics = Object.fromEntries(['LayoutDuration', 'RecalcStyleDuration', 'ScriptDuration', 'TaskDuration'].map(name => [name,
    Math.round(((metricsAfter.find(metric => metric.name === name)?.value || 0) - (metricsBefore.find(metric => metric.name === name)?.value || 0)) * 1000)]));
  const report = { label, native, cpuSlowdown: native ? null : 6, ...result, metrics };
  fs.writeFileSync(`plans/2026-10-22-android-ui-improvement/performance-${label}${native ? '-native' : '-browser'}.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} finally { await browser.close(); }
