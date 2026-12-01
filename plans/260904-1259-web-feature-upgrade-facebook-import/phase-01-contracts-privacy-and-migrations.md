---
title: "Phase 1: Contracts, privacy and migration foundation"
status: completed_locally
---

# Phase 1: Contracts, privacy and migration foundation

## Overview

Define the shared persisted contracts, privacy defaults, feature gates and safe migration path required by later reader, practice, community and Facebook slices.

## Requirements

- Typed D1 data rather than expanding high-cardinality `user_sync_data` JSON.
- Authenticated resources are owner-scoped by default; public practice data is explicit opt-in.
- All browser stores, baselines and offline queues are principal-scoped, with a separate anonymous namespace and explicit one-time adoption.
- All offline writes use client-generated idempotency keys, per-device monotonic sequence and restart/completion epoch; server tracks device high-water marks.
- Additive, forward-only migrations with local validation and backup-before-apply procedure.
- API and jobs fail closed unless the exact application-required schema version/capabilities are present.

## Files

- Add `migrations/0017-user-activity-foundations.sql` (exact table split may be adjusted after repository tests).
- Add domain contracts under `src/lib/domain/reading/` and `src/lib/domain/practice/`.
- Add repositories under `src/lib/server/repositories/` for reading activity and practice sessions.
- Modify `src/lib/server/domain/data-contract.ts`, `src/lib/server/http/api-handler.ts`, `src/lib/server/http/security.ts` only for shared contracts.
- Modify `src/lib/browser/storage-contract.ts`, `src/lib/browser/cloud-sync-coordinator.ts` and session-change owners for principal namespaces and queue cancellation.
- Add focused tests under `tests/unit/reading/`, `tests/unit/practice/` and server/API suites following current conventions.

## Data and API contracts

- Reading progress: owner, content kind/id, normalized position/total/percent, content version, device ID/sequence, epoch and client/server timestamps.
- Annotation: owner, content locator, quote/context anchor, color (`yellow|green`), optional note, revision/orphan state.
- Practice session: server/client session ID, activity type, lifecycle times, target, accepted duration/count, evidence summary, verification result, source content and idempotency key.
- Visibility preference: private by default for leaderboard, achievements, campaigns and practice presence.
- APIs return stable machine error codes and never reveal another user's row existence.

## Implementation steps

1. Inventory existing sync/auth/data contracts and name collisions; capture query and retention expectations.
2. Design the minimal normalized tables/indexes and repository transactions; avoid duplicated aggregate truth.
3. Add migration and migrations-list/config references.
4. Add domain validation, DTOs and owner-scoped repository primitives.
5. Migrate the existing bookmark envelope through one adapter, then make the typed owner the only progress read/write path.
6. Namespace local stores/outboxes by immutable principal; cancel pending work on session change and require explicit anonymous adoption.
7. Add an exact schema-version/capability gate shared by the web API and scheduled jobs.
8. Add feature flags/kill switches for automatic practice, public community and Facebook import.
9. Document and test idempotency, causal ordering, privacy defaults, retention and delete-account behavior.

## Todo

- [x] Record D1 backup/export command and exact target checks before any non-disposable apply.
- [x] Add and validate migration on disposable local D1.
- [x] Implement typed contracts and repository primitives.
- [x] Implement one bookmark migration adapter and principal-scoped browser storage/outboxes.
- [x] Add the required-schema gate to both API and jobs workers.
- [x] Test owner isolation, duplicate idempotency keys, stale writes and deletion cascades.
- [x] Verify existing Google sync remains backward-compatible.

## Verification evidence and non-disposable D1 procedure

- Disposable migration rehearsal: all migrations through `0017-user-activity-foundations.sql` applied to a temporary SQLite database; `PRAGMA foreign_key_check` returned no rows and the required capability was present.
- API contract suite: 26 tests passed, including absent-capability and D1-error fail-closed cases plus typed repository behavior.
- Principal-scoped parity suite: 8 tests passed, including an account A push held in flight while account B remained isolated and unblocked.
- Scheduled jobs suite: 11 tests passed with an injectable test boundary and `migrationIsSealed` as the production default.
- Existing Google aggregate/player compatibility remains covered by the parity suite; the new typed tables do not replace its read contract in this phase.

Before any apply to a D1 database containing durable data, run these steps from the repository root and retain the command output in the release record. The production target resolved from `wrangler.sveltekit.jsonc` is database name `quangtu-db`, database ID `74cbd98d-c702-4243-af99-3af4a0b399c1`, account ID `ec98af014ed5d40aa1c939d19c18aaf1`.

```bash
npx wrangler d1 info quangtu-db --config wrangler.sveltekit.jsonc --env production
mkdir -p .migration-work/web-feature-upgrade/backups
npx wrangler d1 export quangtu-db --remote --config wrangler.sveltekit.jsonc --env production --output .migration-work/web-feature-upgrade/backups/quangtu-db-before-user-activity.sql
shasum -a 256 .migration-work/web-feature-upgrade/backups/quangtu-db-before-user-activity.sql
test -s .migration-work/web-feature-upgrade/backups/quangtu-db-before-user-activity.sql
```

Only after a separate production approval and confirmation that the `d1 info` output matches the target above:

```bash
npx wrangler d1 migrations apply quangtu-db --remote --config wrangler.sveltekit.jsonc --env production
```

The backup remains ignored/local and must never be committed or uploaded to the public media bucket. No non-disposable apply was performed during this phase.

## Tests

- Migration applies from current 0016 schema and preserves seeded users/content.
- Duplicate offline submissions yield one logical record.
- Delayed replay, clock skew, restart epochs and A→logout→B switches never regress or cross-copy data.
- Cross-user reads/mutations are rejected without leakage.
- Feature flags disable producers while deletion/read-safe paths remain available.

## Success criteria

Later phases can build on versioned, private-by-default, idempotent contracts without schema ambiguity; local migration and backup/rollback instructions are proven.

## Risks and rollback

- Risk: premature one-table design couples unrelated activity types. Keep separate typed tables when access patterns differ.
- Rollback: disable new routes/producers; additive schema stays dormant. Never drop user data in an emergency rollback.
