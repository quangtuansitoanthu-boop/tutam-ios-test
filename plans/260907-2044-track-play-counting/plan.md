---
title: Track play counting correction
status: completed
---

# Track play counting correction

Outcome: first actual play of each track adds one album play; after ended, starting that track again immediately adds another. Pause/resume, buffering, seeking and transport retry do not add plays. No album-wide 30-minute cap.

Constraints: preserve stored totals and public-only visibility, same-origin/CSRF/rate limits, offline playback and practice evidence. No production writes, deploy, history reconstruction or unrelated edits in this fix.

Cause: commit 82f44af made both browser reporter and server deduplicate by album/listener for 30 minutes. Reproduce: play track A, then track B or end/replay A within that interval; expected total 2, actual 1. Direct owners are album-plays browser/service, AudioPlayerController playing/ended, API handler and existing tests. Project is SvelteKit/TypeScript on D1; totals already use atomic batches.

Repair: replace time-window dedup with per-play UUID idempotency. Browser keeps each track's active cycle for the controller lifetime, clears that cycle only on ended, retains it during pause/reload of the same unfinished track, resets on account change. New track cycles are independent. Server validates track URL belongs to a public album and records the event once, atomically increasing the existing aggregate. Add a dedicated event table; retain old listener rows and totals untouched. Event receipts expire after 24 hours; no offline outbox. New POST requires playbackId + trackUrl; outdated clients must refresh (missing body fails closed, audio still works). GET/response shapes unchanged.

Phases (in order):
- [x] Scout and diagnose from source/callers/tests.
- [x] Red regression tests for track transitions/replay.
- [x] Implement reporter/player/server and additive migration; update owning API docs.
- [x] Focused unit, real isolated D1/API and browser playback tests; full core.
- [x] Review and report local completion; production requires a backed-up release separately.

Verification: no existing database is mutated. D1 tests/E2E create isolated fresh schemas. Cover first play, another track, ended/replay, repeat modes, pause/buffering/seek, failed/retried POST, concurrency, private/foreign tracks, aggregate preservation, account switch and ended while pending. Keep existing dirty completion plans/DOCX untouched.

Results (2026-09-07): initial reporter regressions failed 4/4 against the old interface; repaired reporter/controller passed 19 tests, isolated runtime services 50, API contract 54. Full `npm run test:core` passed 1,013 tests with successful build and 0 typecheck errors (26 existing editor CSS warnings). Focused `community-popularity.spec.ts` passed all 3 browser tests, including native audio ending then immediate replay count 1 → 2.

Browser test investigation: seeking the bundled MP3 through the local non-range asset server stalled. Test now accelerates actual native playback to completion without synthesizing media events or mocking the count API. Earlier failing test attempts are resolved by that verified setup change.

Local review: accepted counting rules, transactional retry deduplication, public-track validation, existing totals preservation and unchanged practice/offline behavior checked against source and tests. API request change is intentional and documented; production needs migration 0023 after verified backup, then refreshed clients. No commit, push, deployment or production mutation performed. Existing unrelated dirty files retained; temporary E2E servers stopped.
