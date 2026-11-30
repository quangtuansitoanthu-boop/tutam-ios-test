import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  COIN_MOTION_MS,
  STICK_MOTION_MS,
  createQuanAmPainter,
  loadQuanAmArtAssets,
  type CoinPalette,
  type QuanAmArtAssets,
} from '../../../src/lib/components/practice/divination/quan-am-artwork';
import { shouldPrecachePath } from '../../../src/lib/pwa/service-worker-policy';

const palette: CoinPalette = { glint: '#fbf4e6', gold: '#e0ad5a', amber: '#c8963e', copper: '#8b6340', brown: '#6b4c2a', rim: '#3e2c1a' };
function context() {
  const methods = new Map<string, ReturnType<typeof vi.fn>>();
  const pen = new Proxy({}, {
    get: (_, key: string) => {
      if (!methods.has(key)) methods.set(key, vi.fn(key.startsWith('create') ? () => ({ addColorStop: vi.fn() }) : undefined));
      return methods.get(key);
    },
  }) as CanvasRenderingContext2D;
  return pen;
}
class MockImage {
  static instances: MockImage[] = [];
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  decoding = '';
  src = '';
  naturalWidth = 1024;
  get naturalHeight() { return this.src.includes('casting') ? 512 : 443; }
  constructor() { MockImage.instances.push(this); }
}
afterEach(() => { MockImage.instances = []; vi.unstubAllGlobals(); });

describe('approved Quan Am casting artwork', () => {
  it('loads each bundled sprite once and exposes a ready asset without reloading either image', () => {
    vi.stubGlobal('Image', MockImage);
    const assets: QuanAmArtAssets = {}, ready = vi.fn();
    const dispose = loadQuanAmArtAssets(assets, ready);
    expect(MockImage.instances.map(image => image.src)).toEqual([
      '/images/icons/divination-casting-crystal-v2.webp', '/images/icons/divination-coins-crystal-v2.webp',
    ]);
    for (const image of MockImage.instances) expect(shouldPrecachePath(image.src)).toBe(true);
    expect(assets).toEqual({});
    const loaded = MockImage.instances[0].onload!;
    loaded(); loaded();
    expect(assets.tube).toBe(MockImage.instances[0]);
    expect(ready).toHaveBeenCalledTimes(1);
    MockImage.instances[1].onload!();
    expect(assets.coins).toBe(MockImage.instances[1]);
    expect(ready).toHaveBeenCalledTimes(2);
    expect(MockImage.instances).toHaveLength(2);
    dispose();
  });

  it('keeps fallback assets on failure and ignores even an already queued load after disposal', () => {
    vi.stubGlobal('Image', MockImage);
    const assets: QuanAmArtAssets = {}, ready = vi.fn();
    const dispose = loadQuanAmArtAssets(assets, ready);
    const queuedLoad = MockImage.instances[1].onload!;
    MockImage.instances[0].onerror!();
    expect(assets).toEqual({});
    expect(ready).not.toHaveBeenCalled();
    dispose(); queuedLoad();
    expect(assets).toEqual({});
    expect(ready).not.toHaveBeenCalled();
    for (const image of MockImage.instances) { expect(image.onload).toBeNull(); expect(image.onerror).toBeNull(); }
  });

  it('keeps the legacy painter available before loading and still paints the independent result number', () => {
    const pen = context();
    const painter = createQuanAmPainter(pen, palette);
    painter.drawTube(0, null);
    expect(pen.fillText).toHaveBeenCalledWith('QUAN ÂM', 0, 0);
    expect(pen.arcTo).toHaveBeenCalled();
    expect(pen.drawImage).not.toHaveBeenCalled();
    painter.drawTube(STICK_MOTION_MS, 100);
    expect(pen.fillText).toHaveBeenCalledWith('100', 0, 0);
  });

  it('uses only the approved tube half and retains the independently landed numbered stick', () => {
    const tube = {} as HTMLImageElement;
    const pen = context();
    const painter = createQuanAmPainter(pen, palette, { tube });
    painter.drawTube(STICK_MOTION_MS, 37);
    expect(pen.drawImage).toHaveBeenCalledWith(tube, 0, 0, 512, 512, -112, -148, 224, 224);
    expect(pen.fillText).toHaveBeenCalledWith('37', 0, 0);
    expect(pen.fillText).not.toHaveBeenCalledWith('QUAN ÂM', 0, 0);
  });

  it('keeps engraved and plain faces tied to the original flip result with their sprite aspect ratio intact', () => {
    const coins = {} as HTMLImageElement;
    const pen = context();
    const painter = createQuanAmPainter(pen, palette, { coins });
    painter.drawCoins(0, ['ngua', 'sap'], undefined);
    expect(pen.drawImage).toHaveBeenNthCalledWith(1, coins, 0, 0, 512, 443, -59, -48.5, 112, 443 * 112 / 512);
    expect(pen.drawImage).toHaveBeenNthCalledWith(2, coins, 512, 0, 512, 443, -51, -48.5, 112, 443 * 112 / 512);
    vi.mocked(pen.drawImage).mockClear();
    painter.drawCoins(COIN_MOTION_MS, ['ngua', 'sap'], ['sap', 'ngua']);
    expect(pen.drawImage).toHaveBeenNthCalledWith(1, coins, 512, 0, 512, 443, -51, -48.5, 112, 443 * 112 / 512);
    expect(pen.drawImage).toHaveBeenNthCalledWith(2, coins, 0, 0, 512, 443, -59, -48.5, 112, 443 * 112 / 512);
  });
});
