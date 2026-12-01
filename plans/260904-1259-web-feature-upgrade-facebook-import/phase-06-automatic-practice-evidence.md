---
title: "Phase 6: Automatic practice session evidence"
status: completed_locally
---

# Phase 6: Automatic practice session evidence

## Overview

Replace the manual log contract with append-only, idempotent automatic practice sessions produced by meditation, rosary, scripture/model-chant reading and Dharma-talk listening.

## Requirements

- Server-issued or collision-safe session IDs and server-derived accepted totals.
- Meditation logs only at >=80% target; hidden time pauses; DeviceMotion is optional supporting evidence, never the sole accessibility gate.
- Rosary accepts only actual gesture/keyboard/button interactions and ignores intervals below 0.4 seconds; commit actual count once at finish.
- Scripture completion requires 100% scroll depth plus content-specific minimum reading time; model audio requires sequential full playback with no disallowed skip.
- Qualified Dharma-talk minutes use the same practice session contract.
- Offline submissions replay once; impossible/tampered summaries are rejected or capped with explicit reason.
- End state removes manual entry UI/API while preserving migrated historical totals.

## Files

- Replace/refactor `src/lib/browser/practice-storage.ts`, `src/lib/domain/practice/logs.ts`, `state.ts`, `stats.ts` around Phase 1 contracts.
- Modify `src/lib/components/practice/tracker/PracticeTracker.svelte`, `PracticeLogModal.svelte` and activity producers.
- Modify `src/lib/server/services/sync.ts`, `/api/sync` dispatch and compatibility clients so new `practice_logs` writes are rejected/ignored after cutover.
- Add practice repositories/services/routes under `src/lib/server/` and `src/lib/server/http/api-handler.ts`.
- Add offline submission queue under `src/lib/browser/` following existing sync patterns.
- Integrate audio evidence boundary from `src/lib/browser/audio-player-controller.ts`/`audio-sync.ts`.
- Update all `tests/unit/practice/**`, audio tests and `tests/e2e/tu-tap.spec.ts`.

## Evidence contract

- Lifecycle events use monotonic client elapsed values plus server receipt times; raw high-frequency sensor data is not retained.
- Verification results are named (`accepted`, `below_threshold`, `incomplete`, `implausible`, `unsupported`) with non-sensitive reason codes.
- Server recomputes totals from accepted sessions; clients cannot directly increment leaderboard/achievement totals.
- Historical manual rows remain readable and are marked legacy; no new manual submissions after cutover.

## Implementation steps

1. Add migration/repository/API tests for session lifecycle, idempotent completion and owner isolation.
2. Build a browser session controller and durable offline completion queue.
3. Instrument meditation visibility/elapsed evidence and the 80% rule with accessible fallback.
4. Instrument rosary accepted interactions and 0.4-second anti-spam.
5. Instrument scripture scroll/min-time and sequential model-audio completion.
6. Convert qualified Dharma-talk playback to session evidence.
7. Migrate read-side aggregates, remove manual write UI/API and reconcile historical totals.
8. Disable legacy `/api/sync` manual practice writes and prove old clients cannot affect new totals/rankings.

## Todo

- [x] Implement typed session API/repository and offline queue.
- [x] Implement each producer and threshold tests.
- [x] Implement server-derived totals and legacy read compatibility.
- [x] Remove manual logging only after producer acceptance suite passes.
- [x] Reject legacy manual log submissions server-side while preserving read-only history.
- [x] Test hidden tab, clock changes, duplicate replay, unsupported sensors and tampering.

## Success criteria

Every supported practice type creates at most one accepted completion from genuine session evidence, offline replay is lossless/idempotent, totals are server-derived and there is no remaining manual-entry path.

## Risks and rollback

- Client evidence is tamperable and sensor support varies. Avoid fraud-proof claims; use plausibility caps/rate limits and inclusive fallbacks.
- Keep legacy rows read-only and gate new auto producers independently so an incident does not destroy history.
