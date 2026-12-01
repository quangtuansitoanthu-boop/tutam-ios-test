## End-to-end work summary

Implements the accepted reading/PDF, persistent audio, automatic practice/community,
Facebook, and editor/guide upgrade, including local accessibility and consistency
repairs. Reading positions and annotations are private typed records; practice
chapter/scroll resume shares that owner. Audio playback and saved-library state
retain their dedicated lifecycle. Facebook Login is separate from the encrypted,
official-Graph importer, which remains disabled in production.

The user approved official shipping through a reviewed PR to `main`, including
the release-readiness, consent-withdrawal, principal-isolation and durable-deletion
repairs. Fresh full local verification and independent pre-landing review passed.
Actual PR readiness, merge and post-merge deployment remain separate gates; no
CI or production migration success is asserted.

## Subagent delegation

- Count: 3 active delegates for the final release pass, reused sequentially by
  responsibility. Historical implementation delegation count was not reconstructed.
- Tester — completed the Facebook retry guard/regressions and fresh full-release
  verification; restored earlier artifacts and confirmed runtime cleanup.
- Code reviewer — completed whole-release critical/informational source review
  and repair re-review; final aggregate acceptance is APPROVE, with zero critical
  or informational findings.
- Implementation/docs/PM/git manager — completed principal-safe practice cutover,
  legacy manual-write guard and focused tests; synchronized owning docs and
  reconciled the unchanged partial plan; prepared the focused publication and PR.

## Technical decisions

- Keep typed reading/session records, principal-scoped durable queues and explicit
  anonymous adoption instead of growing legacy aggregate JSON as a second owner.
  Cancelled generations cannot resume a stale request under a newer session.
- Retain ordered deletion after dispatched or uncertain creates and fence stale
  reads across shared clients. Preserve the no-network shortcut only for genuinely
  unsent records; keep server revision/device-sequence checks intact.
- Make public practice presence depend on current consent immediately. Preserve
  private history, normal heartbeat throttling and independent feature switches.
- Retire new manual practice writes at both canonical sync and the active legacy
  data-table ingress while preserving historical reads and unrelated compatibility
  fields. New practice positions use the existing reading-progress API.
- Keep Facebook importing dark and enforce its kill switch on retry as well as
  normal import. Preserve removal/disconnect without Facebook credentials.
- Gate migration on both-worker readiness and verified full private D1 backup;
  CI must successfully archive that exact backup before apply. Restore-order
  preparation changes only a working copy, not the original export bytes.
- Bundle dedication-card font files with their SIL Open Font License. Keep
  downloaded audio/PDF payloads device-scoped and private/raw verification
  artifacts out of publication.

## Deviations from plan

No requested feature was removed. The user explicitly approved cause-aligned
release safety and privacy/synchronization repairs discovered during review.
The existing SvelteKit/Cloudflare ownership, API/security and additive-schema
boundaries are preserved; no provider approval or editorial decision is inferred.

The original feature plan remains **in-progress at 68/72 criteria, with 9/12
phases complete**. Its actual representative 50–80 MB PDF measurement, two live
Meta validation criteria and named editorial approval remain unchecked. Local
policy/fixture tests and this release do not satisfy those original criteria.

## Completion evidence

- Fresh `npm run test:release`: exit 0; **979 core tests in 127 files**;
  check **0 errors / 26 existing editor CSS warnings**; production build passed;
  **239 browser passes, 11 unchanged intentional matrix skips, 0 failures and
  0 retries**, 250 selected cases, browser duration 8.9 minutes. Tester confirmed
  no remaining owned runtime and restored prior artifacts. This is fresh
  final-source evidence, not the earlier 886-core/237-browser checkpoint.
- Acceptance coverage includes authenticated independent-context practice and
  reading resume, annotation/deletion convergence against local D1, source-revision
  orphan handling, saved audio, PDF cancel/retry and no-text speech, accepted
  practice/community behavior, editor/guide interaction and malformed hash recovery.
  [Verification record](https://github.com/quangtuansitoanthu-boop/tutam/blob/worktree/c-ti-liu-kin-trc/plans/reports/tester-260905-ship.md).
- Independent whole-release review: **APPROVE**, all five critical groups and
  both informational findings resolved; zero outstanding critical or informational
  findings. Publication cleanup removes only spaces from eleven empty CSS lines;
  indexed before/after content is identical after EOL-space normalization.
  Follow-up `npm run check` passed with zero errors and the same 26 warnings;
  independent delta review confirmed no other executable byte changed.
  [Review and exact source inventory](https://github.com/quangtuansitoanthu-boop/tutam/blob/worktree/c-ti-liu-kin-trc/plans/reports/code-review-260905-ship.md).
- Live both-worker preflight and a real private full D1 export's local replay,
  integrity, foreign-key/schema/history verification passed under the controller.
  This is not an actual production restore or CI archive result.
  [Release safety record](https://github.com/quangtuansitoanthu-boop/tutam/blob/worktree/c-ti-liu-kin-trc/plans/reports/release-safety-260905.md).
- UI evidence: curated [light/dark desktop/mobile captures](https://github.com/quangtuansitoanthu-boop/tutam/tree/worktree/c-ti-liu-kin-trc/plans/reports/ui-remediation-260905),
  including [contact sheet 1](https://github.com/quangtuansitoanthu-boop/tutam/blob/worktree/c-ti-liu-kin-trc/plans/reports/ui-remediation-260905/contact-sheet-1.png)
  and [contact sheet 2](https://github.com/quangtuansitoanthu-boop/tutam/blob/worktree/c-ti-liu-kin-trc/plans/reports/ui-remediation-260905/contact-sheet-2.png).
  These inspected states and automated Chromium journeys do not certify every
  browser engine or physical-device behavior.
- Changes: the source review inventories **247 executable/config/test paths**,
  including five new migrations. The publication candidate contains 452 paths:
  136 tracked deltas and 316 new files, including 118 curated PNG files and four
  fonts plus license. The actual PR file view owns the final remote diff.
- Publication hygiene: filename inventory found no unignored dotenv, credential,
  private-backup, raw trace/error-context/runner-state or log candidates. A
  redacted Gitleaks scan of 327 indexed text files returned one
  `generic-api-key` match: an unchanged public `localStorage` namespace in
  `presence.ts`, verified as a non-credential false positive. No rule exclusion
  or scan weakening was added. Staged-diff Gitleaks passed with no findings.
  Whitespace checks retain only intentional Markdown hard breaks and fixed-width
  PDF xref spaces; no global checker configuration was weakened.
- CI: the configured workflow runs on push to `main` or manual dispatch, not PR
  events. No PR check is represented as green; actual check/status inventory,
  merge readiness and post-merge private-archive/migration/deployment verification
  are pending. Patch version is 1.2.6; not yet released.

## Checklist

- [x] Implement the accepted feature scope and approved causal repairs.
- [x] Pass fresh full core, check/build and browser verification.
- [x] Obtain final independent aggregate approval and synchronize owning docs/journal.
- [x] Verify live readiness and private local backup recovery checks.
- [x] Preserve the partial feature-plan state and original pending criteria.
- [x] Audit the staged publication set without publishing credentials or raw artifacts.
- [ ] Review the actual PR and inspect mergeability/check/status state
  — separate post-publication gate.
- [ ] Merge only after readiness, then verify main-push CI/private archive,
  migration and deployment — not executed yet.
- [ ] Complete the original large-PDF, live Meta and editorial criteria
  — separately tracked and not release-certified.

## Human actions required

- Perform and record representative 50–80 MB PDF browser storage/quota validation.
- Before enabling Facebook importing, obtain genuine provider permissions,
  validate the live Graph version and development/approved-account flows, and
  provision the required real credentials through the private operator path.
- Obtain named human editorial approval for doctrinal copy.

Actual PR/merge/deployment verification remains the authorized release follow-through,
not an additional user approval request. No further approval for the already-authorized
repair/PR/merge scope is pending.

## Linked Issues

- Relates to #25 — release: ship DOCX feature upgrades and local consistency repairs.
  The issue/feature plan is not closed by this PR while original acceptance
  criteria and deployment follow-through remain open.

## Ship Mode

- Mode: official.
- Target: `main`, from `worktree/c-ti-liu-kin-trc`.
- Writing language: `en` (source: `default`; fallback: none).
- Requested follow-through: reviewed PR → merge → post-merge verification;
  no direct main push, force push, check bypass or social publication.
