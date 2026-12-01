---
phase: 2
title: "Granularity-Aware Chart and Validation"
status: completed
priority: P1
dependencies: [1]
---

# Phase 2: Granularity-Aware Chart and Validation

## Overview

Teach the shared chart to render and describe the server-provided interval, then verify both admin routes at desktop and narrow-phone widths without changing its visual language.

## Requirements

- Both parents pass the DTO interval into the same `TrafficChart` component; do not fork dashboard/analytics charts.
- Monthly mode draws every one of the 12 markers. Axis ticks use readable Vietnamese month/year labels and may skip alternate ticks on narrow layouts.
- Daily mode preserves current `DD/MM` labels, marker sampling, and point behavior.
- Non-compact table copy follows granularity: `Xem dữ liệu theo tháng`, `Tháng`, and a month-based caption versus existing daily terms.
- Preserve SVG geometry, colors, legend, area/line style, empty state, compact behavior, dark mode, and responsive card layout.

## Related Code Files

- Modify: `src/lib/components/admin/dashboard/TrafficChart.svelte`
- Modify: `src/lib/components/admin/dashboard/AdminDashboard.svelte`
- Modify: `src/lib/components/admin/analytics/AdminAnalytics.svelte`
- Modify: `tests/component/admin-dashboard.test.ts`
- Modify: `tests/e2e/admin-dashboard.spec.ts`

## Implementation Steps

1. Add a typed interval prop defaulting to `day`; derive formatter, tick density, marker density, ARIA label, details summary, caption, and column heading from it.
2. Use `Intl.DateTimeFormat('vi-VN')` for compact month/year axis labels and full month/year table/tooltips; keep the Vietnam timezone explicit.
3. Pass `dashboard.traffic.interval` and `analytics.interval`; preserve interval when redacting expired-session state.
4. Add SSR/component assertions for both modes, 12 monthly markers/rows, month/year labels, and daily terminology regression.
5. Extend the authenticated E2E flow to select `365d` on `/admin` and `/admin/analytics`, assert 12 plotted points and monthly table semantics, then test 320px overflow and a short daily preset.

## Success Criteria

- [x] Both routes render the same 12-point monthly chart for `range=365d`.
- [x] Axis, tooltip, chart ARIA text, and accessible table communicate month/year correctly.
- [x] Short ranges remain daily; no palette, typography, spacing, or chart-style drift.
- [x] 320px, 768px, and desktop views stay legible with no horizontal page overflow.

## Validation

- `npx vitest run --config tests/unit/vitest.config.ts tests/component/admin-dashboard.test.ts`
- `npx playwright test tests/e2e/admin-dashboard.spec.ts --config tests/e2e/playwright.config.ts`
- `npm run check:sveltekit && npm run build:sveltekit`
- Broaden to `npm run test:rewrite` before release.

## Risk Assessment

Long month/year labels can collide after SVG scaling. Keep 12 data markers but thin only axis ticks; verify Vietnamese labels at 320px rather than changing chart dimensions or styles.
