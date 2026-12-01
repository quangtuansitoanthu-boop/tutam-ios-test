# Pre-landing release review — approved frozen candidate

Status: **DONE — APPROVE the reviewed frozen candidate for the controlled ship
workflow. Score: 9.6/10.** The two-pass whole-release review has **zero unresolved
critical or informational findings**. All five critical groups C1–C5 and both
informational findings I1/I2 are resolved. Fresh `npm run test:release` exited
**0**: **979 core tests in 127 files**, check **0 errors / 26 existing warnings**,
successful production build, and **239 browser passes / 11 intentional matrix
skips from 250 selected**, in 8.9 minutes with zero retries. The reviewer consumed
the actual raw EOF and rechecked the unchanged source fingerprint; command exit
and clean teardown are attributed to the tester/controller. This approval is
not a claim of deployment, live Meta readiness, or completion of all original
72 plan criteria. The explicit limits and immutable-PR follow-up are below.
The approved subsequent publication-only whitespace delta is recorded in the
final addendum; its refreshed fingerprint is the current candidate identity.

The user approved the disabled-Facebook deployment correction and verified D1
backup/preflight with “ok”; approval is **received**, not pending. See the
[current execution record](./ship-260905-25-execution.md) for subsequent per-finding
decisions and implementation owners. The reviewer changes only this report.

## Scope and evidence boundary

- Snapshot checked: **2026-09-05 11:39:23 +07**. Both `HEAD` and the locally
  available `origin/main` resolve to `8f2eed51c901216a8de1c24dd8700dfd8eb6778e`.
  This reviewer did not fetch, merge, stage, commit, run builds/tests, or modify
  production. Source changes remain uncommitted; 132 tracked changed paths plus
  untracked release source/tests/migrations were inventoried.
- Checkpoint refreshed **2026-09-05 12:07:46 +07**: both refs still resolve to
  that same commit. The release-safety owner reports its source/tests frozen;
  this is not a final freeze of the whole uncommitted release.
- Final source checkpoint **2026-09-05 13:28 +07**: both refs still resolve to
  the same commit. The controller froze all feature and repair source before
  fresh `test:release`. The [publication inventory](./code-review-260905-ship-inventory.md)
  records 247 code/config/test paths, including every untracked source/test and
  five new migrations. Its exact-byte fingerprint excludes changing reports,
  docs-only corrections, screenshots and private backups. The prior 132-path
  count was historical; the current overall tracked delta is 136 paths.
- Intended review scope is the full DOCX release, including all five new
  migrations, not merely the accepted phase-12 remediation. The initial pause
  at the deployment blocker ended; full review resumed under the approved
  execution contract. The 12:46 approval resumed the remaining repair work;
  the completed whole-release review inventory is recorded below.
- Used `ak-code-review` with its pre-landing, tracked-review, input-resolution and
  base/web/API checklists. The relevant deployment/configuration diff and complete
  workflow were read before this finding. Initial source inspection also covered
  the accepted plan, migrations 0017–0021, and changed OAuth/session/runtime
  boundaries. That initial inspection was not the full pass; the final full
  security/persisted-behavior pass is documented in the appended checkpoint.
- Production secret-name inventory, pending-migration inventory and GitHub
  production-environment metadata were checked read-only by the controller with
  the explicit Cloudflare account selected. These are attributed controller
  evidence, not production commands executed by this reviewer. No secret values
  are included. The [ship preflight](./git-manager-260905-ship-preflight.md)
  also records the operational checkpoint.

## C1 — Required Facebook secrets block the disabled-feature deployment

**Current state: bounded resolved.** The final safety correction and its added
regressions were reviewed; the reviewer independently read the completed
[63/63 deployment-test log](./release-safety-deployment-final-260905.log).
The controller verified live readiness of both workers and a real private full
production export's local recovery checks. No actionable defect remains in this
slice. CI archival, migration and deployment have **not** occurred. The following
cause and line references describe the preserved initial snapshot, not current
manifest/workflow behavior.

**Locations:** [web production manifest](../../wrangler.sveltekit.jsonc#L172),
[jobs production manifest](../../wrangler.jobs.jsonc#L60), and
[production workflow](../../.github/workflows/deploy-cloudflare-worker.yml#L76).

Both production manifests unconditionally add `FACEBOOK_APP_ID`,
`FACEBOOK_APP_SECRET` and `FACEBOOK_TOKEN_ENCRYPTION_KEY` to `secrets.required`.
The controller's live inventory finds all three absent on both workers (the jobs
secret-name list is empty). Importing remains disabled in the
[web manifest](../../wrangler.sveltekit.jsonc#L214) and
[jobs manifest](../../wrangler.jobs.jsonc#L70), but an application feature flag
does not override Wrangler's configuration validation. Cloudflare explicitly
documents that deploy/version-upload fails when a declared required secret is
missing; this reviewer independently checked the
[official validation documentation](https://developers.cloudflare.com/workers/configuration/secrets/#validate-secrets-before-deploy).

**Release consequence:** a merge to `main` starts the existing push-triggered
workflow. After tests and ownership verification, it applies production D1
migrations at lines 76–80 **before** the web/jobs deployments at lines 82–96.
The controller confirmed migrations 0017–0021 remain pending. If those preceding
steps succeed, the workflow can change the production schema and then fail the
web deployment for missing required secrets, leaving the older running workers
against the newer schema. This is a verified deploy-readiness failure and a
partial-rollout hazard, **not a claim that data loss has already occurred**.
The controller also observed `protection_rules: []` for the production GitHub
environment, so that environment supplies no approval pause before migration.

**Required fix (approved):** pause merge/deployment. Align the
disabled Facebook deployment's required-secret contract with its actual runtime
requirements, retaining fail-closed Facebook behavior and a verified readiness
gate before future activation. Alternatively, provision genuine approved
credentials under explicit authority; never use dummy values to satisfy deploy
validation. In either approach, validate readiness of **both** workers before
the first production migration, then re-review the exact change and run fresh
release gates. No fix or waiver was applied by this reviewer.

### Approved safety correction and remaining operational gate

The new [preflight](../../scripts/deploy/release-preflight.js),
[backup verifier](../../scripts/deploy/backup-production-d1.js) and
[guarded migration entry point](../../scripts/deploy/migrate-production.js) were
read completely with the workflow/manifests/package delta and test source,
including the final 38-case safety suite additions. They preserve six core web secret requirements,
require the three Facebook names per enabled worker, reject account/DB target
mismatches, export the full exact D1 database, execute the export in SQLite and
check integrity/FKs/core schema/migration history, and keep local backup files
private. CI requires a private repository and successful private artifact
archival before guarded migration; normal local migration creates a new verified
backup rather than accepting an arbitrary old backup path. The final CLI fixes
select workers with validated config/environment only and use the matching D1
database name for export/apply. Quote/comment-aware view ordering is applied only
to a restore working string, preserving raw backup bytes and hash. Added real
SQLite tests exercise the view trigger and quoted article content; CI tests
reject missing archival evidence and post-export hash tampering. No remote write
was performed by this reviewer.

The controller's corrected live preflight passed: six required core web names,
zero required jobs names, Facebook disabled in both workers. Its full export is
**9,880,753 bytes**, SHA-256
`0f80467a283aa35dab6684cadefd8477cd86e57a7bc54a6ef136ebe14e2a53fb`.
Both the safety owner and controller verified local SQLite replay, integrity,
foreign keys, core schema and migration history without changing the original
SQL. The controller records mode 0600/0700, ignored storage and the exact private
recovery location in the [execution record](./ship-260905-25-execution.md).
This reviewer consumed the [safety report](./release-safety-260905.md), final
source/tests and raw test completion; live actions are attributed to their
owners, not represented as reviewer-executed commands.

The accepted [migration safety contract](../260904-1259-web-feature-upgrade-facebook-import/plan.md#L134)
requires the exact target, a timestamped backup/export, and a captured backup
path before production migration. The original workflow had no explicit backup
or backup-evidence gate; the approved source correction now adds one. The actual
private backup has passed the bounded recovery check. The future CI run must
still execute its fresh readiness/export/private-archive gate before applying
migrations; local verification is not an actual restore or artifact-upload
result. Do not infer that resolving C1 authorizes migration while C3–C5 remain
open. No branch-protection conclusion is drawn from an API 404.

## C2 — High: item retry bypassed the Facebook import kill switch

The original `manageImport('retry')` branch in
[facebook-integration.ts](../../src/lib/server/services/facebook-integration.ts#L200)
called `retryImport` without the `assertImportAvailable` guard used by manual
sync. With a retained active connector after import was disabled, the retry
path still fetched Graph and could restore an article through
`upsertPost(..., allowArticleRestore=true)`. Admin/CSRF checks do not implement
the operator kill switch. Phase 9 requires the switch to stop new imports while
leaving deletion/disconnect available. This is a rollback/future-activation bug,
not evidence that the currently unconfigured production importer ran.

**Current state: bounded resolved.** The user approved correction. Source now
guards retry before connector/token/lease work. Reviewed negative cases retain a
real connection and deleted import, assert 503 with no Graph/lease/restore or
ledger/article mutation when disabled or unconfigured, and retain real
removal/disconnect behavior with missing Facebook credentials. Enabled retry
remains covered. The reviewer independently consumed the completed raw logs:

- [Causal red](./facebook-retry-red-260905.log): 2 failed, 2 passed (26 unselected).
- [Same targeted green](./facebook-retry-green-260905.log): 4 passed (26 unselected).
- [Server neighbors](./facebook-retry-server-neighbors-260905.log): 94 passed.
- [Auth/jobs neighbors](./facebook-retry-auth-jobs-neighbors-260905.log): 80 auth
  and 14 jobs tests passed.

The [tester record](./tester-260905-ship.md) records exited commands and ownership.
These narrow gates resolve C2; they do not substitute for fresh `test:release`.

## C3 — High: presence opt-out leaves an existing public projection visible

**Current state: bounded resolved at 13:00 +07.** The appended C3 re-review
checkpoint below supersedes the following preserved causal finding.

[Profile update](../../src/lib/server/repositories/practice-community-repository.ts#L52)
only changes `practice_profiles.presence_opt_in`;
[public presence projection](../../src/lib/server/repositories/presence-repository.ts#L194)
selects a prior `active_visitors.practice_visible=1` row without rechecking the
current profile or current account. After an opted-in heartbeat, a successful
profile opt-out therefore leaves display name, activity and start time visible
to a guest presence request until a later heartbeat or the 120-second TTL.
The 45-second write throttle can also ignore an immediate opt-out heartbeat.
TTL for stale activity is not withdrawn publication consent.

Required: enforce current owner/opt-in at public projection and/or atomically
clear that projection on withdrawal; prove a guest response immediately after
opt-out (inside the heartbeat throttle window) contains no identity/activity.
Use realistic principals: live app sessions use the app-user ID as `userId`,
not the mismatched synthetic IDs in the old presence fixture. The controller's
approved correction and executed evidence are reviewed below.

## C4 — High: aggregate owner fencing and automatic-practice cutover disagree

**Current state: resolved.** The final C4 checkpoint below supersedes the
following preserved causal findings. Fresh core and the actual independent-
context practice chapter/scroll browser roundtrip passed in the final aggregate.

[Coordinator pull](../../src/lib/browser/cloud-sync-coordinator.ts#L111)
captures owner A's local state, awaits the GET, then can automatically push a
merged payload. `cancelPending` cancels queued explicit pushes, not this
follow-up. The [practice transport](../../src/lib/browser/practice-storage.ts#L143)
ignores the supplied owner and reads mutable `currentCsrfToken`. A delayed A
pull released after A→guest→B can thus issue A's payload using B's cookie/CSRF.
The route's post-pull generation check occurs after that transport side effect.

**Important production qualification:** with the current production
`AUTOMATIC_PRACTICE_ENABLED=true`,
[sync.ts](../../src/lib/server/services/sync.ts#L70) rejects any body containing
`practice_logs`; this client always includes it. The stale request is therefore
attempted under the wrong owner but rejected with 409 in that configuration.
Accepted cross-account persistence is reachable when automatic practice is
disabled/missing; no current-production persisted leak is claimed.

The same mismatch breaks the ordinary automatic=true compatibility merge when
local data differs. The accepted contract intentionally retires manual logs
(Phase 6) and parallel aggregate bookmark writes (Phase 4), and requires new
practice chapter/scroll persistence through typed reading progress (Phase 7).
Yet [practice-reader-progress.ts](../../src/lib/browser/practice-reader-progress.ts#L17)
only writes the legacy bookmark envelope, and the route reads that envelope
and invokes this aggregate pull; it has no typed practice progress writer.
New practice positions therefore do not get the intended typed cloud path.
Legacy listened-history metadata is still preserved; audio playback/library
has its separate dedicated owner and must not be moved back into this client.

Required: fence owner/generation across transport, delayed pulls and follow-up
writes; keep historical manual logs read-only; route newly saved practice
positions through the accepted typed owner with bounded compatibility reads.
Do **not** loosen the server manual-log rejection as a workaround. Verify
delayed A→B transport, unchanged-owner functionality under automatic=true,
legacy history preservation and practice cross-context resume. Correction and
fresh independent re-review were required; their final state is recorded below.

**Additional same-contract ingress found during full-release review:** the
active `/api/data/user_sync_data` POST/PATCH path applies only auth/CSRF in
`guardDataMutation`, then calls `legacyHandleData` directly. That legacy owner
normalizes the current account ID and writes `practice_logs` without the
automatic-practice rejection enforced at `/api/sync`. An authenticated owner can
therefore bypass the accepted manual-write retirement through this documented
compatibility route. This is an owned-data contract bypass, not a cross-account
leak. Reported to the controller for an active API regression and scope-aligned
guard while preserving GET/history and unrelated compatibility fields; no code
was changed by the reviewer.

## C5 — High: deleting a dispatched create can leave it stored remotely

**Current state: bounded resolved at 13:18 +07.** The final C5 checkpoint below
supersedes the preserved original cause and intermediate follow-up findings.

[Annotation deletion](../../src/lib/browser/reading-activity-client.ts#L553)
and [first progress deletion](../../src/lib/browser/reading-activity-client.ts#L482)
discard a queued create as if it were necessarily unsent. But `flush` already
copies operations before awaiting fetch. Deleting while that POST/PUT is in
flight removes the only queued intent; the eventual successful create has no
successor DELETE. The empty queue also makes `superseded` false at
[response application](../../src/lib/browser/reading-activity-client.ts#L780),
so the late response can restore the local record as well. Current tests prove
only the genuinely unsent create/delete shortcut, not this interleaving.

Required: distinguish never-dispatched operations from sent/uncertain writes
and preserve an ordered delete/reconciliation intent after a dispatched
create. Cover annotation and progress, retained offline intent after uncertain
responses, and the still-valid no-network shortcut for genuinely unsent data.
Clients share durable storage, so proof must not rely solely on one component's
Save button being disabled. The controller owns the approved correction and
fresh regression execution; the completed bounded verification is recorded below.

## I1 — Informational: malformed guide fragments throw during mount

**Current state: resolved, including the final browser regression.** `openHash` now
catches malformed decoding before target lookup but still registers the hash
listener. The added guide browser case opens `#%`, checks no page errors, then
opens a valid FAQ hash and checks its focus. The following is the original cause.

[Guide hash handling](../../src/routes/huong-dan/+page.svelte#L61) calls
`decodeURIComponent` on an untrusted fragment without a guard. Opening
`/huong-dan#%` or an invalid UTF-8 escape throws `URIError` before the hash-change
listener is registered; later valid hash navigation is no longer handled by
that mount. This is newly introduced by the native guide rewrite. Treat an
invalid fragment like an unknown target and add a malformed-fragment case; no
claim of a security exploit or production outage is made. Not runtime-tested
by this read-only reviewer.

## Next operational boundaries

1. The local release gate is complete. Review the eventual immutable PR diff,
   body and issue context against this inventory; do not substitute a moving
   working tree for the published candidate.
2. C1's target/readiness/private recovery checkpoint passed; retain the actual
   workflow's fresh private-archive gate before any
   migration. No migration or deployment has occurred.
3. Refresh the source review/fingerprint after any main integration or executable release edit; report-only and
   documentation label corrections do not invalidate the running source tests.
4. Preserve the distinction from earlier
   phase-12 evidence (886 core tests; 237 E2E passes and 11 intentional skips;
   bounded score 9.6/10) remains historical local evidence, not this release's
   completed review or production-readiness proof.

The original 50–80 MB PDF measurement remains an unperformed local/manual
criterion. Meta approval/live Graph validation, editorial approval and untested
physical-device/browser combinations are not certified by this checkpoint.

## Review pipeline

| Step | Current state |
|---|---|
| Scope inventory and operational scout | Complete; frozen inventory linked above |
| Full spec/security/persistence review | Complete for the inventoried publication source; no unresolved critical finding |
| Informational review | Complete; I1 browser regression passed, I2 documentation correction verified |
| Critical fixes | C1–C5 resolved, including C4 browser integration proof |
| Fresh release verification and final review | Complete: core 979/127; browser 239 passed / 11 skipped; exact command exit 0 |

Coverage to date includes all five new migrations; OAuth/session/provider
boundaries; Facebook auth/crypto/Graph/import/repository/jobs flows; typed reading,
practice-session and community service/repository contracts; aggregate sync and
browser principal/outbox/offline boundaries; new practice/reader/audio integration;
native guide behavior; and the deployment delta. Prior phase-12 UI review was
retained only where source is unchanged, and the final release delta was reviewed
separately. Relevant regression sources, changed browser oracles and the complete
publication inventory were reconciled. This is a risk-based two-pass source review,
not exhaustive execution of every possible behavior or a line-coverage claim.

## C3 re-review checkpoint — 2026-09-05 13:00 +07

**Bounded verdict: no actionable finding; C3 resolved.** Reviewed the complete
presence-repository delta, service projection, real session identity mapping,
profile foreign-key contract, the new runtime regression source and all three
completed logs. The approved requirement is immediate withdrawal of public
presence without changing API/schema, anonymous counters or normal throttling.

- [Current-consent projection](../../src/lib/server/repositories/presence-repository.ts#L202)
  joins the stored principal to its current `practice_profiles` owner and requires
  current `presence_opt_in=1`. A guest query after a successful opt-out excludes
  the prior row without requiring another owner heartbeat. The existing profile
  owner foreign key cascades on app-user deletion; no orphan profile supplies
  consent after deletion.
- [Heartbeat update](../../src/lib/server/repositories/presence-repository.ts#L61)
  keeps the normal write cutoff but bypasses it for changed principal or visible
  → hidden transitions. The outer timestamp condition prevents an older queued
  heartbeat from overwriting a newer transition. Null-safe `IS NOT` handles
  logout; hidden records clear activity/start data through the existing service.
  Rate limiting, caps and anonymous activity counting remain unchanged.
- [Session mapping](../../src/lib/server/auth/sessions.ts#L28) sets `userId` and
  `appUserId` from the same real app-user row. The regression fixtures now match
  that contract rather than inventing a provider-ID/app-ID mismatch. The new
  second account is an actual `app_users` row.
- [Regression source](../../tests/server/runtime-services.test.js#L570) exercises
  profile opt-out → unrelated guest read at +1 second with no new owner heartbeat,
  and hide/logout/account switch at +1 second within the 45-second write throttle.
  It checks empty public identity/activity results and cleared persisted fields,
  not only response status. Existing opted-in/disabled-feature coverage remains.

Executed by the controller and independently read by this reviewer:
[red](./presence-260905-1246-red.log) **4 failed / 1 passed** →
[same focused green](./presence-260905-1246-green.log) **5 passed**, with 40 tests
unselected in each narrow run;
[neighbors](./presence-260905-1246-neighbors.log) **98 server + 59 API passed**.
The original four failures show the prior public identity/activity remaining
visible; the passing counterparts therefore prove the reported cause. The
reviewer ran no tests, servers or production commands and changes only this
report. C4/C5 are explicitly **not** resolved by this checkpoint; final whole
release review waits for their source freeze and fresh aggregate evidence.

## C5 initial correction review — 2026-09-05 13:12 +07

Historical checkpoint; both interleavings below and the subsequent 404 branch
gap are resolved by the final checkpoint that follows.

Reviewed the complete [client](../../src/lib/browser/reading-activity-client.ts),
[real-D1 convergence tests](../../tests/server/reading-outbox-convergence.test.js),
reading-client unit tests and existing server revision/idempotency constraints.
The durable dispatched marker and exact predecessor fix the original unsent-vs-
sent distinction. Response acknowledgment checks shared current intent; fresh
drains re-read each queued entity before sending, and owner/generation checks
surround asynchronous writes. Genuinely unsent create/delete still folds to no
network operation. These are source observations, not a final passing verdict.

Two remaining C5 interleavings were communicated with exact reproduction steps:

1. **A completed delete is vulnerable to an older read acknowledgment.** Begin
   a detail/list request while the row exists; enqueue and fully flush its
   deletion; then release the earlier live-row response. The queue is now empty,
   so the pending-delete masks in `getProgress`, `getAnnotation`, `listProgress`
   and `listAnnotations` admit and cache that old row. The progress tombstone map
   is not consulted by those live-response branches, and no equivalent retained
   annotation delete marker protects them. Server deletion stays intact, but
   local cache/UI can resurrect the row until another refresh. Required proof:
   both domains, detail/list, shared storage, with deletion acknowledged before
   the held read returns; preserve a later intentional progress reopen.
2. **A never-committed predecessor can be stranded behind the device high-water
   sequence.** Dispatch progress A at sequence 1 and fail transport before D1
   commits; enqueue unrelated B at sequence 2, then delete A at sequence 3.
   Coalescing moves A's delete to the tail. B commits first and advances the
   real per-device high-water mark to 2. Replaying A's sequence-1 predecessor
   returns 409 with no current row/tombstone; the current progress conflict
   branch neither rebases nor acknowledges that missing-row state, so later
   drains retain the same dependency indefinitely. Required proof: real D1,
   two content IDs and one shared device, eventually empty queue with A absent
   and B intact. Do not weaken server monotonic-sequence enforcement.

The initial eight D1 cases cover delayed response, delayed commit, committed
lost response and remotely deleted rows in both domains, but do not cover the
second sequence above. The original delayed-detail unit case left deletion
pending, not completed. The controller is adding the targeted proofs; no extra
critical group is counted because both belong to the accepted C5 invariant.
Source remains actively edited, and no C5 raw-log completion has been certified
by this read-only reviewer at this checkpoint. No tests or runtime were started.

## C5 final bounded checkpoint — 2026-09-05 13:18 +07

**Verdict: no remaining actionable C5 finding.** Reviewed the frozen correction
and added tests, then independently read the final raw completion. A durable,
principal-scoped mutation UUID changes on every outbox write, including dispatch,
coalescing and acknowledgment; read requests compare it and session generation
before applying state. Both detail 404 branches now check it before removing
cache, as well as after JSON parsing on successful responses. Detail/list reads
predating an acknowledged delete cannot restore it; an older missing response
cannot erase a newly acknowledged create. The token is not copied during
anonymous adoption, and existing intentional progress reopen remains tested.

Explicit `current:null` plus `tombstone:null` on a progress 409 now acknowledges
only the obsolete predecessor/absent deletion case. The real D1 per-device
high-water guard prevents that old rejected write from later committing; a
direct ordinary pending progress write is not silently discarded. Existing
annotation idempotency and revision checks are unchanged. Lost-update responses,
duplicate delayed requests, remote deletion and fresh shared-storage clients
converge without stale write acknowledgment repopulating cache.

Reviewer-consumed controller evidence:

- [Original causal red](./reading-outbox-260905-1246-red.log): 6 failed.
- [Pending detail red](./reading-outbox-260905-1246-detail-red.log): 2 failed.
- [Acknowledged detail/list red](./reading-outbox-260905-1246-acknowledged-read-red.log): 4 failed.
- [Cross-record device-sequence red](./reading-outbox-260905-1246-sequence-red.log): 1 failed.
- [Older missing-detail red](./reading-outbox-260905-1246-missing-detail-red.log): 2 failed.
- [Final executed log](./reading-outbox-260905-1246-final.log), started 13:15:26:
  **11 real-D1 tests + 67 reading unit tests passed; check 0 errors / 26 existing
  CKEditor CSS warnings**. This supersedes the earlier 65-unit checkpoint.

The [repair record](./reading-outbox-260905-1246-repair.md) owns implementation
detail. No source/test/runtime/production action was performed by this reviewer.
C4 and the whole-release review were still open at this historical checkpoint;
their later state is recorded below.

Only this report and its scoped inventory were created by this reviewer. No source, tests, configuration,
runtime processes, git state or remote resources were changed.

## C4 final source checkpoint — 2026-09-05 13:28 +07

**No remaining actionable source finding.** The complete changed coordinator,
practice transport, new typed adapter, route integration and final compatibility
guard were read alongside their new unit/parity/API/browser regressions.

- [Coordinator generations](../../src/lib/browser/cloud-sync-coordinator.ts#L62)
  are distinct state instances. Retiring one invalidates delayed aggregate GET,
  player fallback, explicit PUT and follow-up PUT continuations, including an
  A→guest→A return. Stale continuations cannot apply cache or advance a newer
  baseline. Pending calls are rejected rather than silently resolved as success.
- [Transport](../../src/lib/browser/practice-storage.ts#L119) verifies the
  requested owner before dispatch, captures its generation, carries an abort
  signal and checks again after response/body parsing. Its remaining PUT contains
  listened history/tombstones only: no new manual practice logs, aggregate reading
  bookmarks or player-owned state. Historical GET/merge compatibility remains.
- [Typed adapter](../../src/lib/browser/practice-reader-progress.ts) encodes the
  existing zero-based chapter index and scroll in `contentKind=practice`, using
  the reading outbox's revisions and epochs. Drains are serialized; scheduled
  writes are cancelled on owner transitions. Legacy fallback is current-owner
  only, follows explicit anonymous adoption and is suppressed by a typed
  tombstone. A successful local typed enqueue consumes only its matching legacy
  bookmark, not unknown/unrelated entries.
- [Route integration](../../src/routes/tu-tap/+page.svelte#L668) saves typed
  scroll/chapter state on appropriate reader transitions and restores only after
  layout under generation/article guards. Account settlement saves locally before
  replacing the client session and does not initiate an old-owner upload. Delayed
  catalog/chapter/position loads cannot reopen retired content.
- [Additional ingress guard](../../src/worker/api/data.js#L68) rejects own
  `practice_logs` fields on the already validated POST/PATCH payload whenever
  automatic practice is enabled, including mixed POST arrays and empty logs.
  It runs before normalization/batch/write, but after existing auth/CSRF and JSON
  validation. False/missing flags retain prior behavior; compatible fields and
  history reads remain available. No API-handler duplicate parsing, schema
  change, authorization relaxation or change to the canonical guard was added.

The [repair record](./practice-sync-260905-1246-repair.md) attributes the worker's
causal red→green and focused runs. Its active API tests assert exact stored-row
preservation, owner derivation, historical GET, nonmanual writes, false/missing
flags and auth/CSRF precedence. The reviewer independently consumed the fresh
[whole-release raw core](./ship-release-full-260905.log): **17 parity, 551
unit/component, 67 API and 109 server tests passed**, within the 979-test core.
This includes the final compatibility guard and C5 corrections. The new browser
roundtrip creates its own real article/chapters, wheels to an accepted typed
position, opens a second same-account context with empty local storage and
checks both restored chapter and DOM scroll, then cleans its exact fixtures.
At 13:28 its execution was pending; the final aggregate below supplies the
passing execution evidence rather than relying on test source.

## Whole-release two-pass coverage and checkpoint

The [frozen inventory](./code-review-260905-ship-inventory.md) accounts for **143
changed/new `src/` paths**, **89 changed/new `tests/` paths**, five migrations and
the build/deploy delta. It includes untracked modules, fixtures and deleted
surfaces. The base is the same local `origin/main` commit, not an assumed future
remote tip. Main integration or executable changes require a new delta review.

| Area | Critical/informational review and supporting evidence |
|---|---|
| Auth and API | OAuth purpose/state/redirect binding, explicit identity linking rather than email auto-link, current app-user/role ownership, admin/CTV capabilities, CSRF and legacy ingress; provider-neutral metadata is the accepted contract change. Auth/API tests and runtime paths reviewed. |
| Facebook and jobs | Official Graph allowlist/pagination, encrypted token boundary, connector lifecycle, leases/checkpoints, detach/delete/retry ownership, bounded reconciliation and flag behavior; C1/C2 fixed without enabling production import. No live Meta readiness claim. |
| D1 and persistence | All migrations 0017–0021, foreign keys/indexes, normalized audio membership and tombstones, reading revision/device clocks, annotation orphan reconciliation, practice evidence/idempotency, campaign membership and private-by-default profiles; migration and real-D1 regression sources reviewed. |
| Browser owner lifecycle | Root audio/session ownership, namespaced storage and explicit adoption, stale-request guards, typed outboxes, uncertain acknowledgments, current-principal caches, compatibility boundaries; C4/C5 causal regressions reviewed. |
| Reader/offline/PWA | PDF layout/thumbnail/outline/text/TTS lifecycle, annotation UI, cancel/retry atomic offline storage, integrity checks, principal-authorized resolver, network-only fallback trigger, read-only cached catalog envelope and owner-key isolation. Public media cache is not private-data storage or immediate revocation. |
| Practice/community | Accepted-session producers, timing/motion evidence, recommendations/dedication export, privacy controls, public top-10/presence gates, campaign/admin surfaces, guided meditation/rosary semantics and manual-form retirement; C3 current consent and C4 typed resume reviewed. |
| UI/editor/guide | Shared synchronous editor serialization with debounced preview, line-height conversion, sanitizer parity, provider-aware account UI, native dialog teardown/focus/fullscreen, scoped responsive styles, meaningful table/keyboard interactions, native guide search/hash and pending-editorial labels. Earlier executed UI evidence retained only for unchanged source. |
| Release and docs | Both manifests, full CI workflow, all three safety scripts, package/build changes, 63 deployment tests, README/docs navigation and changed owning docs, bundled font license record. Live preflight/private export remain controller-attributed; no backup values or personal data published. |

Tests were reviewed as evidence for specific contracts, not treated as proof
because filenames or source-string assertions exist. Real browser/D1 journeys
supplement shallow rendering/static contract tests. Existing tests changed for
accepted new behavior (persistent audio, automatic-only practice, native guide)
were not regarded as regressions merely because old behavior was removed. The
article deletion selector was narrowed to its exact accessible name rather than
removing realistic Continue Reading data or weakening the intended assertion.

Fresh raw core summary, independently read at this checkpoint:

| Suite | Files | Passed |
|---|---:|---:|
| Migration | 4 | 11 |
| Parity | 3 | 17 |
| Unit/component | 91 | 551 |
| Auth | 5 | 88 |
| API | 3 | 67 |
| Server | 5 | 109 |
| PWA | 4 | 14 |
| Jobs | 1 | 14 |
| Deployment | 6 | 63 |
| Worker | 5 | 45 |
| **Total** | **127** | **979** |

At the pre-EOF checkpoint, the same raw command reported check **0 errors / 26 existing CKEditor CSS
warnings**, successful build/adapter completion and starts **250 browser tests
with one worker and zero configured retries**. Browser EOF, command exit and
owned-process cleanup were still required then and are now recorded below. No production migration/deployment or
whole-plan 72/72 completion is certified. The original plan remains **68/72**;
50–80 MB PDF disk/quota/eviction measurement, real Meta/provider validation,
editorial review and unexecuted physical-device combinations remain explicit.

## I2 — Informational: duplicate requirement ID

At the 13:26 documentation snapshot, [product requirements](../../docs/project-overview-pdr.md#L68)
assigned `FR-15` to both the community kill switch and persistent audio library.
The prose describes separate accepted requirements; their identifiers need to
be unique so references are unambiguous. Reported to the controller for a
documentation-only correction. No application behavior or test gate is affected.
**Resolved:** the controller retained audio as FR-15 and assigned the community
kill switch FR-19. The reviewer independently read the final unique-ID table.

## Final acceptance — 2026-09-05 13:34 +07

**APPROVE. Status DONE; score 9.6/10; outstanding critical findings 0,
informational findings 0.** All five causal critical groups and two informational
items are resolved. The full publication source review is complete, not only the
former UI-remediation slice.

The reviewer independently read the actual
[release raw EOF](./ship-release-full-260905.log): **239 passed / 11 skipped
(8.9m)** from 250 selected browser cases. The new practice typed chapter/scroll
roundtrip, delayed account-A logout case and malformed-hash → valid-FAQ focus
case all belong to this passing aggregate. Config remains one worker, zero
retries, no existing-server reuse. Combined with the **979-test core**, successful
check/build and reviewed causal regressions, this is fresh verification of the
final frozen source; historical phase-12 totals are not substituted.

The tester confirmed exact `npm run test:release` session **59972 exited 0**.
The tester/controller confirmed no owned runtime/runner or port-8787 listener
remained and removed only the run's exact disposable local D1/R2 directory.
Older artifacts were restored; fresh evidence is under
[`test-results/ship-release-260905`](../../test-results/ship-release-260905).
The [tester record](./tester-260905-ship.md) owns command/cleanup details.
The reviewer started no runtime and did not perform production or git mutations.

At final EOF the 247-path publication fingerprint was recomputed and remained
`96119a93ad3d3ada3055abc503b0eafb12d4da424278fcd6612e1621f62e0cd8`, matching
the [frozen inventory](./code-review-260905-ship-inventory.md). Both reviewed refs
remain `8f2eed51c901216a8de1c24dd8700dfd8eb6778e`. Later immutable PR/commit
review must compare its exact diff and context to this candidate; new executable
changes or a changed merge base require proportionate delta review and checks.

This is approval to continue the authorized controlled shipping workflow, not
evidence that production has migrated/deployed or that its future CI backup
archive exists. Preserve preflight → verified private backup/archive → guarded
migration → deploy ordering and post-deploy verification. Facebook import stays
disabled pending separate activation readiness. The original plan remains
**68/72**: unmeasured 50–80 MB PDF disk/quota/eviction behavior, live Meta/provider
review, doctrinal/editorial approval and unexecuted physical-device combinations
are not certified or silently removed from scope.

Only this review and its inventory were edited by the reviewer. No further
local changes are planned before the actual PR review.

## Publication whitespace addendum — 2026-09-05 13:42 +07

**APPROVE remains unchanged; Status DONE, score 9.6/10; 0 actionable findings.**
The controller authorized a strictly bounded publication cleanup after the
functional source freeze. The worker removed two trailing spaces from otherwise
blank lines **inside `<style>` only**:

- `src/lib/components/practice/meditation/MeditationScreen.svelte`: lines 179,
  182, 184, 186, 188, 190, 192, 194, 196 and 198.
- `src/routes/trich-dan-cua-toi/+page.svelte`: line 334.
- One extra EOF blank line in this review's inventory was removed; report-only.

The reviewer read the affected CSS and independently reconstructed the prior
source bytes in memory by restoring exactly those two-space blank lines.
Rehashing **all 247 inventory paths** then reproduced the previously reviewed
and fully tested fingerprint exactly:
`96119a93ad3d3ada3055abc503b0eafb12d4da424278fcd6612e1621f62e0cd8`.
This establishes that no other inventoried source/test/config bytes changed,
not merely that whitespace-normalized source looks similar. No markup, string,
selector, declaration, event logic, schema or test assertion changed.

The current exact-byte publication fingerprint is
`8d04dd275454535ca025d3d08d7cdff28a75ff6712e078ab9dfc6da640635190`;
the [inventory](./code-review-260905-ship-inventory.md) now records both states.
Both local reviewed refs remain `8f2eed51c901216a8de1c24dd8700dfd8eb6778e`.
The worker's independently normalized per-file hashes also match the current
Meditation (`e36fdabe…ec224017`) and My Quotes (`b78e6926…b16f7b9`) bytes.

The reviewer consumed the fresh [check log](./ship-whitespace-check-260905.log):
**0 errors / 26 existing warnings**; the tester confirmed exact command exit 0.
The **979 core / 239 browser passes / 11 intentional skips** remain valid
functional evidence for this proven nonfunctional whitespace delta. No broad
rerun or new UI claim was substituted. Valid Markdown hard breaks and the PDF
fixture's required xref whitespace remain untouched; no global ignore or test
weakening was introduced. Original manual/provider/editorial/device limits and
the pending immutable PR review remain unchanged.

The reviewer edited only this addendum and the inventory, not source, tests,
configuration, git state, runtime processes or production.
