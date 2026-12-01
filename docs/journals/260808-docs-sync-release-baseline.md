# Docs Sync Release Baseline

**Date**: 2026-08-08 10:45
**Severity**: Medium
**Component**: Project docs / release baseline
**Status**: Resolved

## What Happened

We finished the docs synchronization pass and brought the repo’s public baseline back into a coherent state. `package.json` is now documented at `1.2.2`, and the README reflects the verified 2026-08-08 Worker IDs for `quangtu-web` and `quangtu-jobs`. The migration story is also closed out through `0015`, with `0009`–`0011` clearly labeled as the historical cutover baseline, `0012` as auth-retention/OAuth admission infrastructure, and `0013`–`0014` as analytics prerequisites.

The auth contract is now written down as Google-only: legacy password login is removed, email is immutable, and role changes revoke active sessions. The admin docs also now say what the code actually does: Admin owns the admin-only surfaces, CTV is routed to the content-management path, and member paging is client-side for the current volume instead of pretending server pagination exists.

## The Brutal Truth

This was the kind of cleanup that looks boring until it is not. If we leave old baselines unnamed, future readers start treating snapshots like live truth. That turns documentation into a lie factory. The annoying part is that the code was already doing the right thing in places; the docs just had to stop being vague and start matching the real release state.

## Technical Details

Updated docs now capture:

- package version `1.2.2`
- verified production Worker IDs on 2026-08-08
- migration chain through `0015-remove-legacy-password-accounts.sql`
- Google-only auth and role-session revocation
- Admin/CTV ownership boundaries
- client-side member pagination
- `test:rewrite:core` plus the required 4 E2E shards as the release gate

## What We Tried

- Kept the docs aligned to the current verified runtime instead of an older baseline.
- Labeled historical snapshots explicitly so cutover history and current production are not conflated.
- Preserved the current member-management behavior rather than inventing server pagination that does not exist yet.

## Root Cause Analysis

The root problem was stale documentation pretending earlier baselines were still current. That makes every later decision harder, especially around auth, migrations, and release verification. The fix was to rename the historical boundaries instead of burying them in prose.

## Lessons Learned

- Historical baselines and live snapshots must be labeled like separate things, because they are separate things.
- Release docs should name the gate people actually run, not the gate we wish we ran.
- When auth or role semantics change, the docs need to say it plainly or they will rot immediately.

## Next Steps

- Keep future docs updates pinned to the same baseline labels.
- Recheck the release notes whenever Worker IDs, migrations, or auth rules change again.

Status: Resolved
Summary: Synchronized the project docs to package `1.2.2`, verified production Worker IDs, migrations through `0015`, Google-only auth, Admin/CTV ownership, client-side member paging, and the `test:rewrite:core` + 4 shard release gate.
Concerns/Blockers: None. The remaining risk is documentation drift if future changes stop labeling historical baselines and snapshots explicitly.
