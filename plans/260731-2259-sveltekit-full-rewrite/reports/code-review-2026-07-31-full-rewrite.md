---
title: "Code review: SvelteKit full rewrite"
date: 2026-07-31
status: blocked
branch: worktree/sveltekit-full-rewrite
---

# Code Review Summary

## Scope

- Focus: production-readiness review of the complete SvelteKit rewrite, including modified tracked files and untracked source, tests, configs, workflows, deployment scripts and PWA artifacts.
- Reviewed: `src/routes/**`, `src/lib/**`, `src/jobs/**`, `src/service-worker.ts`, `static/**`, `tests/**`, `scripts/deploy/**`, both Wrangler configs, package scripts and GitHub workflows. Baseline comparison used `src/worker/**`, legacy browser code, `README.md`, `docs/api-contract.md`, and the full rewrite plan/phases.
- Size: 332 source/config/static files discoverable by `rg`; 21,870 TS/JS/Svelte LOC in `src/**` and deployment scripts; 63 TS/JS test files (4,927 LOC). Rewrite is largely untracked, so a normal `git diff` alone does not represent review scope.
- Scout: edge-case scouting was done before systematic review. Parallel scout could not start because all agent slots were occupied; affected dependents and boundary conditions were traced locally.

## Overall Assessment

**BLOCKED — not production-ready.** No P0 found. There are 11 P1 release blockers, 5 P2 defects/gaps and 1 P3 verification gap. Passing type/build/unit/E2E happy paths do not exercise the failing contracts below. Phases 2, 3 and 5 are marked Completed despite violations of their explicit acceptance criteria; phases 7–10 are not releasable.

## P0 — Critical

None found.

## P1 — Release Blockers

### 1. Stored XSS through practice Markdown image URLs

Evidence: `src/lib/domain/practice/content.ts:12-23` extracts Markdown images before escaping and interpolates the URL directly into an HTML attribute. `src/lib/components/practice/reader/PracticePreview.svelte:91` renders the result with `{@html}`. Server sanitization at `src/lib/server/domain/data-contract.ts:146-149` does not alter Markdown containing no literal tag.

Empirical payload `![x](x" onerror="globalThis.__pwned=1)` renders as `<img src="x" onerror="globalThis.__pwned=1" ...>`. Stored content written by a compromised or malicious editor therefore executes in reader sessions, including privileged same-origin sessions.

Fix: allowlist image URL schemes/hosts, HTML-escape every attribute after parsing, and run the final rendered fragment through a proven sanitizer. Add a regression test using this exact payload and JavaScript/data URLs. This violates `phase-05-reader-comments-and-admin-books.md:93`.

### 2. Multi-device sync still loses unrelated concurrent writes and cannot propagate deletion

Evidence: `src/lib/server/services/sync.ts:38-51` and `:61-70` perform read → in-memory merge → unconditional write. `src/lib/server/repositories/sync-repository.ts:40-52` and `:78-86` replace the full aggregate without version/CAS. Two clients reading version N can add different items; whichever write finishes last drops the other addition. Array merging at `src/lib/server/services/sync.ts:132-145` is union-only, while browser application chooses the longer array at `src/lib/browser/storage-contract.ts:108-126`; deletions are resurrected or never converge.

Fix: add a backward-compatible version and compare-and-retry transaction, or merge per item in D1. Represent deletions with durable tombstones and specify clock-skew semantics. Add interleaved old/new-client and deletion tests. This is explicitly required by `phase-02-server-and-data-port.md:21,48`.

### 3. Shared Admin/CTV login form always fails CSRF validation

Evidence: `src/lib/components/auth/SessionStatus.svelte:44-48` posts `/api/auth/login` without `X-CSRF-Token: login`; `src/lib/server/http/security.ts:57-65` rejects any other value. Legacy UI sends the required header at `src/scripts/main-application.js:1346-1348`. E2E helpers bypass the form and call `fetch` with the correct header (`tests/e2e/reader-admin-books.spec.ts:56-58`, `tests/e2e/drive-admin.spec.ts:23-26`), so green E2E does not prove the UI journey.

Fix: send the login token from the shared form and add an E2E test that fills and submits that form, then asserts the authenticated shell.

### 4. Logged-in users cannot post comments or increment views

Evidence: `src/lib/components/comments/CommentsPanel.svelte:18` and `src/lib/components/library/ReaderBoundary.svelte:30` always send `X-CSRF-Token: public`. `src/lib/server/http/security.ts:47-50` requires the session CSRF token whenever a session cookie exists. Guest calls work; authenticated user/CTV/admin calls return 403.

Fix: obtain `/api/session` and send its token when authenticated, otherwise send `public`. Cover both guest and authenticated requests for comments and view increments.

### 5. Legacy adapter exceptions become 500 instead of their declared 4xx contract

Evidence: SvelteKit routes call legacy comments, Drive scan, data and multipart modules at `src/lib/server/http/api-handler.ts:19-22`. Those modules throw `HttpInputError` from `src/worker/http/request.js:25-32` (for example invalid scan at `src/worker/api/google-drive-talk-scan.js:11`, unsafe mutation at `src/worker/api/data.js:58`, article not found at `src/worker/api/views-and-comments.js:32`). The outer boundary catches only `ServerInputError` and `OAuthError` at `src/lib/server/http/api-handler.ts:40-48`, so declared 400/401/403/404/409/413/415 failures fall through to generic 500.

Fix: use one shared domain error type across both runtimes, or convert legacy errors at each adapter boundary using a strict status/code allowlist. Add negative contract tests for each retained adapter.

### 6. Deleting a book leaves its cover/PDF active in R2 indefinitely

Evidence: article deletion only calls D1 repository delete at `src/lib/server/services/articles.ts:48-52`; the UI calls only that endpoint at `src/lib/components/admin/books/BookManager.svelte:14`. Legacy behavior persists the D1 delete and then tombstones both media references (`src/scripts/main-application.js:1294-1303`). The rewrite neither tombstones `anh_url`/`pdf_url` nor creates a durable cleanup record, leaving orphaned public objects and active media manifests.

Fix: make deletion a server-owned saga: capture persisted references, delete D1 first, then create idempotent media tombstones with a durable retry ledger. Test partial failure and retry; do not depend on optimistic client cleanup.

### 7. Multipart upload buffers an untrusted body before a reliable hard limit

Evidence: `src/lib/server/http/api-handler.ts:219-222` retains the legacy multipart fallback. It checks only declared `Content-Length` and then calls `request.formData()` at `src/worker/api/media.js:123-130`. Missing, zero or spoofed length passes; the Worker buffers the complete multipart body before checking `file.size`.

Fix: remove multipart and retain bounded raw streaming upload, or use a streaming multipart parser that counts actual bytes and bounds non-file fields. Reject missing/untrusted length before buffering. This directly violates `phase-03-auth-security-and-api-contracts.md:23,50`.

### 8. Album ZIP download has unbounded, multiply-copied browser memory

Evidence: `src/lib/browser/audio-downloads.ts:158-185` fetches every track into retained `Uint8Array`s before building the ZIP. `src/lib/browser/audio-zip.ts:50-117` then constructs another set of owned byte copies. A valid large album can consume more than twice its total audio size and crash a mobile tab; there is no track-count or total-byte guard.

Fix: stream ZIP output to a writable target, or enforce a conservative cumulative-byte limit based on verified response sizes and abort/cleanup on breach. Add a large-album memory-bound test. This violates `phase-07-phap-thoai-drive-and-offline-audio.md:89`.

### 9. Secret/session continuity gate can silently skip its critical assertion and targets the wrong data boundary

Evidence: missing `SESSION_CONTINUITY_COOKIE` returns success at `scripts/deploy/verify-secret-continuity.js:52-54`; the workflow passes an optional secret at `.github/workflows/deploy-sveltekit-staging.yml:123-127`. When present, it compares production legacy session output with staging rewrite output (`verify-secret-continuity.js:56-63`), while staging binds `quangtu-db-staging` (`wrangler.sveltekit.jsonc:63-71`), not the production session row. Therefore the gate either does not test continuity or is expected to fail unless live session data is copied to staging.

Fix: make the continuity credential mandatory for promotion and test a route-free candidate bound to production D1/secrets, before traffic switch. Compare stable identity/capability fields, not volatile response fields. Never copy production session secrets into staging.

### 10. Stale-upload cleanup races upload completion into an active D1 manifest with a missing R2 object

Evidence: cleanup deletes the object then conditionally marks a stale pending operation purged at `src/lib/server/services/media.ts:202-218`. Upload completion batches a `media_objects` insert with `UPDATE ... WHERE status='pending'` at `src/lib/server/repositories/media-repository.ts:45-57`, but never verifies that the conditional update changed a row. An upload crossing the 15-minute cutoff can be deleted/marked purged while completion inserts an active manifest and reports success (`src/lib/server/services/media.ts:90-105`).

Fix: use an atomic leased state transition and require affected-row confirmation before exposing the manifest. Cleanup must claim an operation before deleting R2. Add deterministic race tests for cleanup-before/after upload completion.

### 11. Required rollback-compatible legacy service worker is only a test fixture

Evidence: phase 8 requires a deployable rollback artifact (`phase-08-pwa-storage-migration-and-browser-compatibility.md:22,61`). The only implementation is `tests/pwa/fixtures/rollback-compatible-legacy-service-worker.js`, loaded solely by `tests/pwa/rollback-compatible-legacy-artifact.test.ts:5-32`; no static/deployment artifact or promotion manifest includes it.

Fix: produce and retain an immutable, deployable rollback Worker/SW artifact, include its digest in promotion evidence, and rehearse new → rollback against the actual artifact before Phase 10.

## P2 — High Priority

### 12. Server still accepts new Archive.org-backed albums

Evidence: `src/lib/server/domain/data-contract.ts:196-212` allowlists `archive.org` for every normalized incoming track. CTV/admin writes pass through `src/lib/server/services/talks.ts:20-29`. Removing the UI does not remove the trust-boundary write path, contrary to the accepted decision in `plan.md:53` and `phase-07-phap-thoai-drive-and-offline-audio.md:20,47`.

Fix: reject Archive URLs on create and reject changes that introduce them on patch, while allowing unchanged legacy rows to remain readable/playable.

### 13. Homepage exposes admin-only categories to CTV

Evidence: `src/routes/+page.server.ts:30-42` treats both CTV and admin as privileged for `KINH PHẬT`/`CÁC NGHI THỨC`. Baseline behavior hides them unless `isAdmin()` (`src/scripts/main-application.js:192-198`). The plan explicitly freezes current homepage visibility (`plan.md:52,126`).

Fix: use admin-only visibility for these categories and add role-matrix parity tests for guest, user, CTV and admin.

### 14. Jobs fail open and make cron handoff unsafe

Evidence: absent `JOBS_ENABLED` defaults to enabled at `src/jobs/cleanup-runner.ts:71-72`; production/staging configs set it true in `wrangler.jobs.jsonc:26,51,76`. A newly deployed jobs Worker can overlap the legacy cron during handoff, causing duplicate cleanup. Phase 9/10 require an independently reversible cron transition.

Fix: default disabled, enable explicitly only after route/cron ownership is recorded, and add an operational gate proving the legacy scheduler is disabled before the new one becomes active.

### 15. OAuth callback consumes state before proving browser binding

Evidence: `src/lib/server/auth/google-oauth.ts:41-47` consumes the one-time state before verifying the transaction cookie. Anyone obtaining a callback state but lacking the initiating-browser cookie can burn it and deny the legitimate callback.

Fix: verify the signed state/nonce transaction binding first, then atomically consume the state; alternatively include the binding digest in the conditional consume operation. Test a wrong-cookie callback followed by the legitimate callback.

### 16. Scheduled cleanup has no per-domain error boundary

Evidence: `src/jobs/cleanup-runner.ts:62-68` awaits media cleanup before presence cleanup. If media cleanup throws, presence cleanup never runs and no complete summary is returned/logged.

Fix: run independent cleanup domains with `Promise.allSettled`, record bounded structured failures, and make the overall status fail without starving unrelated cleanup.

## P3 — Verification Gap

### 17. Green tests bypass or omit the production paths that failed review

The complete rewrite command exists (`package.json:27`) and CI invokes it (`.github/workflows/deploy-sveltekit-staging.yml:45-46`), but current tests do not submit the shared login form, exercise authenticated comment/view CSRF, assert legacy `HttpInputError` translation, interleave sync writes, race cleanup against upload completion, or execute the deployable rollback artifact. These are behavioral gaps, not coverage-percentage concerns.

Fix: add targeted negative/race tests for each P1 before accepting green CI as a release signal.

## Edge Cases Found by Scout

- Two devices read the same sync snapshot, then write distinct items in opposite completion order.
- A deletion competes with an older device carrying a longer array.
- Authenticated and guest browsers call the same nominally public mutation with different CSRF requirements.
- Multipart request omits/spoofs `Content-Length` and uses oversized non-file fields.
- Upload remains pending across stale-cleanup cutoff while R2/D1 completion proceeds.
- A CTV stores Markdown whose image URL breaks out of the `src` attribute.
- Large legal albums exceed mobile memory while ZIP construction duplicates bytes.
- OAuth callback is replayed from a browser without the transaction cookie before the legitimate browser returns.
- Jobs Worker deploys while the legacy cron still owns the schedule.
- New PWA deploy rolls back to an artifact that exists only under `tests/fixtures`.

## Positive Observations

- Final `npm run check:sveltekit`: 0 errors, 0 warnings; `git diff --check`: clean.
- Fresh build and Wrangler staging dry-runs passed for web and jobs. Focused auth/server/parity/PWA/unit/jobs tests and legacy build/worker tests passed during review.
- PWA policy correctly keeps API/auth/OAuth network-only and avoids indiscriminate cache deletion; redirect and Cloudflare build inspection found no additional blocker. These positives do not mitigate the blockers above.

## Plan Follow-ups

- Reopen Phase 2: sync CAS/deletion semantics and stale-media race are not complete.
- Reopen Phase 3: login/public-write CSRF, cross-runtime errors and multipart bounds are not complete.
- Reopen Phase 5: stored XSS and book-media lifecycle are not complete.
- Keep Phase 7 in progress: Archive write path and bounded ZIP remain open.
- Keep Phase 8 in progress: no deployable rollback-compatible legacy artifact.
- Keep Phase 9 pending: continuity and reversible jobs handoff are not valid yet.
- Phase 10 remains blocked until every P1 is fixed and rollback/live-session evidence is produced.

## Recommended Actions

1. Stop promotion/cutover. Fix stored XSS, login/public-write CSRF and cross-runtime error translation first.
2. Replace snapshot sync with CAS/tombstones and add deterministic concurrency tests.
3. Repair media lifecycle: server-owned article tombstones, streaming-only bounded upload, and cleanup/upload state claims.
4. Bound or stream ZIP creation; reject all new Archive writes at the server boundary.
5. Build the real rollback artifact, make session continuity non-optional on production bindings, and implement a disabled-by-default cron handoff.
6. Add regression tests for every P1, rerun the complete rewrite suite, Wrangler dry-runs and a real staging/rollback drill.

## Metrics

- Type coverage: not instrumented; `svelte-check` reports 0 errors/0 warnings.
- Test coverage: not instrumented; no trustworthy percentage available.
- Linting issues: no lint script configured. `git diff --check` reports 0 whitespace errors.
- Build: SvelteKit build passed.
- Findings: P0 0; P1 11; P2 5; P3 1.

## Unresolved Questions

1. Which route-free production candidate mechanism will share the real production D1/session secrets for continuity proof without exposing it to traffic?
2. What is the explicit deletion/tombstone schema for bookmarks, practice logs and listening history across legacy and rewrite clients?
3. Which immutable legacy Worker/SW artifact and exact inverse route command are approved for rollback rehearsal?

