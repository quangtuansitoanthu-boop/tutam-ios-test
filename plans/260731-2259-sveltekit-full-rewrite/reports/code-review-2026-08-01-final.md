---
title: "Final code review: SvelteKit rewrite remediation"
date: 2026-08-01
status: blocked
branch: worktree/sveltekit-full-rewrite
---

# Code Review Summary

## Scope

- Re-reviewed the full rewrite remediation against the prior 10 blocking groups and 5 informational concerns.
- Focused files: browser sync/presence/audio, server sync/media/article/talk services and repositories, compatibility API handler, rollback artifact, jobs Worker and deployed-state verifiers, plus their API/server/parity/PWA/deployment/E2E tests.
- Two-pass pre-landing review applied: production blockers first; verification and operational gaps second.
- Scout edge cases: equal-timestamp sync ties, legacy player-state migration, session-token refresh, raw-upload rejection, exact adapter fixtures, shared-media cleanup races, and split Cloudflare deployments.

## Overall Assessment

**BLOCKED.** Most prior findings are now materially fixed and the compatibility `DELETE /api/data/baiviet` path is routed through durable media cleanup. However, two user-data continuity defects and two concurrency/deployment-safety defects remain. Passing suites do not exercise these interleavings.

## Critical Issues

None identified beyond the P1 high-priority blockers below.

## High Priority

### P1 — Browser sync does not converge on equal-timestamp edits

`src/lib/browser/storage-contract.ts:123-132` iterates cloud then local and replaces on `>=`, so equal timestamps always retain the local value. The server resolves the same tie using stable canonical ordering (`src/lib/server/services/sync.ts:279-287`). A device can therefore repeatedly restore its local variant after the server selected the other variant. This is reachable for practice records because identity is `id` while timestamp resolution can fall back to the unchanged calendar `date` (`storage-contract.ts:135-180`).

The added parity test (`tests/parity/storage-contract.test.ts:93-117`) covers equal-length arrays but gives the conflicting shared items different `savedAt` values; it does not prove convergence on a tie.

Fix: share one timestamp-plus-canonical tie-breaker between browser and server, and test two devices pulling/pushing same-key, same-timestamp, different-content records until both converge.

### P1 — Cutover drops legacy cloud playback state on new or cleared browsers

Legacy production stores playback state in `user_sync_data` (`src/scripts/main-application.js:6528-6565,6619-6635`). The rewrite's sole player owner reads only `pt_player_sync` through `/api/player-sync` (`src/lib/browser/audio-player-controller.ts:327-370`), while aggregate practice sync deliberately ignores the legacy player fields (`src/lib/browser/practice-storage.ts:106-156`). `createSyncService.getPlayerSync()` returns an empty result when `pt_player_sync` has no row and never falls back to `user_sync_data` (`src/lib/server/services/sync.ts:68-78`; `src/lib/server/repositories/sync-repository.ts:42-43,97-118`).

Existing users opening the rewrite on a fresh device therefore lose their last position, album positions, and recent albums even though the data still exists in D1.

Fix: when the player row is absent, atomically seed it from the same user's legacy aggregate player fields, then keep `/api/player-sync` as the only writer. Add a migration/fallback test covering a legacy-only row and concurrent first reads/writes.

### P1 — Article shared-reference protection has a check-then-tombstone race

The retry queue, compatibility DELETE routing, bounded job drain, deterministic idempotency, and static shared-reference checks are fixed. The remaining flow still performs `hasLiveArticleReference()` and `tombstoneMediaForCleanup()` as separate operations (`src/lib/server/services/articles.ts:126-153`). A concurrent article create/update can add the same object key after the check and before tombstoning. The queue then marks the object terminally tombstoned and later cleanup can delete media referenced by a live article.

Current tests prove pre-existing shared references, not the interleaving.

Fix: make reference admission and tombstoning mutually exclusive with a transactional reference table/state transition, or make article writes validate/reserve media against the same D1 transaction used to claim deletion. Add a deterministic barrier-based race test.

### P1 — Deployed cron handoff can approve split active versions

`readDeployedState()` selects the first deployed version with `percentage > 0` (`scripts/deploy/verify-jobs-handoff.js:33-46`). During a traffic split, another active version may carry the opposite jobs flag. The verifier can therefore approve “exactly one owner” while the Worker actually has overlapping or ownerless scheduled behavior. The deployment test supplies only one 100% version (`tests/deployment/jobs-handoff.test.ts:58-96`) and misses this case.

The cleanup log itself also lacks the `workerName` and `versionId` fields demanded by the evidence verifier (`src/jobs/index.ts:45-60` versus `verify-jobs-handoff.js:55-61`), leaving evidence provenance dependent on manual enrichment.

Fix: reject deployed state unless exactly one active version exists at 100%, or inspect every active version and require the same expected flag. Produce verifier-consumable cleanup evidence directly from trusted Worker/tail metadata, then test split-version rejection.

## Medium Priority

### P2 — Presence cannot recover from session-token bootstrap failure

If the initial `/api/session` call fails for a browser that still has an authenticated cookie, the layout permanently starts presence with `public` (`src/routes/+layout.svelte:40-55`). The server recognizes the cookie and rejects that CSRF token; `startPresence()` captures it for every retry (`src/lib/browser/presence.ts:20-45`). The same stale-token behavior applies after a long-lived session changes.

Fix: pass an async token provider or refresh session/token after a 403 before retrying.

### P2 — ZIP is bounded but still has a high mobile peak

Incremental response reading now cancels at the shared 128 MiB limit, closing the unbounded-allocation defect. It still retains per-track chunks, assembled track buffers, ZIP entries, and the final Blob concurrently (`src/lib/browser/audio-downloads.ts:174-230` and `src/lib/browser/audio-zip.ts`). Peak memory can substantially exceed the nominal limit.

Fix: lower the cap to a measured mobile-safe value or stream ZIP output to a file sink.

### P2 — Trust-boundary and continuity tests do not use the strongest fixtures

- The raw upload happy path is real and persists to R2, but no new-service regression sends more bytes than declared/allowed and proves the R2 upload is aborted with no manifest row.
- `tests/deployment/secret-continuity.test.ts:30-55` labels a nested invented payload as the rewrite fixture even though both real `/api/auth/session` adapters serialize a flat session. The normalizer works today, but the test will not detect real adapter drift.

## Low Priority

None worth landing noise.

## Edge Cases Found by Scout

- Same key, same timestamp, different content across devices.
- Legacy-only `user_sync_data` player fields with no `pt_player_sync` row.
- Article reference created between cleanup reference check and tombstone.
- Two Cloudflare versions simultaneously active with different jobs bindings.
- Authenticated cookie plus failed/stale session-token bootstrap.
- Unknown-length upload exceeding the declared or global byte limit.

## Materially Closed Findings

- Admin uses raw upload with SHA-256 and required headers; real local UI upload succeeds.
- Guest and authenticated presence requests send the expected CSRF token on normal bootstrap.
- Server-receipt tombstones remove client future-clock authority.
- Media finalize/cleanup claims are expiring leases; counted input feeds a fixed-length upload.
- Article failures are drained autonomously; compatibility `DELETE /api/data/baiviet` uses that lifecycle.
- New Archive URLs and non-empty introduced/changed `archive_id` values are rejected while legacy rows remain readable.
- Rollback service worker preserves offline document/static behavior and keeps API/auth network-only.
- OAuth HMAC comparison is constant-time.
- Rollback and handoff configs are included in the immutable promotion artifact.

## Recommended Actions

1. Align browser/server sync tie-breaking and add true convergence coverage.
2. Add atomic legacy aggregate-to-player fallback/seed before cutover.
3. Close the article reference/tombstone TOCTOU race.
4. Make the deployed jobs gate reject split-version ambiguity and emit trustworthy evidence.
5. Add the presence refresh and missing negative/adapter-fixture tests.
6. Re-run `npm run test:rewrite`, then execute route-free production-data continuity, staging, rollback rehearsal, deployed cron handoff, and production cutover gates. These executions are release gates, not current code defects.

## Plan Follow-ups

- Reopen Phase 2 for deterministic sync convergence and legacy player-state migration.
- Reopen Phase 5 for atomic shared-media reference safety.
- Keep Phase 9 implementation open for split-version cron verification; staging execution remains externally pending.
- Keep Phase 10 pending for route-free production-data continuity, OAuth-start drain, rollback rehearsal, handoff evidence, and explicit cutover approval.
- Do not mutate plan status until the lead verifies these fixes and external gate evidence.

## Metrics

- Fresh focused runs: API 10/10; server 15/15; PWA 11/11; jobs 6/6; deployment 6/6; parity 11/11; reader/admin Playwright 7/7.
- Full rewrite run reported by lead: passed, including E2E 32/32.
- Type coverage: not instrumented; full Svelte check/build reported green.
- Test coverage: not instrumented; no trustworthy percentage.
- Linting issues: no standalone lint script configured.
- Findings: 4 blocking groups; 3 non-blocking groups.

## External Release Gates

- No route-free candidate bound to production D1/R2/secrets has been exercised yet.
- No authenticated legacy-to-candidate continuity evidence, staging promotion, rollback rehearsal, deployed jobs handoff, or production cutover evidence exists yet.
- Legacy-started OAuth needs the documented drain window before route switch because the rewrite callback requires its binding cookie.

These are explicit release prerequisites, not implementation defects by themselves.

## Unresolved Questions

1. Which route-free hostname/config will bind production data for the authenticated continuity run?
2. Will jobs evidence be generated from trusted tail metadata, and how will its Worker version be bound cryptographically or operationally to the verified deployment?

Status: DONE_WITH_CONCERNS  
Summary: Most remediation is correct and focused/full suites pass, but four P1 production-safety defects still block cutover.  
Concerns/Blockers: Equal-timestamp sync divergence, missing legacy player-state migration, article cleanup TOCTOU, and split-version cron handoff verification.
