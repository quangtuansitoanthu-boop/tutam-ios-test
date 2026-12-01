---
title: "P1 remediation addendum: SvelteKit rewrite"
date: 2026-08-01
status: approved
branch: worktree/sveltekit-full-rewrite
supersedes_findings_from: code-review-2026-08-01-final.md
---

# P1 Remediation Addendum

## Scope

Read-only verification of only the four P1 blockers in `code-review-2026-08-01-final.md` against the latest tree. External staging, production-data continuity, rollback rehearsal, cron handoff execution, and cutover remain separate release gates.

## Verdict

**APPROVED: all four P1 findings are closed in code.** External release gates remain pending and are not waived by this approval.

## Finding Disposition

### Closed — Equal-timestamp browser sync convergence

Browser merge now compares timestamp and then stable canonical content (`src/lib/browser/storage-contract.ts:123-136`). Its recursive canonicalizer matches the server implementation (`storage-contract.ts:151-159`; `src/lib/server/services/sync.ts:295-302,374-383`). The new regression reverses which equal-timestamp variant is local/cloud and selects the same winner both ways (`tests/parity/storage-contract.test.ts:119-133`).

Fresh result: parity 12/12.

Non-blocking note: distinct items with equal timestamps can retain different array ordering because the final sort compares only timestamps. Item identity/content converges; no loss condition remains.

### Closed — Bidirectional player compatibility and migration convergence

Migration `0011-bidirectional-player-sync-compatibility.sql` normalizes state, album positions, recent entries, and tombstones per key. It snapshots both preexisting representations before trigger mutation, ingests both through identical timestamp/canonical rules, rebuilds both rows, and preserves non-player aggregate metadata.

Verified boundary coverage:

- Exact `string[]` recent albums are keyed by album ID and rebuilt deterministically (`0011...sql:85-109,173-180`).
- Divergent pre-migration aggregate/dedicated rows retain the newer state per field and union independent album positions/recent IDs (`tests/server/runtime-services.test.js:35-105,130-143`).
- Dedicated-only legacy users now get a minimal aggregate row before rebuild (`0011...sql:151-157`). The regression applies a later generic dedicated upsert and proves both rows expose the A+B union (`runtime-services.test.js:40-43,67-106,145-160`).
- Generic stale writes in both directions are restored from normalized winners, and bookmark/practice tombstones remain intact (`runtime-services.test.js:255-307`).

Independent reproduction: seed only `app_users` plus dedicated album A, apply 0011, then generic-upsert dedicated album B. Both `user_sync_data` and `pt_player_sync` expose album positions A+B and recent IDs `["album-a","album-b"]`.

No remaining player compatibility blocker found.

### Closed — Article media reference/tombstone race

The latest implementation now closes both sides of the invariant:

- Cleanup performs a conditional `UPDATE ... AND NOT EXISTS` and operation insertion in one D1 batch (`src/lib/server/repositories/media-repository.ts:165-200`).
- Migration `0010-atomic-article-media-references.sql` blocks tombstoning live references and blocks article insert/update from admitting inactive managed media.
- Cleanup passes all canonical reference forms and handles the retained result (`src/lib/server/services/articles.ts:130-165`).
- The deterministic interleaving regression inserts a reference after the precheck and proves the atomic tombstone retains the object (`tests/server/runtime-services.test.js:509-539`).

Fresh result: server 22/22; API 10/10; independent migration reproduction passed.

### Closed — Split-version cron handoff verification

The deployed-state verifier now requires exactly one active version at exactly 100% before reading its binding (`scripts/deploy/verify-jobs-handoff.js:33-50`). A 50/50 split regression is rejected before binding inspection (`tests/deployment/jobs-handoff.test.ts:99-118`).

The jobs Worker emits `workerName` and `versionId` from configured `WORKER_NAME` and Cloudflare `version_metadata` (`src/jobs/index.ts:16-20,53-67`; `wrangler.jobs.jsonc:8,29,35,56,62,83`). The verifier matches both fields to deployed state. The evidence regression proves the emitted shape (`src/jobs/index.test.ts:153-179`).

Fresh results: jobs 7/7; deployment 7/7.

## Additional Requested Checks

These prior P2 gaps are now materially closed:

- Presence refreshes the CSRF token from `/api/session` and retries once after 403 (`src/lib/browser/presence.ts:20-46`).
- Oversized raw upload regression streams beyond the declared length and proves rejection, no media manifest, and no completed R2 object (`tests/server/runtime-services.test.js:337-370`).
- Secret continuity fixtures now call the real legacy and rewrite adapter serializers (`tests/deployment/secret-continuity.test.ts:11-12,47-52`).

## Verification

- Fresh local: server 22/22; API 10/10. Prior focused runs: parity 12/12; jobs 7/7; deployment 7/7.
- Lead-reported full `npm run test:rewrite`: passed with E2E 32/32, build 19/19, Worker 58/58.
- Lead-reported deployment dry-runs and 268-digest immutable manifest: passed.
- Coverage percentage: not instrumented.
- Standalone lint: no script configured.

## Recommended Actions

1. Execute the already-documented external staging, continuity, rollback, cron handoff, and cutover gates; do not treat local code approval as execution evidence.

## Unresolved Questions

1. What event ends the legacy-player compatibility bridge: elapsed support window, old service-worker telemetry threshold, or explicit post-cutover approval?

Status: DONE  
Summary: All four P1 code blockers are closed; player migration and rollback-window convergence pass exact production-shape and dedicated-only verification.  
Concerns/Blockers: No code blockers. External release gates remain pending.
