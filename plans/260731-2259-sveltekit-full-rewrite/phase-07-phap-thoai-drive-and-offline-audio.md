---
phase: 7
title: "Pháp Thoại, Drive and offline audio"
status: completed_locally
priority: P1
dependencies: [2, 3, 4]
---

# Phase 7: Pháp Thoại, Drive and offline audio

## Overview

Rebuild album catalog/player, resume/sync, Media Session, downloads, legacy IndexedDB offline, admin editor và Drive scanner.

## Requirements

- Giữ `tutam_offline_audio` version 1, stores/keyPaths/object shapes; không copy GB blob sang DB mới.
- Giữ local/global positions, recent list, newest-`savedAt` sync, retry/repeat/speed/sleep semantics.
- Guest nghe public. Login gate authorizes official download UI/workflows only; it is UX friction, not DRM and cannot prevent saving publicly delivered bytes. Private authorization remains server-side.
- Remove Archive.org create/import UI and write path. Continue reading legacy Archive URLs already stored. Drive scan remains the supported admin ingestion path with dry-run/apply/idempotency.

## Architecture

Persistent audio store at root layout survives Svelte navigation. Audio/Media Session/IDB/download controllers are browser-only and explicitly dispose blob URLs/listeners/readers. UI components consume store, not own `<audio>` lifecycle.

## File Inventory

| Action | Path | Purpose / test impact |
|---|---|---|
| Create | `src/routes/phap-thoai/+page.{server.ts,svelte}` | catalog/album route |
| Create | `src/lib/components/audio/{catalog,album,player,downloads,admin}/*` | feature UI |
| Create | `src/lib/stores/audio-player.svelte.ts` | persistent player state |
| Create | `src/lib/browser/{offline-audio-database,media-session,audio-downloads}.ts` | IDB/media APIs |
| Create | `tests/unit/audio/*`, `tests/e2e/{audio,offline-audio,drive-admin}.spec.ts` | parity/failure |
| Preserve | `phap-thoai.html` | oracle; remove only Phase 10 |

## Function / Interface Checklist

- [ ] IDB opens same DB v1 and reads preseeded blobs without upgrade/data rewrite.
- [ ] Network retry 2/4/6/8s, resume >10s, speeds/repeat/timer match current.
- [ ] Media Session handlers/metadata persist across route navigation and clean on teardown.
- [ ] Parity definition is album-level resume across already completed tracks; abort may discard current track bytes, keeps completed tracks, cancels reader and blocks duplicate starts.
- [ ] ZIP/single/offline downloads call server gate before bytes.
- [ ] No test or copy claims direct public media/audio URLs are impossible to save.
- [ ] Drive scan safe-renders names, guards duplicate requests and preserves album IDs.
- [ ] Archive policy is explicit; no hidden provider write path remains.
- [ ] Existing Archive-backed rows remain playable/readable, but no admin/CTV control can create a new Archive import.

## Dependency Map

Phase 2 Drive/media services + Phase 3 API + Phase 4 shell → audio feature; Phase 8 tests SW/offline interaction; Phase 10 real-network cutover.

## Implementation Steps

1. Preseed legacy IDB/localStorage fixtures; write player/download lifecycle tests.
2. Build catalog/topics/search/sort/private/recent/offline and album screen.
3. Build persistent player, resume, sync, Media Session, background/retry behavior.
4. Port album-level offline resume/quota/progress/retry/abort/delete; bound per-track memory and explicitly defer chunk-store/OPFS redesign.
5. Port admin/CTV album editor; remove Archive import/create controls and retain read-only legacy URL compatibility tests.
6. Port admin Drive dry-run/apply scanner; verify 23 sources/721-track baseline without mutation surprises.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | preseeded IDB GB-style blobs | recognized/playable, no migration loss |
| Critical | route change/background/lock screen | playback/store survives |
| Critical | partial/abort/retry/low quota | recoverable, no corrupt album |
| High | 4G-style failures and Range | retries/resume exact |
| High | private/download role matrix | no disclosure/bypass |
| High | Drive dry-run/apply/rescan | idempotent created/updated/skipped |

## Todo

- [ ] Archive import removed; legacy URL playback compatibility passes.
- [ ] Catalog/player/resume/sync parity complete.
- [ ] Legacy IDB/offline/download flows pass.
- [ ] Admin editor and Drive scanner pass role/idempotency tests.

## Success Criteria

- Existing offline albums and positions remain usable after cutover.
- Playback works on 4G/5G/Wi-Fi, background and lock screen.
- Admin Drive/media flows preserve D1 IDs and authorization.

## Risk Assessment / Security

- Highest data-loss risk: never bump/delete IDB without proven migration and backup path.
- Abort streams, revoke object URLs and bound ZIP memory.
- Gate: IDB fixture + audio e2e + Drive/Range integration + real mobile/network smoke.

## Next Steps

- Phase 8 owns service-worker cutover around completed browser-heavy routes.
