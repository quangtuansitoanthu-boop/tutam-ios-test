---
phase: 3
title: "Align playback download and mini-player states"
status: pending
priority: P1
dependencies: [2]
---

# Phase 3: Align playback download and mini-player states

## Overview

Make the album row, action header, auth decoration, transfer progress, and persistent mini-player present one coherent state machine.

## Requirements

- Active row derives from `$audioPlayer.album?.id` + `trackIndex`; playing animation additionally requires `$audioPlayer.playing`.
- Clicking the active track toggles/continues through the global controller; clicking another track loads/resumes it and plays.
- Repeat button cycles `off → one → all`, with visible label/title/`aria-pressed` or equivalent state; reuse `cycleRepeat()`.
- Guest download controls show lock affordance and explanatory accessible names. Authenticated controls remove lock affordance, but all actions still call `authorizeDownload`.
- Offline `none/partial/downloaded`, ZIP/offline busy, cancel, quota/network error, and success states remain visible without changing layout unpredictably.
- Mini-player anatomy and behavior remain production-compatible and synchronized throughout open/close and route navigation.

## State Mapping

| State | Album row | Header action | Mini-player |
|---|---|---|---|
| Same track, paused | gold active tint + play glyph | repeat unchanged | track info, play control |
| Same track, playing | gold active tint + equalizer bars | repeat unchanged | pause control + art spin ring |
| Guest download | download icon + lock badge/title | locked offline/MP3 labels | playback unrestricted |
| Authenticated | no lock badge | normal offline/MP3 labels | unchanged |
| Offline partial/busy | normal row + progress status | progress text + stop | playback continues |
| Offline complete | normal row | “Xóa offline”/saved state | offline source allowed |

## Architecture

Read the existing root store once; pass its snapshot to the album screen. Keep controller calls in small callbacks. Replace the global `trackDownloadPending` boolean with per-track pending identity only if needed to prevent all row controls becoming disabled. Use current status maps/controllers for album transfers and the shared `quangtu:login-required` event for auth takeover.

## Related Code Files

- Modify: `src/lib/components/audio/AudioCatalog.svelte`
- Modify: `src/lib/components/audio/AudioAlbumScreen.svelte`
- Modify: `src/lib/components/audio/AudioMiniPlayer.svelte`
- Modify only if a missing UI-safe method is proven: `src/lib/browser/audio-player-controller.ts`
- Preserve contracts: `src/lib/browser/audio-downloads.ts`, `src/lib/browser/offline-audio-database.ts`, `src/lib/stores/audio-player.svelte.ts`
- Modify tests: `tests/unit/audio/*`, `tests/e2e/audio.spec.ts`

## Implementation Steps

1. Subscribe `AudioCatalog`/screen to `audioPlayer`; calculate `isActive` and `isPlaying` using album ID + index, never local click state.
2. Implement row controls and equalizer bars from legacy selectors. Pause their animation under reduced motion and whenever playback pauses.
3. Wire repeat UI to existing `repeat: 0|1|2`; expose exact Vietnamese labels (`Lặp lại`, `Lặp một bài`, `Lặp tất cả`) and screen-reader state.
4. Derive lock decoration from session role for immediate display, then retain the server capability check on every download. On `401`, close the album through the existing transient-dialog event, open shared login, and return focus to the album trigger after login closes.
5. Preserve offline/ZIP AbortControllers and progress copy. Make busy actions non-reentrant; keep stop action available for either transfer; keep successful track download scoped to that row.
6. Align mini-player visual details with screenshot: `4px` progress rail, max body width `900px`, `42px` artwork, compact info, `36px` controls, `42px` gold play button, volume rail and timer menu. Do not regress its transparent seek input.
7. Verify open album can close while playback continues; mini-player survives route navigation; modal rows rehydrate active state when reopened.

## Todo

- [ ] Album active/playing state follows global player
- [ ] Repeat states visible and operable
- [ ] Guest/auth lock decoration accurate
- [ ] Server authorization remains mandatory
- [ ] Transfer progress/cancel/error stable
- [ ] Mini-player and album rows never disagree

## Success Criteria

- [ ] Track 4 target state matches screenshot in both the row and mini-player.
- [ ] Guest can play but download opens exactly one shared login; initiating album/card regains focus.
- [ ] Authenticated download does not display a lock and still exercises `/api/downloads/access`.
- [ ] Playback, repeat, speed, seek, volume, timer, previous/next and route persistence keep current contracts.

## Risks And Mitigations

- Session role is presentation state, not capability proof. Keep authorization call as the security boundary and test stale-session `401`.
- Frequent audio time updates can rerender a long list. Derive only track index/playing state needed by rows; avoid binding current time into every item.

## Security Considerations

`POST /api/downloads/access` remains a capability gate, not DRM. Do not claim browser media URLs are impossible to save. Avoid leaking CSRF tokens into component props, DOM attributes, logs, or snapshots.
