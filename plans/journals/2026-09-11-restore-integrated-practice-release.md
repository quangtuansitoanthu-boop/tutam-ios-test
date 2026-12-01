---
title: Restore integrated practice release
date: 2026-09-11
summary: Reconcile divergent release branches without losing reader fixes
---

# Restore integrated practice release

## What happened
Production practice UI lacked guided meditation and community controls. The recent reader branch diverged before the current main release. Merged main into that branch, resolving reader lifecycle, PDF loading, authentication styling and guide structure explicitly.

## Verification
Core gates: 1,022 passing tests. Initial targeted browser run: 17 passed, two tests selected the intentionally hidden sign-in fallback. Updated those assertions to verify every visible navigation target and rerunning. Docker fch-live-review temporarily stopped with user permission; must restart after testing.

## Remaining
Finish browser verification, review and PR, then deploy through the backup-protected main workflow. No book import rerun or data reset.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
