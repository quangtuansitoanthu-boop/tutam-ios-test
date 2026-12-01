---
phase: 1
title: "Monthly Series Contract"
status: completed
priority: P1
dependencies: []
---

# Phase 1: Monthly Series Contract

## Overview

Define one authoritative day/month interval and carry it through range resolution, repository aggregation, gap filling, and both admin DTOs.

## Requirements

- `365d` resolves to 12 completed calendar months and `adminDateRangeBuckets()` returns exactly 12 first-of-month keys, including leap/year rollover cases.
- Every other preset remains daily with its existing inclusive boundary.
- SQL stays parameterized. Monthly visitors/visits use `COUNT(DISTINCT ...)`; pageviews use `COUNT(*)`.
- Missing analytics schema keeps the existing empty fallback, now with 12 zero monthly points for `365d`.

## Related Code Files

- Modify: `src/lib/domain/admin-date-range.ts`
- Modify: `src/lib/server/repositories/admin-dashboard-repository.ts`
- Modify: `src/lib/server/repositories/admin-analytics-repository.ts`
- Modify: `src/lib/server/services/admin-dashboard.ts`
- Modify: `src/lib/server/services/admin-analytics.ts`
- Modify: `tests/unit/admin-date-range.test.ts`
- Modify: `tests/server/runtime-services.test.js`
- Modify: `tests/api/api-contract.test.js`

## Implementation Steps

1. Extend the resolved window with `interval: 'day' | 'month'`; centralize zero-fill bucket generation beside range boundaries.
2. For `365d`, produce 12 stable month-start keys and a matching query window; retain current daily windows for all other values.
3. Pass `interval` into both repositories. Group by `visit_date` for days or normalized month-start for months; keep bound start/end parameters.
4. Fill repository gaps against canonical buckets in both services and expose interval in `AdminAnalyticsData` and `AdminDashboardData.traffic`.
5. Add unit/server/API assertions for exact length/order, monthly counts, zero months, fallback behavior, canonical interval, and a short daily range regression.

## Success Criteria

- [x] `365d` returns exactly 12 ordered monthly rows on dashboard and analytics APIs.
- [x] Distinct-count semantics remain correct inside each month; raw identifiers remain absent.
- [x] `7d`/`28d` and calendar presets still return daily rows.
- [x] Missing-table fallback matches the selected interval without fake values.

## Validation

- `npx vitest run --config tests/unit/vitest.config.ts tests/unit/admin-date-range.test.ts`
- `npx vitest run --config tests/server/vitest.config.js tests/server/runtime-services.test.js`
- `npx vitest run --config tests/api/vitest.config.js tests/api/api-contract.test.js`

## Risk Assessment

Main risk: summary and series querying different boundaries. Derive both from one resolved window and assert first/last buckets. No migration or rollback action required.
