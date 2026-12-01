---
type: implementation
status: complete
---

# Release safety implementation — 05 September 2026

## Summary

Implemented the approved correction in [the ship execution contract](./ship-260905-25-execution.md). Facebook import remains disabled in both production manifests. The six core web secrets remain mandatory; the three Facebook secret names and Graph/key-version configuration are required when the respective worker enables import. Runtime feature behavior was not changed by this task.

The normal local migration command now requires approval, successful live readiness for both workers, and a verified full private backup before applying anything. CI additionally requires successful upload of that exact backup directory to a private GitHub artifact before migration. Version is **1.2.6**, synchronized with the lockfile root.

Final verification: **63/63 deployment tests in six files, exit 0, 1.11 seconds**, including 38 new safety cases. Script syntax and scoped diff checks passed. Source and tests are frozen. Overall shipping remains subject to the controller's unrelated review blockers and fresh whole-release gates.

## Changed owners and interfaces

- [Release preflight](../../scripts/deploy/release-preflight.js): validates matching production account/database configuration; reads both workers through strict JSON secret-name listings; requires all core web names regardless of configuration edits; applies Facebook requirements per worker flag; sanitizes lookup errors.
- [Full backup and restore validation](../../scripts/deploy/backup-production-d1.js): full configured-target export, restrictive local storage, real Node SQLite restore/integrity/foreign-key/schema checks, migration-history presence, and safe backup metadata.
- [Guarded migration](../../scripts/deploy/migrate-production.js): approval first; live preflight; new verified local backup or revalidated archived CI backup; only then the exact configured migration command. Unexpected CLI arguments are rejected.
- [Workflow](../../.github/workflows/deploy-cloudflare-worker.yml): retains existing quality/ownership gates, then private-repository check → both-worker preflight → full export/verification → successful private artifact upload → guarded migration → web/jobs deployment. No `always()` or `continue-on-error` bypass. Upload selects only the generated backup subdirectory, includes hidden files, errors on missing files, and retains the artifact for 30 days.
- [Web manifest](../../wrangler.sveltekit.jsonc), [jobs manifest](../../wrangler.jobs.jsonc), [package](../../package.json), and [lockfile](../../package-lock.json): remove only disabled Facebook unconditional requirements, add the guarded commands, and synchronize the patch version. The local/remote-development environments and runtime flags are otherwise preserved.

Commands for the controller/operator—not executed against production by this delegate:

```sh
npm run verify:release-preflight
npm run backup:production
CLOUDFLARE_PRODUCTION_APPROVED=yes npm run migrate:production
```

`backup:production` performs its own fresh preflight, then writes `.artifacts/backups/<timestamp>-<unique>/database.sql` and `metadata.json`. Directories use mode 700 and files mode 600. Raw Wrangler stdout/stderr is captured, not forwarded: real export stdout can contain a temporary signed download URL. Errors do not stringify child-process errors or their streams. Printed/stored backup metadata contains only timestamp, configured account/database target, local path, byte size, and SHA-256. No R2 or Git backup destination exists in these commands.

In GitHub Actions, `CLOUDFLARE_D1_BACKUP_METADATA` points to the preceding verified metadata and `CLOUDFLARE_D1_BACKUP_ARTIFACT_ID` comes from the successful upload step. The wrapper refuses CI migration without an artifact ID and replays/verifies the archived source file's target, size and hash before applying. Normal local execution always creates a new backup; it cannot use an unchecked CLI backup bypass.

## Tests-first and causal corrections

[Initial red log](./release-safety-red-260905.log): 32 failed. Three structural regressions directly exposed the unconditional Facebook manifest requirements, missing CI safety ordering, and old unguarded migration/version state. The remaining behavior cases initially failed because the new gate modules did not yet exist; these are implementation-first contract failures, not claims of 29 separate production defects. Initial implementation passed 32/32 and the then-complete deployment suite passed 57/57.

Controller live checks then exposed two genuine CLI contract mismatches:

1. Combining `--name quangtu-web` and `--env production` selected `quangtu-web-production` rather than the explicitly configured worker. The script now selects only through validated `--config` + `--env`; no worker is provisioned or renamed. [Worker-selection red log](./release-safety-worker-selection-red-260905.log).
2. D1 migration commands require the configured database name/binding, not its UUID. Export/apply now use `quangtu-db` resolved from the validated manifests; both manifests' database IDs and names must agree before any lookup/export/apply. [Argument and restore-order red log](./release-safety-export-order-red-260905.log).

Forced `CI=1` was not the lookup cause: the controller independently verified that secret listing works with it after removing the conflicting name override. It remains noninteractive; inherited real CI credentials are not changed.

The actual full D1 export exposed an additional restore-order requirement: `INSTEAD OF INSERT` triggers were emitted before their `CREATE VIEW` statements. Naive empty-SQLite replay correctly failed. The exported `orderD1ExportForRestore(sql)` now masks quoted content/comments for parsing, moves each exact view statement before the rest in the **restore working string**, and preserves all other SQL. The original backup bytes and hash are never rewritten. The regression executes the resulting view/trigger in a real SQLite database, verifies an insert reaches the underlying table, and proves SQL-looking quoted article content stays unchanged.

Recovery must use that same deterministic ordering function to prepare a separate private restore copy; do not naively execute this raw export in emitted order, delete dependent schema, or modify the original backup. Remote restoration still requires its own explicit approval. The archived original plus shipped transform preserve the complete recoverable schema without a separate receipt framework or schema-specific hand-maintained view definitions.

## Final executed verification

[Final deployment log](./release-safety-deployment-final-260905.log):

```text
npm run test:deployment
Test Files  6 passed (6)
Tests       63 passed (63)
Start at    12:03:58
Duration    1.11s
```

The [38 new tests](../../tests/deployment/release-safety.test.ts) cover disabled/enabled import, every core web name, every Facebook name on each worker, failure/malformed lookup, configured-target mismatch, strict CI order/private archival, full export arguments, real SQLite schema/integrity/foreign-key/history enforcement, permissions, unchanged original backup, hash tampering, no migration after failed lookup/export/validation/archive, successful local order, and revalidation of a reused CI artifact. Only the external Wrangler boundary is injected; SQLite recovery and temporary filesystem operations are real and isolated.

All three new scripts passed `node --check`. Scoped `git diff --check` passed. No build, application server, production command, Git stage/commit/push, or PR action was performed by this delegate. All narrow test processes exited and their exact temporary fixtures were cleaned.

## Real backup evidence and ownership

The controller—not this delegate—created the approved exact-target full export and independently verified the final live preflight. It reported six required core web secret names, zero required jobs names, both import flags false, and matching configured production target. No secret values are part of this report.

With explicit authorization to validate the existing local export, this delegate's finalized verifier successfully checked:

- Path: `.artifacts/backups/manual-20260905T045544Z/quangtu-db.sql`.
- Size: **9,880,753 bytes**.
- SHA-256: `0f80467a283aa35dab6684cadefd8477cd86e57a7bc54a6ef136ebe14e2a53fb`.

The controller repeated the same passing replay/integrity/foreign-key/schema/history result and recorded target, timestamp, privacy and recovery location in [the execution note](./ship-260905-25-execution.md). This local verification did not mutate the raw SQL or contact production. The normal newly generated backup/CI workflow has not been executed end-to-end against production by this task; unit evidence is not a fabricated archive-upload or deployment success.

## Review, documentation and remaining gates

The existing independent reviewer was sent the complete bounded source delta and final evidence. Initial review found no actionable issue in the safety slice; the subsequent real-CLI and restore-order corrections were also handed back for review. The controller owns final approval, owning deployment-guide updates, full-release validation and Git publication.

The original 50–80 MB browser measurement, Meta/live-account approvals, and editorial approval remain open. These deployment guards do not certify those features or resolve the three unrelated review findings awaiting the user's decision. No production migration or deployment is authorized by this report.

Primary references: [Cloudflare full D1 export and limitations](https://developers.cloudflare.com/d1/best-practices/import-export-data/) and [GitHub artifact upload](https://github.com/actions/upload-artifact). Installed Wrangler 4.127.0 help was inspected locally for exact secret-list/export flags; the controller's read-only checks resolved the name-selection behavior.
