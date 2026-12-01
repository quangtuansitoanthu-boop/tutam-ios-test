---
title: "Admin Annual Month Chart"
description: "Render the admin 365d traffic range as exactly 12 monthly buckets while keeping shorter ranges daily and the existing visual style unchanged."
status: completed
priority: P2
branch: "detached-worktree"
tags: [bugfix, frontend, backend, analytics, accessibility]
blockedBy: []
blocks: []
created: 2026-08-07
createdBy: "ck:plan"
source: skill
---

# Admin Annual Month Chart

## Overview

Make `range=365d` a month-granularity contract from D1 through the shared Svelte chart. Return exactly 12 zero-filled calendar-month points, show month/year labels, and use month terminology in accessible chart/table copy. `/admin` and `/admin/analytics` reuse the same behavior. Daily presets remain unchanged.

Preserve the accepted cream/brown/gold chart, typography, spacing, line/area treatment, compact dashboard variant, and real-data/empty-state behavior. No redesign, dependency, migration, or fake data.

## Product Contract

- `365d`: 12 completed calendar months, ordered oldest → newest; each point keyed by the month's first ISO date and aggregated with distinct visitors/visits plus pageviews as applicable.
- Other presets (`today` through `year`, plus legacy `30d`): one point per calendar day.
- API responses expose canonical `interval: 'month' | 'day'`; consumers never infer granularity from array length.
- Monthly axis/table labels include both month and year in Vietnamese; all 12 markers remain visible while ticks may be thinned responsively.

## Phases

| Phase | Name | Status |
|-------|------|--------|
| 1 | [Monthly Series Contract](./phase-01-monthly-series-contract.md) | Completed |
| 2 | [Granularity-Aware Chart and Validation](./phase-02-granularity-aware-chart-and-validation.md) | Completed |

## Dependencies

- Builds on completed [Admin Date Range Filter](../260807-1315-admin-date-range-filter/plan.md).
- Existing D1 tables only: `visitor_daily_presence`, `analytics_pageviews`.

## Acceptance Criteria

- Both admin surfaces show exactly 12 monthly points for `range=365d`; missing months are truthful zeroes.
- Short ranges retain daily queries, points, labels, and table terms.
- Chart ARIA label, details summary, caption, and first column say month or day according to `interval`.
- 320px+, tablet, and desktop remain readable without horizontal page overflow; current light/dark visual style stays intact.
- Focused unit/component/server/API/E2E tests, Svelte check, and build pass.

## Scope Boundary

- No custom calendar, comparison mode, chart library, drill-down, palette/type/spacing redesign, schema change, or fabricated samples.

## Unresolved Questions

None.
