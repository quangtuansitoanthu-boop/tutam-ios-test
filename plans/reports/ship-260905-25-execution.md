# Official ship execution — issue 25

Status: in progress. Target: `main` via reviewed PR; no direct main push.

## Accepted outcome and scope

The user requested `ak-ship official` with PR and merge to main, including all
requested feature work. After the missing Facebook-secret deploy blocker and
migration-order hazard were explained, the user explicitly approved the release
safety correction with “ok”. Approval is received, not pending.

Ship the implemented DOCX features and local consistency repairs, preserving the
original feature plan's unresolved activation/measurement gates. Keep Facebook
import disabled until genuine credentials and live Meta validation are ready.
Do not fabricate editorial approval or large-PDF/device verification.

## Constraints and non-goals

- No dummy credentials, token logging, dotenv publication, scraping, social
  publishing, force push, or check bypass.
- Validate both production workers before any production D1 migration.
- Create and verify a full D1 export before migration; retain its exact private
  recovery location. Never store backups in the public media R2 bucket or git.
- Protect normal CLI and CI migration paths. CI must archive the verified backup
  successfully before applying migrations.
- Preserve requested source and curated evidence. Raw browser traces and runner
  output stay local and are not deleted.
- The original feature plan stays in progress (68/72); this release does not
  certify the four outstanding PDF/Meta/editorial criteria.

## Cause and selected correction

Both production manifests require three missing Facebook secrets even while
`FACEBOOK_IMPORT_ENABLED=false`. Wrangler refuses deployment for absent required
secrets. The main-push workflow currently migrates D1 before trying that deploy.
Remove only the disabled integration's unconditional requirement; enforce all
three secret names for both workers when importing is enabled. Preserve core
web secret validation and fail-closed runtime behavior.

Add a secret-name-only preflight, full export plus local SQLite integrity check,
and private backup retention before the first migration. Test negative paths so
failed readiness, export, verification, or CI archival prevents migration.

## Ordered execution and acceptance

- [x] Scout branch, CI, manifests, secret-name inventory and migration target.
- [x] Diagnose the blocker and obtain user approval for the correction.
- [x] Implement release safety; verify red-to-green focused regression tests.
- [x] Run fresh full core and browser suites after source freeze.
- [x] Complete whole-release critical and informational review.
- [x] Capture live readiness and a verified private production backup.
- [x] Bump patch version, update owning docs, write local technical journal.
- [ ] Audit staged publication set; commit, push, create PR linked to issue 25.
- [ ] Review actual PR, merge only when ready, verify main-push CI/deployment.

## Evidence references

- [Original feature plan](../260904-1259-web-feature-upgrade-facebook-import/plan.md)
- [Git preflight](./git-manager-260905-ship-preflight.md)
- [Ship code review](./code-review-260905-ship.md)

These linked preflight reports preserve their historical paused checkpoint;
the approval and continuation above supersede their pending-decision wording.

## Additional review decisions

- Facebook retry bypasses the import kill switch with a retained connection.
  The user explicitly approved the narrow guard plus negative regression test.
  Correction is verified: causal red 2 failures to green 4 passes; server 94,
  auth 80 and jobs 14 pass. Disabled remove/disconnect remain functional. See
  [fresh narrow tester evidence](./tester-260905-ship.md).
- Presence opt-out can leave a prior public heartbeat visible until a later
  heartbeat or TTL. Source corroborated; separate user approval requested.
- A delayed aggregate pull can submit the previous principal's bookmark/history
  payload under the next principal's current CSRF token. Source corroborated;
  separate user approval requested for principal/generation fencing and tests.
  Qualification: the current automatic-practice production guard rejects this
  legacy payload with 409 because it contains retired practice-log writes. No
  current-production cross-account persistence is demonstrated. The same
  mismatch also blocks legitimate legacy bookmark merging; preserve the ban on
  manual practice writes and review the typed-progress cutover, not that guard.
- A create already sent by the reading outbox can survive a local delete because
  deletion drops the queued create without an ordered server delete. Reviewer
  and controller corroborated source; decision and regression proof pending.

No merge is permitted while concrete blocking findings remain unresolved.
The read-only production virtual-table query found no virtual tables and made
zero writes. A tracked unstaged Gitleaks pre-commit scan passed with full
redaction; this is not the final all-files staged publication audit.

## Private production backup checkpoint

Full export of `quangtu-db` (`74cbd98d-c702-4243-af99-3af4a0b399c1`) under
account `ec98af014ed5d40aa1c939d19c18aaf1` was downloaded at 2026-09-05 04:56 UTC.
Exact local recovery file (ignored, not published):
`/Users/chien/.codex/worktrees/044b/tutam/.artifacts/backups/manual-20260905T045544Z/quangtu-db.sql`.
Directory mode is 0700 and SQL file mode is 0600; size 9,880,753 bytes.
SHA-256: `0f80467a283aa35dab6684cadefd8477cd86e57a7bc54a6ef136ebe14e2a53fb`.

Naive SQLite replay failed because Cloudflare's export orders an INSTEAD OF
trigger before its `player_sync_ingest` view. The verifier now reorders exact
view statements only in the restore working copy; it preserves original bytes,
all schema objects and data. Controller reran `verifyFullD1Export` successfully:
SQLite replay, integrity, foreign keys, required schema and migration-history
checks passed with the hash above. This is verified local replay, not an actual
production restore or CI archival result. No migration or deployment occurred.

Live CLI checks also exposed and corrected two argument mismatches: explicit
`--name` with `--env production` incorrectly suffixes the worker name, and D1
migration lookup requires the configured database name/binding rather than UUID.
Readiness and backup scripts use validated explicit config/environment targets.

Corrected live `npm run verify:release-preflight` passed for both workers with
Facebook disabled. The final deployment suite passed 63 tests in six files,
including 38 release-safety cases. Script syntax and whitespace checks passed.
Patch version is 1.2.6 locally; it is not yet released. Deployment guidance and
the [technical journal](../journals/2026-09-05-harden-production-readiness-and-private-d1-backup-gate.md)
are updated. Full core/E2E, final whole-release review, staging, commit, push,
PR, merge, CI archival and deployment remain unperformed at this checkpoint.

## Approved remaining repair plan — 12:46 +07

The user answered “ok” to repairing all three remaining groups, rerunning tests,
and continuing PR → merge main. Approval is received for all three; the earlier
individual pending-question wording is historical, not a current blocker.

Outcome: withdrawn presence consent takes effect immediately; old-principal
sync cannot write through a new session; practice positions use the accepted
typed reading owner without reviving manual-log writes; a delete during a sent
or uncertain create remains authoritative locally and eventually on the server.

Preserve same-origin auth/CSRF, existing schema/API contracts, private defaults,
historical compatibility reads, ordinary same-account behavior, and the cheap
no-network cancellation for genuinely unsent new records. No production data
mutation or unrelated feature expansion is needed for these repairs.

1. Presence: trace profile/heartbeat/current-principal mapping; reproduce an
   opted-in heartbeat → opt-out → immediate guest read inside the write throttle;
   fix current-consent projection and verify account-switch/removal boundaries.
2. Reading outbox: reproduce sent create → local delete → delayed/uncertain
   response for annotation and progress; preserve durable ordered deletion
   intent and avoid stale response resurrection; test shared-client storage.
3. Aggregate/practice cutover: reproduce delayed A pull across A→guest→B and the
   current automatic-practice 409. Fence old work and route new practice
   chapter/scroll through typed progress; do not weaken manual-log rejection.
4. Review the exact corrections, run focused neighbors, full core + browser
   gates, reconcile docs/evidence, then resume the existing official ship steps.

- [x] Immediate presence opt-out reproduced, repaired and verified (4 causal failures → 5 focused passes; server 98 and API 59 pass).
- [x] Sent/uncertain create deletion reproduced, repaired and verified (11 real-D1 cases, 67 reading unit tests, check zero errors; independent final review accepted).
- [x] Principal-safe compatibility sync and typed practice resume verified.
- [x] Final whole-release review and fresh full verification accepted.

## Frozen-source release acceptance — 13:33 +07

The tester confirmed exact `npm run test:release` exit 0: **979 core tests in
127 files**, check **0 errors / 26 existing CKEditor CSS warnings**, production
build successful, and **239 browser tests passed / 11 existing intentional
matrix skips / 0 failures** (250 selected, one worker, zero retries, 8.9 minutes).
This fresh aggregate includes the two-context typed practice chapter/scroll
roundtrip, malformed guide fragment recovery, current-consent projection,
legacy manual-write rejection and durable reading deletion regressions.
See the [tester evidence](./tester-260905-ship.md) and
[independent whole-release review](./code-review-260905-ship.md).

The independent two-pass review has no remaining actionable critical or
informational findings for the frozen publication source. Reviewer and tester
independently consumed the raw aggregate; earlier test counts are historical.
Source has not changed during the run. A fresh target fetch still resolves
`origin/main` and HEAD to `8f2eed51c901216a8de1c24dd8700dfd8eb6778e`.

All tester-owned runtime processes exited and port 8787 is free. Original local
test artifacts were restored unchanged; fresh results remain under ignored
`test-results/ship-release-260905`. The tester removed only its exact disposable
30 MB local D1/R2 runtime directory after shutdown; that test-only data is not
retained, while its verification artifacts are retained. The temporary
`test-results-preserved-ship-260905` sibling no longer exists.

Publication audit, commits, PR, actual PR review, merge and main-push deployment
are the remaining ship steps. The only configured workflow runs on main push
or manual dispatch, not PRs; absent PR checks must not be called green CI.
Original feature-plan status remains **68/72, in-progress**, with the four
PDF/Meta/editorial criteria recorded in the
[all-phase reconciliation](./pm-260905-1246-ship-reconciliation.md).
