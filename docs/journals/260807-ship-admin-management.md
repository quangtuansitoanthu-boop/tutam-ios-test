# Admin Management Ship

**Date**: 2026-08-07
**Severity**: High
**Component**: Admin area / analytics / presence / member management
**Status**: Resolved

## What Happened

We finished the admin-management rollout across `/admin`, `/admin/analytics`, `/admin/community`, `/admin/members`, `/admin/books`, `/admin/phap-thoai`, `/admin/tu-tap`, and `/admin/settings`. The work was not just shell polish. It was the full contract layer underneath: live analytics, presence tracking, and CRUD for both Google and legacy internal members, all without leaking fields we never wanted exposed.

Two migrations carried the schema change. `0013-admin-dashboard-analytics.sql` expanded `active_visitors` with principal, display, device, and path metadata. `0014-admin-analytics-pageviews.sql` created `analytics_pageviews` and the indexes needed for range summaries and breakdowns. Presence now writes both active and daily rows with bounded churn, and analytics/community pages degrade cleanly when their backing tables are absent instead of exploding at render time.

## The Brutal Truth

This was the kind of rollout that punishes optimism. A missing column, stale query contract, or bad admin delete rule would have turned into either broken dashboards or a privacy leak. The frustrating part is that most of the code looked “done” long before the contracts were actually stable, so the browser and test drift were doing real work, not ceremonial cleanup.

## Technical Details

`createPresenceService` now enforces the 60s heartbeat and 120s active window model, caps active visitors per network, and keeps daily presence bounded. `createAdminMembersService` can create, update, and delete both Google and internal accounts, revokes sessions on role or password changes, and blocks self-delete plus last-admin deletion. The dashboard, analytics, and community services all fall back safely when `visitor_daily_presence` or `analytics_pageviews` is missing.

The contract drift fixes mattered. We kept server compatibility tests aligned with the legacy `buildSelect` semantics, while still allowing bounded offsets for paged admin inventory queries. That was the difference between “the API still behaves” and “the browser and server silently disagree about pagination.”

## What We Tried

We consolidated shared admin layout and style primitives instead of forking them per route, which reduced the merge-conflict mess and kept the admin shell from fragmenting into incompatible copies. We also kept the production migration gate explicit instead of pretending deploy could happen before D1 was ready.

## Root Cause Analysis

The root mistake would have been treating admin as “just CRUD.” It isn’t. Admin pages are a coupled system of schema, privacy, RBAC, and presentation. The migration boundary was the real product boundary.

## Lessons Learned

Never ship admin analytics without schema fallback paths. Never let member CRUD bypass last-admin protection. Never resolve merge conflicts by duplicating shared shell code. Test contract drift is not noise; it is the first warning that the browser and server no longer agree on what the data means.

## Next Steps

Keep the production deploy sequence locked to the migration gate, and keep the admin contract tests in place whenever the inventory, analytics, or presence shape changes again.
