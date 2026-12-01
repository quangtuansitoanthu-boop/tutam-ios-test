# Saved-audio deletion durability — 05 September 2026

## Outcome and cause

Favorites and listen-later deletion records are now read from the existing normalized `player_sync_items` owner when the authenticated application uses aggregate or dedicated player sync. This preserves acknowledged deletions through subsequent reads and stale device uploads, while allowing an explicitly newer save.

The browser failure showed an empty saved-audio PUT acknowledged at `2026-09-05T00:33:16.692Z` with both deletion records, followed by a GET showing the original album without those records. The debugging skill guided tracing from this response mismatch into the compatibility bridge.

The narrow D1 regression reproduced the root cause without browser timing: after `putPlayerSync` returned both tombstones, the immediately following `getPlayerSync` returned `sync_tombstones: undefined`. Migration `0018-audio-library-and-speaker.sql` records favorites/listen-later updates and deletions in normalized rows. Its retained playback compatibility projection separately rewrites `pt_player_sync.sync_metadata` from the aggregate snapshot and loses the new library tombstones. Reading the snapshot alone therefore permits old library state to reappear.

## Change

[Sync repository](../../../src/lib/server/repositories/sync-repository.ts) hydrates the two saved-audio collections and their deletion metadata from `player_sync_items` before the service reads or merges them. Existing normalized ordering and per-account ownership are retained. Other snapshot fields and their compare-and-set revision remain intact. Local legacy player IDs keep their existing snapshot path.

No schema migration, browser/UI changes, delays, weakened assertions, production writes, or runtime rebuilds were made for this fix. Existing unrelated worktree edits were preserved.

## Tests and evidence

[Regression](../../../tests/server/runtime-services.test.js) exercises real isolated D1 with the repository migrations:

- Save an album into both collections, then remove both.
- Verify normalized rows contain deletion timestamps and null payloads.
- Read immediately and require the same tombstones returned by the successful deletion.
- Upload stale collections through dedicated player sync and aggregate sync; require both to remain empty and unrelated bookmarks to survive.
- Save the favorite again with a timestamp later than deletion; require it to reappear while the listen-later deletion remains effective.

Red command, before the repository fix:

```sh
npm run test:server -- tests/server/runtime-services.test.js -t 'persists saved-audio tombstones'
```

Exit 1: the immediate GET tombstone assertion received `undefined` instead of the two deletion records.

The same focused test passed after the fix. Broader affected checks also passed:

```sh
npm run test:server -- tests/server/runtime-services.test.js
# 40 tests passed
npm run test:unit -- tests/unit/audio/audio-sync.test.ts tests/unit/audio/audio-player-controller.test.ts
# 22 tests passed across 2 files
```

`npm run check` also passed with 0 errors and the 26 existing CKEditor unused-selector warnings. `git diff --check` passed for the affected files.

The existing cross-browser journey remains owned by the feature tester and was not edited. Rebuilt E2E verification is pending the parent's shared-runtime schedule; the live 8787 harness was left unchanged.
