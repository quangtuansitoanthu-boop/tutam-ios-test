import { isNativeApp } from './native-platform';
import { hasNativePracticeSounds, playOwnedNativePracticeCue } from './practice-sound-native';

export type DivinationSound = 'shake' | 'coins' | 'moc';
const SOUNDS = {
  shake: { cue: 'divination-shake', source: '/assets/audio/divination/divination-shake.wav', duration: 2225 },
  coins: { cue: 'divination-coins', source: '/assets/audio/divination/divination-coins.wav', duration: 1080 },
  moc: { cue: 'divination-moc', source: '/assets/audio/divination/divination-moc.wav', duration: 1080 },
} as const;

/** Short gesture-only effects. This owns neither a media session nor an ambient player. */
export function createDivinationAudio() {
  let disposed = false, nativeActive = true, pageActive = true;
  let active: { kind: DivinationSound; stop: () => void } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners: Array<{ remove: () => Promise<void> }> = [];
  const pageDocument = typeof document === 'undefined' ? undefined : document;
  const pageWindow = typeof window === 'undefined' ? undefined : window;
  const visible = () => !disposed && nativeActive && pageActive && pageDocument?.visibilityState !== 'hidden';

  function stop(): void {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    const current = active; active = undefined;
    current?.stop();
  }
  function visibility(): void { if (!visible()) stop(); }
  function hide(): void { pageActive = false; stop(); }
  function show(): void { pageActive = true; }
  pageDocument?.addEventListener('visibilitychange', visibility);
  pageWindow?.addEventListener('pagehide', hide);
  pageWindow?.addEventListener('pageshow', show);
  if (isNativeApp()) {
    void import('@capacitor/app').then(({ App }) => {
      const track = async (pending: Promise<{ remove: () => Promise<void> }>) => {
        try { const handle = await pending; if (disposed) await handle.remove(); else listeners.push(handle); } catch { /* DOM visibility remains available. */ }
      };
      if (disposed) return;
      void track(App.addListener('appStateChange', ({ isActive }) => { nativeActive = isActive; if (!isActive) stop(); }));
      void track(App.addListener('pause', () => { nativeActive = false; stop(); }));
      void track(App.addListener('resume', () => { nativeActive = true; }));
    }).catch(() => {});
  }

  function play(kind: DivinationSound, motionMs: number): boolean {
    if (!Object.hasOwn(SOUNDS, kind) || !Number.isFinite(motionMs) || motionMs <= 0 || !visible() || !pageWindow) return false;
    if (active?.kind === kind) return false;
    stop();
    const sound = SOUNDS[kind];
    const reduced = pageWindow.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    const duration = Math.min(sound.duration, motionMs, reduced ? 120 : Infinity);
    const deadline = Date.now() + duration;
    if (hasNativePracticeSounds()) {
      const lease = playOwnedNativePracticeCue(sound.cue, 0.65);
      active = { kind, stop: lease.stop };
      void lease.started; // Bridge failures stay silent and never start a competing WebView output.
    } else {
      if (typeof Audio === 'undefined') return false;
      let audio: HTMLAudioElement;
      try { audio = new Audio(sound.source); } catch { return false; }
      audio.preload = 'none'; audio.volume = 0.65;
      const current = { kind, stop: () => { try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch { /* Optional sound must not block the action. */ } } };
      active = current;
      audio.onended = () => { if (active === current) stop(); };
      try {
        void audio.play().then(() => {
          if (active !== current || !visible() || Date.now() >= deadline) current.stop();
        }).catch(() => { if (active === current) stop(); });
      } catch { stop(); return false; }
    }
    timer = setTimeout(stop, duration);
    return true;
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true; stop();
    pageDocument?.removeEventListener('visibilitychange', visibility);
    pageWindow?.removeEventListener('pagehide', hide);
    pageWindow?.removeEventListener('pageshow', show);
    for (const listener of listeners) void listener.remove().catch(() => {});
    listeners.length = 0;
  }
  return { play, stop, dispose };
}
