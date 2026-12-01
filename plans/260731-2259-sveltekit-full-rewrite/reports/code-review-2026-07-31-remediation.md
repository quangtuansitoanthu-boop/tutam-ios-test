---
title: "Code review: SvelteKit rewrite remediation"
date: 2026-07-31
status: blocked
branch: worktree/sveltekit-full-rewrite
---

# Code Review Summary

## Scope

- Re-reviewed all 17 findings from `code-review-2026-07-31-full-rewrite.md` against rewrite source, tests, configs, deployment scripts and plan acceptance criteria.
- Two-pass pre-landing review applied: blocking production defects first, then non-blocking/cutover concerns.
- Fresh focused verification: API 8/8; sync/ZIP/homepage 5/5; deployment 5/5. User-reported full `npm run test:rewrite`: E2E 30/30, build 19/19, Worker 58/58 plus focused suites.

## Overall Assessment

**BLOCKED.** Remediation closes stored XSS, UI login/comment/view CSRF, legacy 4xx translation, server CAS, OAuth consume ordering, homepage role parity, jobs fail-closed default and per-domain job error isolation. It does not close the end-to-end production contracts below. Green tests currently prove several isolated helpers while bypassing or codifying the broken consumer path.

## Blocking Issues

### P1 — Admin media upload always returns 415

`src/lib/components/admin/books/BookManager.svelte:11-12` still sends `FormData`, while `src/lib/server/http/api-handler.ts:226-229` rejects all multipart requests. `tests/api/api-contract.test.js:137-156` proves rejection, not upload success; the E2E admin journey never uploads media.

Fix: send the raw `File` body with `X-Media-Prefix`, `X-File-Name`, digest and idempotency headers, then add a real browser upload E2E.

### P1 — Presence is dead in the browser

`src/lib/browser/presence.ts:30-33` sends no CSRF header. `src/lib/server/http/security.ts:36-53` requires `public` for guests or the session token for authenticated users, so every real heartbeat returns 403. `scripts/deploy/verify-sveltekit-runtime.js:60-69` supplies `public` manually and masks the defect.

Fix: use the shared browser-session helper and send the correct guest/session token; test guest and authenticated heartbeats through the actual component.

### P1 — Browser sync still loses equal-length divergent state

Server CAS exists, but `src/lib/browser/storage-contract.ts:123-125,180-201` selects one whole array by length; equal lengths choose cloud and overwrite the local item. `src/lib/browser/cloud-sync-coordinator.ts:25-31` writes that result before Tu Tập rereads local state (`src/routes/tu-tap/+page.svelte:416-423`). `tests/parity/storage-contract.test.ts:59-87` codifies replacement instead of convergence.

Fix: merge every array by stable key and item timestamp before storage mutation, then test equal-length divergent devices, delete-vs-update and old/new-client interleavings.

### P1 — Article media failures have no autonomous retry and shared references are unsafe

`src/lib/server/services/articles.ts:87-107` catches tombstone failure, marks the queue row failed, and still returns delete success. The only retry is another DELETE for the already-deleted article; jobs process only media operations and presence (`src/jobs/index.ts:62-77`). The test masks this by issuing a second DELETE (`tests/server/runtime-services.test.js:280-328`). Deletion also tombstones a key without checking whether another article still references it (`articles.ts:67-76,135-170`).

Fix: drain `article_media_cleanup_queue` from bounded jobs with retry/backoff, and prevent tombstoning while a live article reference exists.

### P1 — Secret/session continuity gate cannot pass against real endpoints

`scripts/deploy/verify-secret-continuity.js:19-26` calls `/api/auth/session`, whose legacy and rewrite adapters return `{ session: { id, role, ... } }` without `session.authenticated` (`src/worker/api/auth.js:20-38`; `src/lib/server/auth/sessions.ts:101-121`). The verifier requires `session.authenticated === true` at `verify-secret-continuity.js:68-84`. Tests use a fabricated incompatible response (`tests/deployment/secret-continuity.test.ts:30-43`).

Fix: query `/api/session` or correctly normalize the adapter shape, and test fixtures copied from both real serializers.

### P1 — ZIP limit is checked after unbounded allocation

For missing or false `Content-Length`, `src/lib/browser/audio-downloads.ts:175-193` calls `response.arrayBuffer()` before checking actual bytes. One response can allocate arbitrarily beyond 128 MiB; retained buffers are then duplicated into the ZIP (`src/lib/browser/audio-zip.ts:44-110`). The test uses huge declared headers over tiny bodies (`tests/unit/audio/audio-downloads.test.ts:61-83`).

Fix: read streams incrementally with a shared remaining-byte budget and cancel immediately at the limit; use a substantially lower mobile-safe cap or a streaming ZIP target.

### P1 — Media claims can become permanent after Worker termination

`beginFinalizePut` and cleanup set `finalize_started_at`/`cleanup_claimed_at`, while all reconciliation queries exclude any non-null claim (`src/lib/server/repositories/media-repository.ts:24-35,94-129,165-181`). A termination between claim and completion strands the operation and R2 object forever. Separately, the digest tee detects an oversized body only after the parallel R2 branch may have streamed it (`src/lib/server/services/media.ts:62-76,307-326`).

Fix: make claims expiring leases, reclaim stale leases, and make the counted stream the source passed to R2 so limit breach aborts upload immediately.

### P1 — Archive write rejection still accepts new `archive_id`

`src/lib/server/services/talk-track-policy.ts:8-10` checks only payloads containing `tracks`. `archive_id` remains writable (`src/lib/server/domain/data-contract.ts:54-57,130-153`), so both talk APIs can create an Archive-marked album with no Archive URL. The UI then treats it as immutable (`src/lib/components/audio/AudioAdminEditor.svelte:43,112-114`).

Fix: reject non-empty `archive_id` on create and reject newly introduced/changed values on patch, while allowing unchanged legacy rows.

### P1 — Rollback service worker does not serve offline content

The deployable rollback artifact only installs, activates and claims clients (`scripts/deploy/rollback-artifacts/service-worker-v37-rollback.js:18-34`); it has no `fetch` handler. The live v37 worker has network-first/cache-first offline behavior (`service-worker.js:51-68,104-129`). Current PWA tests cover cache lifecycle only.

Fix: include rollback-safe fetch handling, keep API/auth network-only, and rehearse offline navigation/static fetch against the actual promoted artifact.

### P1 — Cron handoff verifier is not an executable deployed-state gate

`scripts/deploy/verify-jobs-handoff.js:9-33` reads local JSON only. Production config is currently legacy=true/jobs=false. The checklist requires changing both, but those configs are hashed into the immutable manifest (`scripts/deploy/promote-worker-version.js:6-16,35-47`), and no overlay/command verifies deployed vars or one successful cleanup event.

Fix: provide explicit versioned handoff configs/commands and query deployed Worker state/observability before and after each transition; reject overlap and ownerless states from runtime evidence.

## Informational / Cutover Concerns

- `scripts/deploy/verify-secret-continuity.js:51-60` trusts a caller-supplied `candidateDataBoundary='production'`; no route-free production-data candidate config exists, while the production config directly owns `quangtu.vn` (`wrangler.sveltekit.jsonc:117-137`). This is an implementation gap; the actual staging/production continuity run remains an external Phase 9/10 gate.
- Legacy-started OAuth has no transaction cookie (`src/worker/api/auth.js:69-71`), but the rewrite callback requires it before consuming state (`src/lib/server/auth/google-oauth.ts:44-49`). Cutover needs a >=10-minute OAuth-start drain or a bounded compatibility policy.
- Tombstones trust unrestricted client `deletedAt` values (`src/lib/browser/cloud-sync-coordinator.ts:61-81`; `src/lib/server/services/sync.ts:412-440`), so future clock skew can suppress a key indefinitely. Use server receipt time/HLC or bound skew.
- Player fields still have two aggregate owners: Tu Tập writes them through `/api/sync`, while `src/lib/browser/audio-player-controller.ts:327-370` independently hydrates/writes `/api/player-sync`. Cross-table revisions do not coordinate.
- `src/lib/server/auth/oauth-state.ts:89` compares the HMAC signature with `===` despite an existing constant-time helper. Use constant-time comparison at this token boundary.

## Prior Finding Closure Matrix

| Prior # | Result |
|---|---|
| 1 stored XSS | Closed |
| 2 sync CAS/deletion | Partial: server CAS/tombstones closed; browser convergence and clock semantics open |
| 3 login CSRF | Closed |
| 4 authenticated comment/view CSRF | Closed |
| 5 legacy 4xx translation | Closed |
| 6 article media cleanup | Open: failed rows have no job consumer; shared refs unsafe |
| 7 multipart buffering | Partial: server rejects safely; real UI now broken |
| 8 ZIP memory | Open |
| 9 session continuity | Open: verifier cannot parse real response; route-free candidate absent |
| 10 upload/cleanup race | Partial: mutual exclusion added; crash leases and oversized stream remain open |
| 11 rollback artifact | Partial: artifact/manifest exist; offline behavior absent |
| 12 Archive writes | Partial: URLs rejected; `archive_id` accepted |
| 13 homepage CTV visibility | Closed |
| 14 jobs fail-open/handoff | Partial: defaults closed; deployed handoff gate open |
| 15 OAuth consume ordering | Closed |
| 16 per-domain job error boundary | Closed |
| 17 verification gaps | Open: consumer and crash-window paths above remain untested |

## Plan Follow-ups

- Reopen/keep open Phase 2 for browser convergence, media leases and article cleanup consumption.
- Reopen Phase 3 for the broken raw-upload consumer contract.
- Reopen Phase 5 for complete article-media lifecycle.
- Keep Phase 7 open for ZIP bounds and complete Archive rejection.
- Keep Phase 8 open for a functional rollback SW.
- Keep Phases 9-10 blocked on executable continuity/jobs gates plus real route-free candidate, staging, rollback and cutover evidence.

## Metrics

- Type coverage: not instrumented; reported Svelte check/build green.
- Test coverage: not instrumented; no trustworthy percentage.
- Lint: no lint script configured.
- Findings: 10 blocking groups; 5 informational/cutover concerns.

## Unresolved Questions

1. What route-free hostname/config will bind production D1/R2/secrets without attaching `quangtu.vn`?
2. What runtime source will prove exactly one deployed cron owner during handoff?

Status: DONE_WITH_CONCERNS  
Summary: Prior remediation is materially incomplete; ten release-blocking groups remain despite green suites.  
Concerns/Blockers: Upload and presence browser paths are broken; sync still loses data; cleanup/rollback/continuity/jobs gates are not production-safe.
