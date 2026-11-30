import { Capacitor } from '@capacitor/core';
import { nativeAudioPlugin, nativeAudioPrincipalRevision, waitForNativeAudioPrincipal } from './native-audio-principal';
import { isNativeApp, nativePlatform } from './native-platform';

export type DivinationPracticeCue = 'divination-shake' | 'divination-coins' | 'divination-moc';
export interface PracticeSoundsPlugin {
  practiceSound(options: { channel: 'ambient' | 'cue'; source?: string; cue?: 'bell' | 'bowl' | 'khánh' | 'wooden-fish' | DivinationPracticeCue; volume?: number; delayMs?: number; stop?: boolean; ownerId?: string }): Promise<void>;
}

interface OwnedCue { id: string; revision: number; sent: boolean; cancelled: boolean }
let ownedCue: OwnedCue | undefined;
let cueSequence = 0;
function stopOwned(cue: OwnedCue): void {
  if (cue.cancelled) return;
  cue.cancelled = true;
  if (ownedCue === cue) ownedCue = undefined;
  if (cue.sent && cue.revision === nativeAudioPrincipalRevision()) {
    try { void nativeAudioPlugin.practiceSound({ channel: 'cue', ownerId: cue.id, stop: true }).catch(() => {}); } catch { /* Bridge may already be detached. */ }
  }
}

/** A short bundled cue owns only its own native file player, never the talk/ambient player. */
export function playOwnedNativePracticeCue(kind: DivinationPracticeCue, volume: number): { started: Promise<boolean>; stop: () => void } {
  if (ownedCue) stopOwned(ownedCue);
  const cue: OwnedCue = { id: `divination-${Date.now().toString(36)}-${++cueSequence}`, revision: nativeAudioPrincipalRevision(), sent: false, cancelled: false };
  ownedCue = cue;
  const started = (async () => {
    try {
      await waitForNativeAudioPrincipal();
      if (cue.cancelled || ownedCue !== cue || cue.revision !== nativeAudioPrincipalRevision() || !hasNativePracticeSounds()) return false;
      cue.sent = true;
      await nativeAudioPlugin.practiceSound({ channel: 'cue', cue: kind, ownerId: cue.id, volume: Math.max(0, Math.min(1, volume)) });
      return !cue.cancelled && ownedCue === cue && cue.revision === nativeAudioPrincipalRevision();
    } catch { stopOwned(cue); return false; }
  })();
  return { started, stop: () => stopOwned(cue) };
}

export function hasNativePracticeSounds(): boolean {
  return isNativeApp() && nativePlatform() === 'android' && Capacitor.isPluginAvailable('DharmaAudio');
}

// Không fallback sang WebView khi bridge lỗi: sẽ lại giành audio focus của nhạc thiền.
export function playNativePracticeSound(options: Parameters<PracticeSoundsPlugin['practiceSound']>[0]): void {
  // A newer existing bell/bowl caller supersedes a divination lease. Its later cleanup cannot stop that caller.
  if (options.channel === 'cue' && ownedCue) stopOwned(ownedCue);
  void nativeAudioPlugin.practiceSound(options).catch(cause => console.warn('[practice-sound] Native sound unavailable', cause instanceof Error ? cause.message : 'bridge error'));
}
