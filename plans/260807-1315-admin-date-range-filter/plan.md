---
title: "Admin Date Range Filter"
description: "Add one URL-backed, accessible date-range filter to the admin dashboard and analytics view, defaulting to the last 28 days."
status: completed
priority: P2
branch: ""
tags: [feature, frontend, api]
blockedBy: []
blocks: []
created: 2026-08-07
createdBy: "ck:plan"
source: skill
---

# Admin Date Range Filter

## Overview

Build one Svelte date-range control for `/admin` and `/admin/analytics`. Place it immediately left of `Làm mới`; borrow Plausible's compact calendar trigger, anchored preset menu, and obvious selected row while retaining Tu tập's cream surfaces, brown text, gold active state, Be Vietnam Pro, soft borders, and existing admin spacing.

The filter applies only to date-bound traffic data. `/admin` content inventory, current presence, member totals, and system status stay unchanged and visibly separate. `/admin/analytics` metrics, chart, and all breakdowns use the selected range. No fabricated metrics.

## Product Contract

- Presets: hôm nay, hôm qua, 7/28/91 ngày gần nhất, tháng này, tháng trước, năm nay và 12 tháng gần nhất.
- Default: `28d` for missing or unsupported query values; rolling ranges include today in `Asia/Ho_Chi_Minh`.
- URL source of truth: `?range=<preset>`; reload, Back/Forward, refresh, SSR, and dashboard-to-analytics links preserve it.
- Deferred: custom calendar, realtime, comparison, keyboard shortcut badges, extra dependencies.

## Phases

| Phase | Name | Status | Dependency |
|---|---|---|---|
| 1 | [Shared Range Contract](./phase-01-shared-range-contract.md) | Completed | — |
| 2 | [Reusable Filter Integration](./phase-02-reusable-filter-integration.md) | Completed | Phase 1 |
| 3 | [Tests & Browser Validation](./phase-03-tests-and-browser-validation.md) | Completed | Phases 1–2 |

## API Impact

- Extend analytics ranges to the product contract above, retain hidden `30d` API/bookmark compatibility, and return canonical `range` in every response.
- Add optional `range` to `GET /api/admin/dashboard`; default `28d`; add selected-range traffic totals while retaining existing point-in-time fields.
- Map presets to parameterized date boundaries; never interpolate raw query input into SQL.
- Update API documentation after implementation; no database migration expected.

## Acceptance Criteria

- Same component, labels, menu behavior, query rules, and visual states on both pages.
- Desktop and 320px+ mobile layouts keep the filter grouped with Refresh, without clipping or horizontal scroll.
- 44px targets, visible focus, selected check + text treatment, keyboard menu, Escape/outside close, focus restoration, reduced-motion support.
- Real D1-backed data changes with each preset; loading, empty, stale, unauthorized, and rapid-selection paths preserve truthful UI.
- Focused tests, Svelte check/build, and authenticated browser checks pass with no new dependency.

## Unresolved Questions

None.

## Completion Evidence

- Svelte check and production build pass without warnings.
- Focused unit/component, server and API suites pass: 54 tests total.
- Authenticated admin E2E passes for both routes, URL range changes and 320px menu bounds.
- In-app Browser verified 1440/390/320 layouts, selected state, calendar presets, real range navigation and zero console warnings/errors.
