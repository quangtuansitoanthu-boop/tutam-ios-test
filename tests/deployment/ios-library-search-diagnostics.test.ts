import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

const source = fs.readFileSync('ios/App/App/TuTapBridgeViewController.swift', 'utf8');

function stripDebugRegions(text: string): string {
  const release: string[] = [];
  let depth = 0;
  for (const line of text.split(/(?<=\n)/u)) {
    if (depth === 0) {
      if (/^[ \t]*#if[ \t]+DEBUG(?:[ \t]*&&[ \t]*targetEnvironment\(simulator\))?[ \t]*(?:\r?\n)?$/u.test(line)) {
        depth = 1;
      } else {
        release.push(line);
      }
      continue;
    }
    if (/^[ \t]*#if\b/u.test(line)) depth++;
    else if (/^[ \t]*#endif\b/u.test(line)) depth--;
    else if (depth === 1 && /^[ \t]*#(?:else|elseif)\b/u.test(line)) {
      throw new Error('DEBUG release branches require an explicit snapshot policy');
    }
  }
  if (depth !== 0) throw new Error('Unterminated DEBUG conditional region');
  return release.join('');
}

const start = source.indexOf('          const libraryInputTokens = new WeakMap();');
const end = source.indexOf("          for (const type of ['pointermove', 'touchmove']) {", start);
const helper = start < 0 || end < 0 ? '' : source.slice(start, end);

function divinationMediaHarness() {
  const from = source.indexOf('          const divinationAudioRoutes = new Set(');
  const to = source.indexOf('          const describe = (event) => {', from);
  const script = from < 0 || to < 0 ? '' : source.slice(from, to);
  const records: Array<Record<string, unknown>> = [];
  const listeners = new Map<string, { callback: (event: { isTrusted: boolean }) => void; options: unknown }>();
  const calls: Array<{ owner: unknown; args: unknown[] }> = [];
  const promise = Promise.resolve('native result');
  let nativeError: Error | undefined;
  class Media {
    src = 'capacitor://localhost/assets/audio/divination/divination-shake.wav';
    currentSrc = '';
    readyState = 4; paused = false; muted = false; volume = 0.65; currentTime = 0; duration = 2.225;
    error: { code: number } | null = null;
    events = new Map<string, { callback: (event: { type: string; isTrusted: boolean }) => void; options: unknown }>();
    play(...args: unknown[]) { calls.push({ owner: this, args }); if (nativeError) throw nativeError; return promise; }
    addEventListener(type: string, callback: (event: { type: string; isTrusted: boolean }) => void, options: unknown) { this.events.set(type, { callback, options }); }
    emit(type: string, isTrusted = true) { this.events.get(type)?.callback({ type, isTrusted }); }
  }
  const originalPlay = Media.prototype.play;
  const location = { pathname: '/tu-tap/quan-am-linh-xam', protocol: 'capacitor:', host: 'localhost' };
  for (const field of ['href', 'search', 'hash']) Object.defineProperty(location, field, { get() { throw new Error('PRIVATE location read'); } });
  const document = { readyState: 'complete' };
  runInNewContext(script, {
    HTMLMediaElement: Media, URL, location, document,
    window: {
      addEventListener: (type: string, callback: (event: { isTrusted: boolean }) => void, options: unknown) => listeners.set(type, { callback, options }),
      removeEventListener: (type: string) => listeners.delete(type),
    },
    performance: { now: () => 1234 },
    log: (detail: Record<string, unknown>) => records.push(JSON.parse(JSON.stringify(detail))),
  });
  return { records, listeners, calls, promise, Media, originalPlay, location, document, throwNative: (error: Error) => { nativeError = error; } };
}

it('observes divination only after a trusted ready route gesture and preserves the synchronous native play call and promise', () => {
  const view = divinationMediaHarness();
  const gesture = view.listeners.get('click');
  expect(gesture).toBeDefined();
  expect(gesture!.options).toEqual({ capture: true, passive: true });
  gesture!.callback({ isTrusted: false });
  expect(view.Media.prototype.play).toBe(view.originalPlay);
  view.location.pathname = '/tu-tap/chep-kinh'; gesture!.callback({ isTrusted: true });
  expect(view.Media.prototype.play).toBe(view.originalPlay);
  view.location.pathname = '/tu-tap/quan-am-linh-xam'; view.document.readyState = 'loading'; gesture!.callback({ isTrusted: true });
  expect(view.Media.prototype.play).toBe(view.originalPlay);
  view.document.readyState = 'complete'; gesture!.callback({ isTrusted: true });
  expect(view.calls).toEqual([]);
  const media = new view.Media();
  expect(media.play('same argument', 7)).toBe(view.promise);
  expect(view.calls).toEqual([{ owner: media, args: ['same argument', 7] }]);
  expect(view.records).toEqual([]); // Calling play is not playback evidence.
  media.emit('playing', false);
  expect(view.records).toEqual([]);
  media.emit('playing'); media.currentTime = 0.25; media.emit('timeupdate');
  expect(view.records[0]).toMatchObject({ type: 'divination-audio', cue: 'shake', phase: 'playing', trusted: true, mediaReadyState: 4, paused: false, muted: false, volume: 0.65, currentTime: 0, errorCode: 0 });
  expect(view.records[1]).toMatchObject({ phase: 'timeupdate', currentTime: 0.25 });
  expect([...media.events.values()].every(entry => JSON.stringify(entry.options) === JSON.stringify({ passive: true }))).toBe(true);
  const originalError = new Error('PRIVATE native rejection'); view.throwNative(originalError);
  let caught: unknown;
  try { media.play('throws synchronously'); } catch (error) { caught = error; }
  expect(caught).toBe(originalError);
  expect(JSON.stringify(view.records)).not.toContain('PRIVATE');
});

it('allowlists local divination files and route ownership, bounds real event records and never serializes private fields or URLs', () => {
  const view = divinationMediaHarness(); view.listeners.get('click')!.callback({ isTrusted: true });
  for (const src of ['https://other.test/assets/audio/divination/divination-shake.wav',
    'capacitor://other/assets/audio/divination/divination-shake.wav',
    'capacitor://user:PRIVATE@localhost/assets/audio/divination/divination-shake.wav',
    'capacitor://localhost/assets/audio/divination/divination-shake.wav?PRIVATE=secret',
    'capacitor://localhost/assets/audio/divination/divination-shake.wav#PRIVATE',
    'capacitor://localhost/assets/audio/PRIVATE.wav',
    'capacitor://localhost/assets/audio/divination/divination-moc.wav']) {
    const media = new view.Media(); media.src = src; media.play(); media.emit('playing');
    expect(media.events.size).toBe(0);
  }
  for (const field of ['title', 'textContent', 'innerText', 'dataset']) Object.defineProperty(view.Media.prototype, field, { get() { throw new Error('PRIVATE media field read'); } });
  for (let index = 0; index < 7; index++) {
    const media = new view.Media(); media.currentTime = 0.5; media.play();
    for (let count = 0; count < 20; count++) media.emit('timeupdate');
    media.emit('playing'); media.emit('pause'); media.emit('ended'); media.error = { code: 3 }; media.emit('error');
  }
  expect(view.records).toHaveLength(48);
  expect(view.records.filter(record => record.phase === 'error' && record.errorCode === 3)).toHaveLength(6);
  expect(Object.keys(view.records[0]).sort()).toEqual(['type', 'cue', 'phase', 'trusted', 'time', 'epochMilliseconds', 'mediaReadyState', 'paused', 'muted', 'volume', 'currentTime', 'duration', 'errorCode'].sort());
  for (const record of view.records) expect(Buffer.byteLength(JSON.stringify(record))).toBeLessThanOrEqual(4096);
  expect(JSON.stringify(view.records)).not.toMatch(/PRIVATE|capacitor:|localhost|\/assets\//u);
  expect(view.calls).toHaveLength(14); // The observer never suppresses a caller's native play.
});

it('records only actual owned media errors and stops observing on pagehide without changing later playback', () => {
  const view = divinationMediaHarness(); view.location.pathname = '/tu-tap/moc-luan-chiem-sat';
  view.listeners.get('click')!.callback({ isTrusted: true });
  const media = new view.Media(); media.src = 'capacitor://localhost/assets/audio/divination/divination-moc.wav';
  expect(media.play()).toBe(view.promise);
  media.error = { code: 3 }; media.emit('error');
  expect(view.records[0]).toMatchObject({ cue: 'moc', phase: 'error', trusted: true, errorCode: 3 });
  view.location.pathname = '/ca-nhan'; media.emit('playing');
  expect(view.records).toHaveLength(1);
  view.listeners.get('pagehide')!.callback({ isTrusted: true });
  expect(view.Media.prototype.play).toBe(view.originalPlay);
  view.location.pathname = '/tu-tap/moc-luan-chiem-sat'; media.emit('playing');
  expect(view.records).toHaveLength(1);
  expect(media.play()).toBe(view.promise);
  expect(view.calls).toHaveLength(2);
});

it('samples only the exact library search control, preserves node identity and never reads private fields', () => {
  expect(helper).not.toBe('');
  const records: Array<Record<string, unknown>> = [];
  const listeners: Array<{ type: string; options: { capture: boolean; passive: boolean } }> = [];
  const panel = { scrollTop: 2, scrollHeight: 160, clientHeight: 120,
    getBoundingClientRect: () => ({ x: 16, y: 120, width: 350, height: 160 }) };
  const shell = { classList: { contains: (name: string) => name === 'qts-shell--chrome-hidden' } };
  class Input {
    type = 'search';
    isConnected = true;
    owned = true;
    matches(selector: string) { return this.owned && selector === '.kinh-sach-container .search-input'; }
    closest(selector: string) {
      if (!this.isConnected) return null;
      return selector === '.library-top-bar' ? panel : selector === '.qts-shell' ? shell : null;
    }
    getBoundingClientRect() { return this.isConnected
      ? { x: 24, y: 213, width: 190, height: 44 } : { x: 0, y: 0, width: 0, height: 0 }; }
  }
  const input = new Input();
  for (const field of ['value', 'textContent', 'innerText', 'id', 'dataset', 'getAttribute']) {
    Object.defineProperty(input, field, { get() { throw new Error('SENSITIVE field read'); } });
  }
  const location = { pathname: '/kinh-sach' };
  for (const field of ['search', 'href', 'hash']) {
    Object.defineProperty(location, field, { get() { throw new Error('SENSITIVE URL read'); } });
  }
  const document = { activeElement: input as unknown,
    scrollingElement: { scrollTop: 12, scrollHeight: 1800, clientHeight: 844 } };
  const sample = runInNewContext(`(() => { ${helper}\nreturn logLibraryInput; })()`, {
    location, document, HTMLInputElement: Input, performance: { now: () => 1234 },
    numericRect: (rect: object) => ({ ...rect }),
    window: { scrollX: 0, scrollY: 12, innerWidth: 390, innerHeight: 844,
      visualViewport: { offsetLeft: 0, offsetTop: 0, pageLeft: 0, pageTop: 12, width: 390, height: 844, scale: 1 },
      addEventListener: (type: string, _callback: unknown, options: { capture: boolean; passive: boolean }) => listeners.push({ type, options }) },
    log: (detail: Record<string, unknown>) => records.push(JSON.parse(JSON.stringify(detail))),
  }) as (event: { type: string; target: unknown }) => void;
  expect(listeners).toEqual([
    { type: 'focusin', options: { capture: true, passive: true } },
    { type: 'focusout', options: { capture: true, passive: true } },
  ]);
  sample({ type: 'pointerdown', target: input });
  sample({ type: 'pointerup', target: input });
  sample({ type: 'focusin', target: input });
  expect(records[0]).toMatchObject({ scope: 'library-search', path: '/kinh-sach', tag: 'INPUT', inputType: 'search', targetToken: 1, connected: true, active: true });
  input.isConnected = false; input.owned = false; document.activeElement = {};
  sample({ type: 'pointercancel', target: input });
  sample({ type: 'focusout', target: input });
  expect(records[3]).toMatchObject({ targetToken: 1, connected: false, active: false, panelRect: null });
  const replacement = new Input();
  sample({ type: 'pointerdown', target: replacement });
  expect(records[5].targetToken).toBe(2);

  const before = records.length;
  for (const path of ['/ca-nhan', '/login', '/kinh-sach/other']) {
    location.pathname = path; sample({ type: 'pointerdown', target: replacement });
  }
  location.pathname = '/kinh-sach';
  for (const type of ['password', 'text', 'email']) {
    const other = new Input(); other.type = type; sample({ type: 'pointerdown', target: other });
  }
  const foreignSearch = new Input(); foreignSearch.owned = false;
  sample({ type: 'pointerdown', target: foreignSearch });
  sample({ type: 'pointerdown', target: { type: 'search', value: 'SENSITIVE textarea' } });
  sample({ type: 'private-sdk-payload', target: replacement });
  expect(records).toHaveLength(before);

  expect(Object.keys(records[0]).sort()).toEqual(['type', 'phase', 'scope', 'path', 'tag', 'inputType', 'time', 'targetToken', 'connected', 'active',
    'inputRect', 'panelRect', 'chromeHidden', 'panelScrollTop', 'panelScrollHeight', 'panelClientHeight', 'scrollX', 'scrollY',
    'documentScrollTop', 'documentScrollHeight', 'documentClientHeight', 'innerWidth', 'innerHeight', 'visualViewport'].sort());
  for (let index = 0; index < 100; index++) sample({ type: 'pointerdown', target: replacement });
  expect(records).toHaveLength(32);
  expect(JSON.stringify(records)).not.toContain('SENSITIVE');
  for (const record of records) expect(Buffer.byteLength(JSON.stringify(record))).toBeLessThanOrEqual(4096);
  expect(helper).not.toMatch(/preventDefault|stopPropagation|setPointerCapture|\.focus\(|\.blur\(|\.value\b|textContent|innerText|getAttribute|location\.(?:search|href|hash)/u);
});

it('strips nested DEBUG regions while preserving all release whitespace and other conditionals', () => {
  const fixture = 'release-before\r\n#if DEBUG\r\ndebug-before\r\n#if targetEnvironment(simulator)\r\nnested\r\n#endif\r\ndebug-after\r\n#endif\r\n'
    + '#if DEBUG && targetEnvironment(simulator)\r\nprobe\r\n#if canImport(UIKit)\r\nnested-probe\r\n#endif\r\n#endif\r\n'
    + '\r\n#if canImport(UIKit)\r\nrelease-conditional\r\n#endif\r\nrelease-after';
  expect(stripDebugRegions(fixture)).toBe('release-before\r\n\r\n#if canImport(UIKit)\r\nrelease-conditional\r\n#endif\r\nrelease-after');
  expect(() => stripDebugRegions('#if DEBUG\nunfinished\n')).toThrow('Unterminated DEBUG conditional region');
  expect(() => stripDebugRegions('#if DEBUG\ndebug\n#else\nrelease\n#endif\n')).toThrow('DEBUG release branches');
});

it('keeps release bytes, footer schema, public numeric sampling, caps and observer counts unchanged', () => {
  const release = stripDebugRegions(source);
  // Frozen R02 baseline + DivinationHistory SHA-256 fallback & ExternalLinks URLComponents:
  // Pre-R02: 20273 bytes, SHA256 a1ea83f292e700d6146b19f898aaef0fe0e5c62cbb591d8eee0ff7ad5c393afc.
  expect(Buffer.byteLength(release)).toBe(21951);
  expect(createHash('sha256').update(release).digest('hex')).toBe('60ba030c378047d7f2a4aa3c68807f48012d09ab1b10a4bc3aba0957c907db60');
  expect(release).not.toContain('libraryInputTokens');
  expect(release).not.toContain('native-library-search-state');
  expect(release).not.toContain('TuTapQADivinationRemovalProbe');
  expect(source).toContain('guard ProcessInfo.processInfo.arguments.contains("-tutam-qa-events") else { return nil }');
  expect(source).toContain('body.utf8.count <= 4096');
  expect(source).toContain('let limit: UInt64 = 256 * 1024');
  expect(source).toContain('guard size <= limit, UInt64(line.count) <= limit - size else { return }');
  expect(source.match(/addObserver\(/gu)).toHaveLength(3);
  expect(source.match(/new MutationObserver\(/gu)).toHaveLength(1);
  const receiver = source.slice(source.indexOf('    func userContentController('), source.indexOf('    private func appendEvent('));
  for (const clause of ['event["phase"] as? String == "capture"', '["pointerdown", "pointerup", "pointercancel"].contains(eventType)',
    'event["scope"] as? String == "library-search"', 'event["path"] as? String == "/kinh-sach"',
    'event["tag"] as? String == "INPUT"', 'event["inputType"] as? String == "search"', 'event["footer"] as? Bool == true']) expect(receiver).toContain(clause);
  expect(receiver).toContain('"type": capturedLibraryInputScope ? "native-library-search-state" : "native-footer-state", "sourceType": sourceType, "state": state');
  for (const field of ['sourceTime', 'panState', 'translationX', 'translationY', 'velocityX', 'velocityY', 'offsetX', 'offsetY', 'isTracking',
    'insetTop', 'insetBottom', 'insetLeft', 'insetRight', 'adjustedInsetTop', 'adjustedInsetBottom', 'adjustedInsetLeft', 'adjustedInsetRight', 'isDragging', 'isDecelerating']) expect(receiver).toContain(`"${field}":`);
  expect(receiver.indexOf('let scroll = webView.scrollView')).toBeLessThan(receiver.indexOf('eventsQueue.async'));
  expect(receiver.indexOf('NSLog')).toBeGreaterThan(receiver.indexOf('eventsQueue.async'));
});
