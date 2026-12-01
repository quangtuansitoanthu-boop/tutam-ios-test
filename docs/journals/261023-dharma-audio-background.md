# Android Dharma-talk background playback

The original Android player used HTMLAudioElement inside Capacitor WebView. Web Media Session metadata alone did not provide an Android foreground playback service. The app now uses Media3 ExoPlayer and MediaSessionService on Android; browser and iOS playback retain the existing web implementation.

## Ownership and behavior

- DharmaPlaybackService owns playback, audio focus, noisy-device handling, network wake locks, the full playlist, repeat mode, and sleep timers. Media3 publishes the system media notification and lock-screen controls.
- The Capacitor plugin connects through MediaController. Removing the activity/controller does not stop an active service. A new WebView can reattach to an existing native session.
- NativeTalkAudio adapts player events into the existing UI/progress pipeline. Queue identifiers reject callbacks from a previously selected album. Explicit close/logout/destroy commands stop and clear the native playlist.
- Existing offline downloads are copied to app-private cache in bounded chunks. The native data source checks this cache when opening a track, including autonomous background playlist transitions. IndexedDB remains the offline library’s source of truth.
- A battery-settings action appears in the expanded player when Android reports an actual background restriction. It opens the app’s settings; the app neither requests blanket battery exemptions nor silently changes device power settings.

## Validation

- Type checking: no errors; existing Svelte warnings remain.
- Unit tests cover queue setup, lock-screen state synchronization, stale-event isolation, stop-on-destroy, session reattachment, bounded offline transfers, and the existing audio controller.
- Android 17 emulator: MediaSession active, mediaPlayback foreground service active, PUBLIC MediaStyle notification, lock-screen artwork/title/seek controls, pause/resume through system controls, and automatic progression to the second track while locked.
- Isolated `.audioqa` package: a six-second native sleep timer paused playback while locked; reloading the WebView restored the running session at the same position; a lecture whose original URL deliberately could not resolve played successfully from a migrated IndexedDB download.
- Device-specific Samsung/Xiaomi/Oppo power policies require testing on those physical devices. The emulator’s HTTPS trust store does not trust this workstation’s intercepted remote certificate chain; bundled local audio was used for device playback checks without weakening TLS validation.

## References

- Android: [Background playback with MediaSessionService](https://developer.android.com/media/media3/session/background-playback)
- Android: [Player events](https://developer.android.com/media/media3/exoplayer/listening-to-player-events)
- Android: [Background audio hardening](https://developer.android.com/about/versions/17/changes/bg-audio)

For an isolated emulator package, build debug with `-PqaApplicationIdSuffix=.audioqa`. Production application ID is unchanged.
