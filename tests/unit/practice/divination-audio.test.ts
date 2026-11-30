import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const state = vi.hoisted(() => ({ platform: 'web', available: true, revision: 1,
  play: vi.fn(async (_options?: unknown) => undefined), wait: vi.fn(async () => undefined), reduced: false,
  appListeners: new Map<string, (event?: { isActive: boolean }) => void>(), remove: vi.fn(async () => undefined) }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isPluginAvailable: () => state.available } }));
vi.mock('$lib/browser/native-platform', () => ({ isNativeApp: () => state.platform !== 'web', nativePlatform: () => state.platform }));
vi.mock('$lib/browser/native-audio-principal', () => ({ nativeAudioPlugin: { practiceSound: state.play },
  nativeAudioPrincipalRevision: () => state.revision, waitForNativeAudioPrincipal: state.wait }));
vi.mock('@capacitor/app', () => ({ App: { addListener: vi.fn(async (name: string, callback: (event?: { isActive: boolean }) => void) => {
  state.appListeners.set(name, callback); return { remove: state.remove };
}) } }));
import { createDivinationAudio } from '$lib/browser/divination-audio';
import { playNativePracticeSound, playOwnedNativePracticeCue } from '$lib/browser/practice-sound-native';

class TestAudio {
  static instances: TestAudio[] = [];
  static nextPlay: (() => Promise<void>) | undefined;
  preload = ''; volume = 1; onended: (() => void) | null = null;
  play = vi.fn(async () => undefined); pause = vi.fn(); removeAttribute = vi.fn(); load = vi.fn();
  constructor(readonly source: string) {
    if (TestAudio.nextPlay) { this.play.mockImplementation(TestAudio.nextPlay); TestAudio.nextPlay = undefined; }
    TestAudio.instances.push(this);
  }
}
let pageDocument: EventTarget & { visibilityState: string };
let pageWindow: EventTarget;
const owners: ReturnType<typeof createDivinationAudio>[] = [];
const owner = () => { const result = createDivinationAudio(); owners.push(result); return result; };
const flush = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); };
beforeEach(() => {
  vi.useFakeTimers(); state.platform = 'web'; state.available = true; state.revision = 1; state.reduced = false;
  state.play.mockReset().mockResolvedValue(undefined); state.wait.mockReset().mockResolvedValue(undefined);
  state.appListeners.clear(); state.remove.mockClear(); TestAudio.instances = []; TestAudio.nextPlay = undefined;
  pageDocument = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  pageWindow = Object.assign(new EventTarget(), { matchMedia: () => ({ matches: state.reduced }) });
  vi.stubGlobal('document', pageDocument); vi.stubGlobal('window', pageWindow); vi.stubGlobal('Audio', TestAudio);
});
afterEach(() => { for (const controller of owners.splice(0)) controller.dispose(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('gesture-only divination sound', () => {
  it('ships small nonempty PCM cues with the actual motion durations and a soft unclipped envelope', () => {
    for (const [name, milliseconds] of [['shake', 2225], ['coins', 1080], ['moc', 1080]] as const) {
      const wav = readFileSync(`assets/audio/divination/divination-${name}.wav`);
      expect(wav.toString('ascii', 0, 4)).toBe('RIFF'); expect(wav.toString('ascii', 8, 12)).toBe('WAVE');
      expect(wav.readUInt16LE(20)).toBe(1); expect(wav.readUInt16LE(22)).toBe(1);
      expect(wav.readUInt32LE(24)).toBe(22050); expect(wav.readUInt16LE(34)).toBe(16);
      const samples = wav.readUInt32LE(40) / 2;
      expect(Math.abs(samples / 22050 * 1000 - milliseconds)).toBeLessThan(.05);
      let peak = 0;
      for (let offset = 44; offset < wav.length; offset += 2) peak = Math.max(peak, Math.abs(wav.readInt16LE(offset)));
      expect(peak).toBeGreaterThan(1000); expect(peak).toBeLessThan(8200);
      expect(wav.readInt16LE(44)).toBe(0); expect(wav.readInt16LE(wav.length - 2)).toBe(0);
      expect(wav.length).toBeLessThan(100000);
    }
  });
  it('has no autoplay or asset load on mount, invalid actions, hidden document or disposal', () => {
    const controller = owner();
    expect(TestAudio.instances).toHaveLength(0);
    expect(controller.play('invalid' as 'shake', 1000)).toBe(false);
    expect(controller.play('shake', 0)).toBe(false);
    pageDocument.visibilityState = 'hidden'; expect(controller.play('coins', 1080)).toBe(false);
    pageDocument.visibilityState = 'visible'; controller.dispose(); expect(controller.play('moc', 1080)).toBe(false);
    expect(TestAudio.instances).toHaveLength(0); expect(state.play).not.toHaveBeenCalled();
  });
  it('starts once per ongoing action and permits a fresh gesture after its motion deadline', () => {
    const controller = owner(); expect(controller.play('shake', 2225)).toBe(true);
    expect(controller.play('shake', 2225)).toBe(false); expect(TestAudio.instances).toHaveLength(1);
    vi.advanceTimersByTime(2224); expect(TestAudio.instances[0].pause).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1); expect(TestAudio.instances[0].pause).toHaveBeenCalledOnce();
    expect(controller.play('shake', 2225)).toBe(true); expect(TestAudio.instances).toHaveLength(2);
  });
  it('switches its own gesture without overlap and stops reduced motion at120ms', () => {
    const controller = owner(); controller.play('coins', 1080); const coins = TestAudio.instances[0];
    state.reduced = true; controller.play('moc', 1080); expect(coins.pause).toHaveBeenCalledOnce();
    const wood = TestAudio.instances[1]; vi.advanceTimersByTime(119); expect(wood.pause).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1); expect(wood.pause).toHaveBeenCalledOnce();
  });
  it('never resumes on foreground or replays after its controller has been disposed', () => {
    const controller = owner(); controller.play('coins', 1080); const audio = TestAudio.instances[0];
    pageDocument.visibilityState = 'hidden'; pageDocument.dispatchEvent(new Event('visibilitychange'));
    expect(audio.pause).toHaveBeenCalledOnce(); pageDocument.visibilityState = 'visible'; pageDocument.dispatchEvent(new Event('visibilitychange'));
    expect(audio.play).toHaveBeenCalledOnce(); controller.dispose();
    pageWindow.dispatchEvent(new Event('pageshow')); expect(controller.play('coins', 1080)).toBe(false);
  });
  it('a late old web play completion cannot stop or resume the next sound', async () => {
    let resolvePlay!: () => void;
    TestAudio.nextPlay = () => new Promise<void>(resolve => { resolvePlay = resolve; });
    const controller = owner(); controller.play('shake', 2225); const old = TestAudio.instances[0];
    controller.play('coins', 1080); const next = TestAudio.instances[1];
    expect(old.pause).toHaveBeenCalledOnce(); resolvePlay(); await flush();
    expect(old.play).toHaveBeenCalledOnce(); expect(next.pause).not.toHaveBeenCalled(); expect(next.play).toHaveBeenCalledOnce();
  });
  it('iOS retains the existing local web fallback and never invokes an unsupported native cue', () => {
    state.platform = 'ios'; const controller = owner(); controller.play('coins', 1080);
    expect(TestAudio.instances[0].source).toBe('/assets/audio/divination/divination-coins.wav'); expect(state.play).not.toHaveBeenCalled();
  });
});

describe('native cue ownership', () => {
  it('stops its own native cue on app background without resuming it on foreground', async () => {
    state.platform = 'android'; const controller = owner(); controller.play('coins', 1080);
    await vi.waitFor(() => expect(state.appListeners.has('appStateChange')).toBe(true)); await flush();
    const start = state.play.mock.calls.find(([options]) => (options as { cue?: string })?.cue === 'divination-coins');
    expect(start).toBeTruthy(); const id = (start![0] as { ownerId: string }).ownerId;
    state.appListeners.get('appStateChange')!({ isActive: false });
    expect(state.play).toHaveBeenLastCalledWith({ channel: 'cue', ownerId: id, stop: true });
    const count = state.play.mock.calls.length;
    state.appListeners.get('appStateChange')!({ isActive: true }); state.appListeners.get('resume')!();
    vi.advanceTimersByTime(2000); expect(state.play).toHaveBeenCalledTimes(count);
    controller.dispose(); expect(state.remove).toHaveBeenCalledTimes(3);
  });
  it('waits for the selected principal and drops a gesture cancelled before the bridge is ready', async () => {
    state.platform = 'android'; let release!: () => void;
    state.wait.mockReturnValue(new Promise<void>(resolve => { release = resolve; }));
    const controller = owner(); controller.play('shake', 2225); expect(state.play).not.toHaveBeenCalled();
    controller.stop(); release(); await flush(); expect(state.play).not.toHaveBeenCalled(); expect(TestAudio.instances).toHaveLength(0);
  });
  it('does not send a queued cue or old cleanup into a newer principal', async () => {
    state.platform = 'android'; let release!: () => void;
    state.wait.mockReturnValue(new Promise<void>(resolve => { release = resolve; }));
    const lease = playOwnedNativePracticeCue('divination-moc', .65);
    state.revision = 2; release(); expect(await lease.started).toBe(false); lease.stop(); expect(state.play).not.toHaveBeenCalled();
  });
  it('a classic bell supersedes the owned file cue and stale disposal cannot stop the bell', async () => {
    state.platform = 'android'; const lease = playOwnedNativePracticeCue('divination-coins', .65);
    expect(await lease.started).toBe(true); const cue = state.play.mock.calls[0][0] as unknown as { ownerId: string };
    playNativePracticeSound({ channel: 'cue', cue: 'bell' });
    expect(state.play).toHaveBeenNthCalledWith(2, { channel: 'cue', ownerId: cue.ownerId, stop: true });
    expect(state.play).toHaveBeenNthCalledWith(3, { channel: 'cue', cue: 'bell' });
    lease.stop(); expect(state.play).toHaveBeenCalledTimes(3);
  });
  it('old-owner disposal cannot stop a newer divination cue', async () => {
    state.platform = 'android'; const first = playOwnedNativePracticeCue('divination-shake', .65); await first.started;
    const second = playOwnedNativePracticeCue('divination-moc', .65); await second.started;
    state.play.mockClear(); first.stop(); expect(state.play).not.toHaveBeenCalled();
    second.stop(); expect(state.play).toHaveBeenCalledWith(expect.objectContaining({ channel: 'cue', stop: true, ownerId: expect.any(String) }));
  });
  it('bridge failure stays silent and does not create a competing WebView output', async () => {
    state.platform = 'android'; state.play.mockRejectedValue(new Error('native decoder unavailable'));
    const controller = owner(); controller.play('coins', 1080); await flush();
    expect(TestAudio.instances).toHaveLength(0);
  });
});
