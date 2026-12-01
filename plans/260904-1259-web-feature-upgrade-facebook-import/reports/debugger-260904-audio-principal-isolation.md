# Persistent audio principal isolation and Dharma-talk evidence - Debugger Report

## Executive Summary

- **Issue:** The root-persistent audio controller outlived `/phap-thoai`, but its principal/session listener lived inside that route. A logout or account switch after navigating away therefore left the previous listener's playback and collections visible and allowed later position writes to keep using the previous principal namespace.
- **Additional gap:** Real Dharma-talk playback did not produce automatic practice evidence, so eligible listened time could not reach verified progress.
- **Status:** Resolved. The root layout now owns the singleton player's session lifecycle; principal changes synchronously terminate and isolate the previous state before selecting and hydrating the next namespace. The controller now records track-scoped `dharma_talk` evidence using honest playing time, without automatic anonymous adoption.

## Root Cause Evidence

1. `MasterShell` subscribes to the module-level `audioPlayer`, so `AudioPlayerController` continues running across client navigation and continues saving on pause, time updates, visibility changes, and page hide.
2. Before this fix, `selectAudioSyncPrincipal` and the `quangtu:session-changed` listener were installed only by `src/routes/phap-thoai/+page.svelte`. Route teardown removed that listener while leaving the controller alive.
3. The controller also hydrated asynchronously before the route listener necessarily selected the SSR user. This allowed a remote response to be applied through whichever global audio principal happened to be selected when it resolved.
4. Merely moving the listener was insufficient: a delayed PUT, an already-running GET/PUT, or a practice-outbox flush could still cross a principal boundary unless the controller owned cancellation and generation checks.
5. The audio controller had no practice evidence handle at all, while the automatic-practice contract already exposed `dharma_talk` and the principal-scoped practice outbox.

## Implemented Safety Policy

- The root layout selects the SSR principal before the persistent player can initialize, installs exactly one session-change listener, and removes it during root cleanup. The `/phap-thoai` route no longer owns session selection.
- Re-selecting the same immutable principal only refreshes session credentials and preserves cross-route playback.
- Changing principal first cancels the audio sync debounce and aborts in-flight remote sync, finishes any active Dharma evidence in the old outbox, saves the old position locally with remote scheduling disabled, and stops playback. It then selects the new audio/outbox namespace, resets all visible player preferences/state, reloads only the new principal's recents/library payload, and performs a generation-guarded remote hydrate.
- Remote GET/PUT operations capture their generation and use abort signals. A response from an earlier principal cannot apply to the newly selected storage namespace.
- Practice outbox session changes use `setSession` plus an authenticated-namespace flush only. Audio login intentionally does **not** call `adoptAnonymousQueue`; guest evidence remains anonymous until the explicit one-time decision on `/tu-tap`.
- A Dharma evidence session starts only on the media element's real `playing` event. Paused and buffering intervals do not contribute to `playedSeconds`; seeking increments evidence metadata but does not inflate played time. Visibility intervals are tracked, and route navigation does not stop evidence because the root controller persists.
- Track changes, end, close, page hide, destroy, logout, and account switch finish the active handle idempotently. `sourceKind` is `dharma_talk`; `sourceId` is the stable track identity `${album.id}:${trackIndex}`; `targetCount` is null; finite catalog duration is floored only in the accepted 1..86400 range; completion emits integer played/client-elapsed seconds.

## Regression Coverage

- Controller tests prove delayed/in-flight player sync cancellation before A to B reset, old/new practice-outbox isolation, honest 70 seconds played across 90 seconds elapsed with a pause and seek, track-scoped source identity, and no guest-queue adoption on login.
- Store coverage proves concurrent first access still creates one controller/listener set and that a principal change reuses and clears that singleton.
- Root ownership coverage proves the listener is installed/cleaned up in `+layout.svelte` and absent from the route.
- Browser coverage logs in as user A, starts playback on `/phap-thoai`, navigates away while playback persists, performs a real logout, verifies the mini-player and A state disappear, then starts guest playback and verifies subsequent writes exist only in the anonymous namespace while A's saved state is unchanged. Back and Forward navigation also retain playback when the principal is unchanged.

## Verification

- Focused audio/practice/principal tests plus root ownership contract: **8 files, 45 tests passed**.
- Focused Playwright (`desktop-1440-light`) for unchanged-principal navigation, Back, Forward, and off-route logout isolation: **4 passed**.
- The new off-route principal test also passed alone after replacing an invalid synthetic guest event with the real logout flow. The synthetic event had retained A's cookie, so the next navigation correctly restored A; that was a test setup defect, not a product isolation failure.
- `npm run check`: **0 errors**; 26 pre-existing unused-selector warnings remain in `ProfessionalRichTextEditor.svelte`.
- `git diff --check`: passed.
- Port 8787 and the focused Playwright runtime were cleanly released after verification.

## Concerns

- None in the scoped behavior. Server-side verifier acceptance for `dharma_talk` is owned by the concurrent practice validation change; this producer uses the exact shared activity/source/duration/evidence contract supplied by that owner.
