---
phase: 1
title: "Shared Range Contract"
status: completed
priority: P1
dependencies: []
---

# Phase 1: Shared Range Contract

## Context Links

- [Plan](./plan.md)
- `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/dashboard/AdminDashboard.svelte`
- `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/analytics/AdminAnalytics.svelte`

## Overview

Create one typed preset registry and parser used by page loaders, services, APIs, refresh calls, and UI labels. Make `28d` the canonical default before changing visuals.

## Requirements

- Supported UI values: `today`, `yesterday`, `7d`, `28d`, `91d`, `month`, `last-month`, `year`, `365d`; stable Vietnamese labels in one module.
- Missing/invalid URL input normalizes to `28d`; API/DTO returns the canonical value.
- Rolling interval is inclusive: local today plus the preceding 6/27/90/364 dates in `Asia/Ho_Chi_Minh`.
- Page SSR and client refresh resolve identical boundaries. Use ISO date values internally; format display labels with `Intl` only.
- No raw query interpolation, schema migration, new dependency, custom range, realtime, or comparison mode.

## Architecture

`URL range` → shared parser → canonical preset/date boundary → admin service query → DTO `range` + real aggregates → component. `/admin/analytics` filters every analytic aggregate. `/admin` filters its traffic chart and traffic overview total only; inventory, presence, members, engagement lifetime totals, and system health remain unchanged.

Add dashboard fields rather than removing existing ones: top-level canonical `range`, plus selected-range visitors/pageviews alongside current `today`, `thisMonth`, `thisYear`, and `daily` fields. Update redaction to zero new numbers while retaining the current canonical range.

## Related Code Files

- Create: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/domain/admin-date-range.ts` — values, labels, parser, boundary helper.
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/server/services/admin-analytics.ts` — new union/default and filtered aggregates.
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/server/services/admin-dashboard.ts` — optional range and additive traffic fields.
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/routes/api/admin/analytics/+server.ts` and `dashboard/+server.ts` — parse query, return canonical range.
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/routes/admin/analytics/+page.server.ts` and `admin/+page.server.ts` — SSR from URL range.
- Modify after code: `/Users/chien/.codex/worktrees/3d16/tutam/docs/api-contract.md` — document query/default/response compatibility.

## Implementation Steps

1. Confirm endpoint/loader ownership at the paths above before editing; follow existing service query and auth patterns.
2. Add the shared registry/parser and explicit Asia/Ho_Chi_Minh date-boundary tests before service changes.
3. Update analytics from `30d` default to `28d`; add rolling and calendar presets while retaining hidden `30d` compatibility.
4. Add dashboard range input and selected-range totals without changing point-in-time field semantics.
5. Thread canonical range through page loads and refresh endpoints; keep session/role authorization unchanged.
6. Document the internal admin API contract. No migration or cache policy change unless service inspection proves otherwise.

## Success Criteria

- [ ] Both page loads and both APIs use the same parser and default.
- [ ] Each preset returns actual D1 rows inside the documented inclusive boundary.
- [ ] Invalid input cannot alter SQL and deterministically becomes `28d`.
- [ ] Existing point-in-time dashboard fields remain compatible.
- [ ] Empty analytics tables return honest empty data with canonical range.

## Risks & Mitigations

- DST/server-time drift: derive date keys in the product timezone, not runtime local time.
- 365-point query/render cost: keep existing bounded aggregation/order and measure endpoint duration; add no speculative cache.
- Hidden `30d` bookmarks: keep accepted at the API boundary but omit from the new menu; cover with a regression test.

## Unresolved Questions

None.
