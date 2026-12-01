import fs from 'node:fs';
import { chromium, expect } from '@playwright/test';
const directory = 'build/_app/immutable/chunks';
const chunk = fs.readdirSync(directory).find(name => name.endsWith('.js') && fs.readFileSync(`${directory}/${name}`, 'utf8').includes('Audio player chỉ có'));
if (!chunk) throw new Error('Audio controller bundle not found');
const audio = Buffer.alloc(44 + 8000 * 2 * 60);
audio.write('RIFF', 0); audio.writeUInt32LE(audio.length - 8, 4); audio.write('WAVEfmt ', 8);
audio.writeUInt32LE(16, 16); audio.writeUInt16LE(1, 20); audio.writeUInt16LE(1, 22);
audio.writeUInt32LE(8000, 24); audio.writeUInt32LE(16000, 28); audio.writeUInt16LE(2, 32); audio.writeUInt16LE(16, 34);
audio.write('data', 36); audio.writeUInt32LE(audio.length - 44, 40);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const results = [];
try {
  for (const width of [360, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    if (process.argv.includes('--efficient')) await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { configurable: true, value: 2 }));
    await page.route('**/api/**', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
    await page.route('**/qa-swipe.wav', route => route.fulfill({ contentType: 'audio/wav', body: audio }));
    await page.goto('http://127.0.0.1:4174/');
    await page.locator('.home-greeting-header').waitFor();
    await page.evaluate(async name => {
      const module = await import(`/_app/immutable/chunks/${name}`);
      const factory = Object.values(module).find(value => typeof value === 'function' && String(value).includes('.AudioPlayerController'));
      if (!factory) throw new Error('Audio player factory not found');
      const player = await factory();
      window.__swipePlayer = player;
      player.subscribe(snapshot => window.__swipeSnapshot = snapshot);
      await player.load({ id: 'qa-swipe', title: 'Audio kiểm tra vuốt', tracks: [{ title: 'Bài nghe kiểm tra', url: '/qa-swipe.wav' }] });
      await player.play();
    }, chunk);
    const dock = page.locator('.pt-mini-player');
    await expect(dock).toBeVisible();
    await dock.getByRole('button', { name: 'Ẩn khung phát âm thanh' }).click();
    const pill = page.locator('.pt-mp-restore-float');
    await expect(pill).toContainText('Vuốt phải để ẩn');
    if (process.argv.includes('--efficient')) expect(await page.evaluate(() => document.getAnimations().filter(animation => animation.playState === 'running' && animation.effect?.getTiming().iterations === Infinity).length)).toBe(0);
    await pill.screenshot({ path: `plans/2026-10-22-android-ui-improvement/audio-swipe-hint-${width}.png` });
    const swipe = async (locator, horizontal, vertical = 0) => {
      const box = await locator.boundingBox();
      await page.mouse.move(box.x + 65, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + 65 + horizontal, box.y + box.height / 2 + vertical, { steps: 10 });
      await page.mouse.up();
    };
    await swipe(pill, 30);
    await expect(pill).toBeVisible();
    await swipe(pill, 2, -80);
    await expect(pill).toBeVisible();
    await swipe(pill, 180);
    await expect(pill).toHaveCount(0);
    await expect(dock).toHaveCount(0);
    expect(await page.evaluate(() => window.__swipeSnapshot.playing)).toBe(true);
    const before = await page.evaluate(() => window.__swipeSnapshot.currentTime);
    await expect.poll(() => page.evaluate(() => window.__swipeSnapshot.currentTime)).toBeGreaterThan(before);
    await page.locator('a[href="/phap-thoai"]:visible').first().click();
    await expect(pill).toBeVisible();
    await page.getByRole('button', { name: 'Hiện lại thanh phát', exact: true }).click();
    await expect(dock).toBeVisible();
    await swipe(dock, 180);
    await expect(dock).toHaveCount(0);
    expect(await page.evaluate(() => window.__swipeSnapshot.playing)).toBe(true);
    results.push({ width, compactDismissed: true, dockDismissed: true, playbackContinues: true, restoredViaTalks: true });
    await page.close();
  }
  fs.writeFileSync('plans/2026-10-22-android-ui-improvement/audio-swipe-qa.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results));
} finally { await browser.close(); }
