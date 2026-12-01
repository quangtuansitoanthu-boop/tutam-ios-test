---
title: "Phase 2: Persistent Pháp thoại and personal library"
status: completed_locally
---

# Phase 2: Persistent Pháp thoại and personal library

## Overview

Turn the already-global mini player into a truly persistent player and complete the requested transport, keyboard, Media Session, saved-library and catalog filters.

## Requirements

- Playback continues across route navigation; no leave-page confirmation/automatic close.
- Visible seek back 10s/forward 30s; global keys Space, arrows ±5s and `M` mute, suppressed inside editable controls.
- Media Session supports seek backward/forward and accurate position state.
- Tabs for favorites, listen later and recent; teacher/author and duration filtering.
- Qualified listening time can later feed the common practice session API.

## Files

- Modify `src/lib/components/layout/MasterShell.svelte`, `src/lib/components/audio/AudioMiniPlayer.svelte`, `src/lib/components/audio/AudioCatalog.svelte` and nearby audio components.
- Modify `src/lib/browser/audio-player-controller.ts`, `src/lib/browser/media-session.ts`, `src/lib/browser/audio-sync.ts`.
- Modify talk domain/repository/service owners: `src/lib/server/repositories/talks-repository.ts`, `src/lib/server/services/talks.ts`, `src/lib/server/domain/data-contract.ts`, `src/lib/server/http/api-handler.ts`.
- Add a forward migration for speaker metadata and extend existing `player_sync_items` types for favorites/listen-later.
- Update `tests/unit/audio/**`, `tests/component/audio/audio-catalog-parity.test.ts`, `tests/component/shell/master-shell.test.ts`, `tests/e2e/audio.spec.ts`.

## Contracts

- Audio controller remains the single source for active album/track, position, volume/mute and route-independent keyboard handling.
- Favorites and listen-later are distinct item types in the existing player-sync contract; recent remains ordered by actual playback through the same endpoint/repository/merge owner.
- Duration filter is derived from track duration unless measured query cost requires a persisted aggregate.
- Speaker/teacher is a normalized optional field with deterministic fallback for legacy rows.

## Implementation steps

1. Add a failing navigation regression proving the current close/confirm behavior conflicts with the new contract.
2. Remove the route-leave shutdown while preserving explicit close/stop behavior and session restoration.
3. Cache one controller initialization promise before the dynamic import and test concurrent first access creates one Audio element/listener set.
4. Centralize keyboard and Media Session actions in the global controller; add visible controls and accessible labels.
5. Extend player sync with favorites/listen-later and optimistic, reversible UI; do not create a second sync subsystem.
6. Add speaker metadata and duration filters to admin/catalog DTOs without breaking legacy content.
7. Emit qualified playback evidence behind the Phase 6 adapter boundary.

## Todo

- [x] Record deliberate supersession of the completed audio-navigation plan.
- [x] Implement cross-route persistence and controls.
- [x] Implement saved tabs, recents and filters.
- [x] Add metadata/admin editing and backward-compatible DTO tests.
- [x] Verify desktop/mobile, keyboard, screen reader and Media Session behavior.

## Tests and success criteria

- Playback position advances uninterrupted while navigating away from `/phap-thoai`.
- Keys do nothing in inputs/editors and work globally elsewhere with specified increments.
- Favorites/listen-later/recent converge after reload and cross-device sync.
- Filters combine predictably and legacy talks remain visible.
- Explicit stop/close, offline audio and existing resume behavior still pass.

## Risks and rollback

- Multiple listeners could double-trigger seeks. Enforce one global registration lifecycle and test mount/unmount.
- Kill only new collection/evidence writes if needed; persistent playback can roll back independently.
