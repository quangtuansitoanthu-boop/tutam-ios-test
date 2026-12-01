# Ship documentation synchronization

Status: DONE_WITH_CONCERNS — current release interfaces documented; controller
verified live readiness and local export replay. Shipping is paused for three
blocking review decisions; fresh full release, PR and CI have not run.

## Scope and audit

Read README navigation, the complete deployment guide, the accepted
[ship execution](./ship-260905-25-execution.md), original plan and latest
[all-phase reconciliation](../260904-1259-web-feature-upgrade-facebook-import/reports/pm-260905-consistency-progress.md).
The `ak-docs` update workflow keeps durable guidance in the smallest owning
surface and execution evidence here.

Affected owner: [deployment guide](../../docs/deployment-guide.md), specifically
the D1 backup gate, deploy/CI ordering, and unconditional Facebook production-secret
claims. README already links this owner and was unchanged. Existing product/docs
changes are preserved. The runbook now distinguishes optional Facebook login from
enabled import requirements, points to both-worker preflight/backup/migration
owners, and documents private retention/recovery limits without promising restore.

Required durable distinctions: optional Facebook login credentials versus the
enabled importer's full secret/config requirements; readiness of both workers
before migration; verified exact-target export and private retained recovery
location; CI archival success before apply. Backup evidence must not imply an
automatic or guaranteed production restore, nor permit public R2/git publication.

## Current source verification

- [Package commands](../../package.json) resolve `verify:release-preflight` to
  [release-preflight.js](../../scripts/deploy/release-preflight.js), not the
  initially suggested `verify-release-preflight.js`. Both configs are checked;
  enabled importer requirements are conditional per Worker. Secret-name presence
  is not a credential-value or provider-approval test.
- [Backup owner](../../scripts/deploy/backup-production-d1.js) owns full configured-target
  export, private directory/file permissions, SQLite verification and metadata.
  [Migration owner](../../scripts/deploy/migrate-production.js) gates approval,
  preflight and verified backup; CI additionally requires metadata/artifact inputs.
- [Actual workflow](../../.github/workflows/deploy-cloudflare-worker.yml) requires
  a private repository, then backup archival before apply. Public-repository
  execution must stop rather than bypass that guard. Artifact retention is bounded
  by workflow settings; durable private custody remains an operator responsibility.
- Read-only source inspection found raw export output captured by the wrapper;
  docs warn against publishing provider output/presigned URLs. No raw export was
  opened or copied by this docs task.

Controller reports a real authorized export at
`.artifacts/backups/manual-20260905T045544Z/quangtu-db.sql` (9,880,753 bytes, file
mode 600/directory 700). Naive SQLite replay initially failed on an INSTEAD OF
trigger preceding its target view. The current `orderD1ExportForRestore(sql)`
moves exact CREATE VIEW statements ahead in a working copy while preserving raw
export bytes. Controller reran `verifyFullD1Export` successfully: replay,
integrity, foreign keys, core schema and migration history passed. Raw SHA-256:
`0f80467a283aa35dab6684cadefd8477cd86e57a7bc54a6ef136ebe14e2a53fb`.
The runbook now points recovery preparation to this same ordering owner, not
naive raw replay or a guaranteed production restore.

Controller also reports live `npm run verify:release-preflight` passed both
workers and exact configured target: both importer flags false, six required web
secret names and zero required jobs names. This is name/config readiness, not
credential/provider validation. [Ship checkpoint](./ship-260905-25-execution.md)
owns these observed results. No production migration, actual restore or CI
archival result is claimed. Shipping pauses on three concrete review concerns
awaiting user approval; full release/PR/CI verification remains unperformed.

## Journal

Created and validated through `ak journal`:
[release-safety checkpoint](../journals/2026-09-05-harden-production-readiness-and-private-d1-backup-gate.md).
It preserves the initial blocker/decision and appends the verified checkpoint
without claiming PR/merge. AgentWiki publish skipped; no social publishing.

No source, tests, config, Git operation, build, runtime, or production operation
was performed by this docs pass. The original feature plan remains 68/72; its
large-PDF measurement and Meta/editorial acceptance are not promoted to verified.

## Post-repair documentation checkpoint — 2026-09-05

Status: DONE for this documentation pass. This checkpoint supersedes the earlier
approval-pending wording: the user approved all remaining privacy/synchronization
repairs and continuation through PR/merge. The controller's fresh full-release
run and independent whole-release review are in progress; this report does not
claim their completion, PR/merge, CI archival, migration or deployment.

- Updated the [API compatibility owner](../../docs/api-contract.md#adapter-tương-thích-dữ-liệu)
  with the manual-practice cutover boundary for the active legacy table route.
  [Compatibility handler](../../src/worker/api/data.js) and
  [canonical sync service](../../src/lib/server/services/sync.ts) reject retired
  manual writes when automatic practice is enabled; historical reads, unrelated
  compatibility fields and existing auth/CSRF remain intact. Executed active-API
  red/green evidence is in the [focused repair report](./practice-sync-260905-1246-repair.md#active-compatibility-api-extension--1320-07).
- Verified the controller's [architecture additions](../../docs/system-architecture.md#personal-activity-offline-data-and-community)
  against their actual owners: practice chapter/scroll uses the typed reading
  client; reading outbox deletion retains dispatched/predecessor state and fences
  stale responses; public presence joins current opt-in state and clears changed
  identity/visibility within heartbeat throttling. No architecture edit was needed.
- Corrected duplicate requirement IDs in the [PDR](../../docs/project-overview-pdr.md#chức-năng-cần-giữ):
  the community kill switch is FR-19; audio remains FR-15 and FR-16–18 are unchanged.
  A repository-wide Markdown search found no external references to the duplicate
  IDs requiring remapping. No requirement content or feature scope changed.
- Read the existing [technical journal](../journals/2026-09-05-harden-production-readiness-and-private-d1-backup-gate.md)
  and verified its appended approval/privacy/synchronization checkpoint against
  the ship and repair records. Historical observations remain historical; no
  correction or new journal was needed, and nothing was published socially.
- Completed an all-phase read and count; the [PM reconciliation](./pm-260905-1246-ship-reconciliation.md)
  records the unchanged four pending criteria. No original plan or plan-store
  mutation was necessary.

This pass changed only the two owning docs and two reports. Relative file links
and requirement-ID uniqueness were checked locally. No product source, tests,
configuration, runtime, Git or production operation was performed by this pass.
