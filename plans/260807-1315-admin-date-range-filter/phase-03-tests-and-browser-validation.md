---
phase: 3
title: "Tests & Browser Validation"
status: completed
priority: P1
dependencies: [1, 2]
---

# Phase 3: Tests & Browser Validation

## Context Links

- [Plan](./plan.md)
- [Shared Range Contract](./phase-01-shared-range-contract.md)
- [Reusable Filter Integration](./phase-02-reusable-filter-integration.md)

## Overview

Prove range accuracy, API compatibility, interaction accessibility, responsive placement, and truthful real-data behavior using the existing test/browser stack. Add no runner or dependency.

## Automated Test Matrix

| Layer | Scenarios |
|---|---|
| Contract | visible rolling/calendar presets; missing/unknown → `28d`; legacy `30d` remains accepted; inclusive timezone boundaries; label registry |
| Services/API | default + each preset; canonical response range; SQL parameters; selected totals/daily rows; empty analytics table; 401/403 |
| Dashboard | only traffic preview/range total changes; inventory/presence/members/system stay stable; manual and 60s refresh include range; redaction zeros new fields |
| Analytics | metrics/chart/all breakdowns share range; initial-data sync; old pills removed; stale request abort keeps newest selection |
| Component/a11y | trigger ARIA, selected announcement/check, focus-visible, open keys, arrows, Home/End, Enter, Escape, Tab, outside click, focus return, disabled state |
| URL/navigation | deep links, invalid fallback, reload, Back/Forward, dashboard-to-analytics range carry, unrelated query preservation |

Use deterministic rows written through the existing D1 test harness/event ingestion path, spanning inside/outside boundaries. Do not hardcode UI metrics, mock endpoint payloads, or show placeholder data as real.

## Related Code Files

- Add focused tests beside the existing admin service/API and component suites; use current repository naming and utilities after discovery.
- Extend the existing SvelteKit release/browser suite for `/admin` and `/admin/analytics`; do not create a parallel harness.
- No production file changes except defects found in Phases 1–2.

## Browser Validation

1. Start the documented local app and authenticate with the existing local admin account; use actual local D1 analytics rows.
2. With `ck:agent-browser`, capture `/admin` and `/admin/analytics` at 1440×900, 768×1024, 375×812, and 320×700 in light/dark modes.
3. Confirm default `28 ngày qua`, trigger immediately beside Refresh, warm selected row, no Plausible blue/branding, no clipping/overflow, and no collision with sticky anchors, drawer, or bottom nav.
4. Select every preset; verify visible totals/chart/breakdowns and network URLs use the same range. Refresh, reload, deep-link, Back, and Forward must retain selection.
5. Run keyboard-only path and screen-reader semantics inspection; repeat with 200% zoom and reduced motion.
6. Verify rapid changes, manual refresh, 60-second refresh, empty D1 analytics, failed refresh, expired session, and drawer-open states preserve current recovery behavior and last truthful data.

## Validation Commands

- Run the narrowest existing admin service/API/component tests first.
- Run `npm run check:sveltekit`.
- Run `npm run build:sveltekit`.
- Run the existing rewrite/release E2E shard(s) covering both admin routes.
- Record browser screenshots and failures in the plan's `reports/` directory only if implementation work requests a report.

## Success Criteria

- [ ] Boundary, contract, API, component, URL, authorization, and stale-response tests pass.
- [ ] Svelte check/build and relevant existing E2E shards pass without weakened assertions.
- [ ] All four viewports, both themes, 200% zoom, keyboard, and reduced-motion checks pass.
- [ ] Screens show actual endpoint data or explicit empty/stale states; never fabricated metrics.
- [ ] No new package, migration, accessibility regression, or unrelated visual change.

## Risks & Mitigations

- Time-dependent flakes: freeze the test clock while still querying real test-table rows.
- Local data gaps: ingest boundary rows through the existing path; validate empty state separately.
- Browser-only menu bugs: retain screenshots plus DOM/ARIA assertions at narrow and desktop widths.

## Unresolved Questions

None.
