# Final code review — Admin overview, analytics, community

Re-review snapshot: 2026-08-07 11:18 ICT. Independent source re-review plus fresh Svelte, build, API, server, jobs, component, and focused Playwright verification.

## Verdict

**APPROVE WITH NON-BLOCKING CONCERNS.** Both final-review blockers are fixed and re-verified. No remaining correctness, security, privacy, accessibility, or quality-gate blocker was confirmed in the reviewed scope.

## Blocking findings

None.

## Re-review of requested fixes

### Query filter state — resolved

- `src/lib/components/admin/analytics/AdminAnalytics.svelte:25-34` now reacts to updated `initialData`, aborts an obsolete refresh, and replaces local Analytics state without tracking its own writes.
- `src/lib/components/admin/community/AdminCommunity.svelte:22-31` applies the same bounded effect for Community period changes.
- Filter links, `aria-current`, rendered DTO, and later manual refresh now use the route-selected range/period.
- `tests/e2e/admin-dashboard.spec.ts:41-59` exercises real Analytics and Community query navigation. Fresh focused Playwright result: 2/2 passed.
- Browser verification additionally confirmed `12 tháng` → Back → `30 ngày` restores URL and selected/rendered state.

### Stale browser gate — resolved

- `tests/e2e/admin-dashboard.spec.ts:12-38` uses current dashboard copy, current sidebar links, and the real `/admin/members` route.
- Fresh result: `npx playwright test --config tests/e2e/playwright.config.ts tests/e2e/admin-dashboard.spec.ts` — 2/2 passed.

### Traffic chart accessibility and density — resolved

- `src/lib/components/admin/dashboard/TrafficChart.svelte:31-32,54` derives the accessible name from the actual period and present series, and bounds ticks to roughly 10 intervals.
- `src/lib/components/admin/dashboard/TrafficChart.svelte:63-70` removes per-point accessibility-tree noise while retaining visual points.
- `src/lib/components/admin/dashboard/TrafficChart.svelte:75-83` includes an equivalent table with a descriptive caption.
- Browser verification for the 365-day view reported 11 date ticks and no horizontal overflow.

### Shared chart/table styling — resolved

- `src/lib/styles/admin-analytics.css:1` imports the shared dashboard chart/online-table primitives; Community inherits them through `admin-community.css`.
- Production build emits the expected route CSS. Reported light/dark computed styles and screenshots passed.

## Remaining non-blocking concerns

### Medium — practice ranking output is bounded, aggregation work is not

- `src/lib/server/repositories/admin-community-repository.ts:28-84` expands and aggregates every user's complete `practice_logs` JSON before `LIMIT 50`.
- `src/lib/server/services/sync.ts:352-370` permits up to 500,000 encoded characters for the field, and `src/lib/components/admin/community/AdminCommunity.svelte:56-64` refreshes the view every 60 seconds.
- This is a scale risk, not a current correctness defect. Monitor D1 query latency/rows-read and move to indexed practice events or materialized period summaries before production volume reaches the agreed threshold.

### Low — hard unload can omit the currently in-flight pageview payload

- Normal SPA navigation queuing remains correct at `src/lib/browser/presence.ts:81-113,132-139`.
- `src/lib/browser/presence.ts:117-123` flushes queued/current payloads on `pagehide`, but `src/lib/browser/presence.ts:59` retains only the promise, not its payload. A hard unload may therefore lose the older request that is already in flight.
- This remains normal best-effort analytics behavior unless product requires hard-unload completeness.

### Low — responsive implementation differs from the proposed container-query architecture

- `src/lib/styles/admin-analytics.css:7-9` and `src/lib/styles/admin-community.css:5-7` use viewport breakpoints rather than the container queries proposed by `reports/ui-review.md:65-72`.
- Browser verification at 1024px found no overflow or visual failure, so this is maintainability/spec-method drift rather than an observed user-facing blocker.

### Low — dashboard composition remains a partial interpretation of the UI proposal

- `src/lib/components/admin/dashboard/AdminDashboard.svelte:129-157` keeps three inventory panels and stacks Community/System rather than using the proposed row inventory plus 5/12 rail.
- The acceptance behavior is present: dashboard stays summary-only, detailed tables are absent, and deep links lead to Analytics and Community. Treat any further composition change as visual refinement, not a release blocker.

## Full prior-finding disposition

- **Resolved:** server alias/import failure and API execution.
- **Resolved:** Analytics/Community fail-closed state redaction on session or role loss.
- **Resolved:** retention cleanup final-backlog state.
- **Resolved:** normal concurrent SPA pageview queuing.
- **Resolved:** trusted-role guest/Google/Admin-CTV classification.
- **Resolved:** malformed/scalar/impossible-date/huge-count practice aggregation safety.
- **Resolved:** deterministic ranking tie-break without exposing internal ID.
- **Resolved:** unique-visitor and pageview chart series.
- **Resolved:** route focus handoff, sidebar contrast, and pre-0014 fallback.
- **Resolved in re-review:** query filter synchronization, stale E2E assertions, chart accessible name/tick density/table caption, and missing shared route styles.
- **Accepted concerns:** JSON1 scaling, hard-unload best effort, viewport-query architecture, and minor dashboard composition drift.

## Fresh verification

- `npm run check:sveltekit` — pass, 0 errors / 0 warnings.
- `npm run build:sveltekit` — pass.
- `npm run test:api:sveltekit` — pass, 22/22.
- `npm run test:server:sveltekit` — pass, 30/30.
- `npm run test:jobs` — pass, 10/10.
- `npx vitest run --config tests/unit/vitest.config.ts tests/component/admin-dashboard.test.ts` — pass, 4/4.
- `npx playwright test --config tests/e2e/playwright.config.ts tests/e2e/admin-dashboard.spec.ts` — pass, 2/2.
- `git diff --check` — pass.

## Unresolved questions

- What D1 latency/rows-read threshold should trigger relational practice aggregates?
- Is hard-unload delivery explicitly best-effort, or must every in-flight pageview be retried with `keepalive`?

Status: DONE_WITH_CONCERNS
Summary: Both final-review blockers and related chart/style concerns are fixed; all fresh focused gates pass.
Concerns/Blockers: No blocker. Track JSON1 scale and decide hard-unload delivery semantics before they become operational requirements.
