# Code Review Summary

## Scope

- Files: feature-owned migration `0014`, presence tracking path, admin analytics/community repositories and services, API routing, admin overview/analytics/community UI, routes, and styles
- LOC: 3,051
- Focus: approved three-route admin overview/analytics/community feature; unrelated dirty-worktree changes excluded
- Scout findings: session-loss data retention, pageview navigation race, identity classification drift, sticky cleanup backlog state, unbounded ranking aggregation

## Overall Assessment

**BLOCK — not production-ready.** Build and Svelte diagnostics pass, but the API quality gate cannot import the new community service, the existing dashboard component gate is red, two new sensitive admin pages retain data after authorization loss, and analytics/retention correctness has production defects.

## Critical Issues

### 1. API gate cannot load the new endpoint implementation

- Evidence: [`src/lib/server/services/admin-community.ts:1`](../../../src/lib/server/services/admin-community.ts) imports `$lib/domain/practice/logs` from code loaded by [`src/lib/server/http/api-handler.ts:13`](../../../src/lib/server/http/api-handler.ts). `npm run test:api:sveltekit` fails before executing any test: `Cannot find module '$lib/domain/practice/logs' imported from .../admin-community.ts`.
- Impact: required API verification is completely blocked; no RBAC, privacy, pre-0014 fallback, or DTO assertions execute for the new endpoints.
- Fix: use the repository's relative server-side import pattern here, or configure the Cloudflare Vitest pool to resolve SvelteKit aliases, then add and run endpoint tests for guest/CTV/admin, missing `0014`, DTO forbidden fields, classification, and ranking.

### 2. Analytics and community keep sensitive admin data mounted after role/session loss

- Evidence: [`AdminAnalytics.svelte:21`](../../../src/lib/components/admin/analytics/AdminAnalytics.svelte)–[`39`](../../../src/lib/components/admin/analytics/AdminAnalytics.svelte) and [`AdminCommunity.svelte:19`](../../../src/lib/components/admin/community/AdminCommunity.svelte)–[`40`](../../../src/lib/components/admin/community/AdminCommunity.svelte) only abort on unmount. Neither subscribes to `SESSION_CHANGE_EVENT`, redacts state, nor handles `401/403` by leaving admin. `fetchWithSessionRefresh` does not replay or redirect; both components convert authorization failure into a generic stale-data error.
- Impact: expired, revoked, or downgraded sessions leave traffic, live visitor identity/activity, and practice-ranking data visible in the DOM. A `403` role downgrade is not even followed by a session refresh.
- Fix: mirror the proven invalidation boundary in [`AdminDashboard.svelte:31`](../../../src/lib/components/admin/dashboard/AdminDashboard.svelte)–[`69`](../../../src/lib/components/admin/dashboard/AdminDashboard.svelte): handle both `401` and `403`, subscribe to session changes, synchronously replace data with a redacted DTO, abort requests, and redirect.

## High Priority

### 3. Retention reports a backlog after it has successfully drained it

- Evidence: [`presence-repository.ts:208`](../../../src/lib/server/repositories/presence-repository.ts)–[`224`](../../../src/lib/server/repositories/presence-repository.ts) makes `hasMore` sticky with `hasMore = hasMore || ...`. If expired pageviews need two or more batches but fewer than the 5,000-row cap, the first batch sets `hasMore=true`; later empty backlog cannot clear it. [`cleanup-runner.ts:138`](../../../src/jobs/cleanup-runner.ts)–[`142`](../../../src/jobs/cleanup-runner.ts) then fails the scheduled run.
- Impact: routine retention volumes over 500 rows cause false production job failures and monitoring alerts even though cleanup completed.
- Fix: track daily-presence and pageview backlog separately; assign pageview backlog from the final probe, then return `dailyHasMore || pageviewsHasMore`. Add a 501-pageview regression test.

### 4. Navigation during an in-flight heartbeat can lose the new pageview

- Evidence: [`presence.ts:77`](../../../src/lib/browser/presence.ts)–[`99`](../../../src/lib/browser/presence.ts) returns the existing `inFlight` promise without queuing another send. [`presence.ts:111`](../../../src/lib/browser/presence.ts)–[`116`](../../../src/lib/browser/presence.ts) changes `currentPath` and `pageviewId`, then calls that no-op path.
- Impact: fast client navigation while the prior heartbeat is pending is not recorded until the next 60-second timer; if the user leaves or hides the page first, the pageview is lost. Top pages, bounce rate, pages/session, and duration become biased.
- Fix: mark a pending navigation while in flight and immediately send once the current request settles, or serialize heartbeat payloads through a one-item latest-value queue. Test deferred fetch + navigation + pagehide.

### 5. “Internal Admin/CTV” classification is not based on role/identity truth

- Evidence: [`admin-community-repository.ts:16`](../../../src/lib/server/repositories/admin-community-repository.ts)–[`18`](../../../src/lib/server/repositories/admin-community-repository.ts) classifies solely by the `legacy:` prefix; [`services/presence.ts:85`](../../../src/lib/server/services/presence.ts) classifies every principal with `appUserId` as Google; [`admin-dashboard.ts:98`](../../../src/lib/server/services/admin-dashboard.ts)–[`110`](../../../src/lib/server/services/admin-dashboard.ts) repeats prefix inference for row DTOs. Yet the UI labels `internal` as “Admin và CTV” at [`AdminCommunity.svelte:54`](../../../src/lib/components/admin/community/AdminCommunity.svelte).
- Impact: a Google-backed account promoted to `ctv`/`admin` is counted and displayed as a Google member, contradicting the approved three-way classification. Stored analytics `account_type` is wrong as well.
- Fix: define the category once from trusted role plus authenticated identity: `ctv/admin -> internal`, Google `user -> google`, unauthenticated -> guest. If provider provenance matters, join/verify `auth_identities` rather than infer from identifier text.

### 6. Community ranking does an unbounded full-user/full-log scan every refresh

- Evidence: [`admin-community-repository.ts:23`](../../../src/lib/server/repositories/admin-community-repository.ts)–[`30`](../../../src/lib/server/repositories/admin-community-repository.ts) returns every non-empty `practice_logs` JSON blob without a limit. [`admin-community.ts:40`](../../../src/lib/server/services/admin-community.ts)–[`64`](../../../src/lib/server/services/admin-community.ts) parses and sorts all logs before slicing to 50. [`AdminCommunity.svelte:37`](../../../src/lib/components/admin/community/AdminCommunity.svelte)–[`40`](../../../src/lib/components/admin/community/AdminCommunity.svelte) repeats it every minute.
- Impact: response time, Worker CPU, D1 transfer, and memory grow with total members and lifetime logs; the admin route can exceed Worker limits as adoption grows.
- Fix: normalize/materialize per-user practice aggregates by period, or compute bounded SQL JSON aggregates and cache them. The request path must not deserialize every user's lifetime sync payload every 60 seconds.

### 7. The shipped analytics chart omits pageviews despite the approved/API contract

- Evidence: the service returns both series at [`admin-analytics.ts:12`](../../../src/lib/server/services/admin-analytics.ts) and [`61`](../../../src/lib/server/services/admin-analytics.ts), but [`AdminAnalytics.svelte:71`](../../../src/lib/components/admin/analytics/AdminAnalytics.svelte) maps only visitors into the one-series `TrafficChart`. The approved UI requires unique visitors and pageviews in the full chart (`reports/ui-review.md:47`).
- Impact: `/admin/analytics` cannot visually answer the pageview trend requested by the feature; the primary full-chart acceptance is incomplete.
- Fix: extend the chart contract to two named series with solid/dashed distinction, direct legend, summary, and equivalent data table.

## Medium Priority

- Ranking ties are not fully deterministic. [`admin-community.ts:59`](../../../src/lib/server/services/admin-community.ts)–[`62`](../../../src/lib/server/services/admin-community.ts) ends at `displayName`; duplicate display names retain an unspecified DB tie because [`admin-community-repository.ts:29`](../../../src/lib/server/repositories/admin-community-repository.ts) also lacks an `id` tie-break. Carry an internal stable ID through sorting without returning it in the DTO.
- Dashboard compactness does not match the approved layout: [`AdminDashboard.svelte:125`](../../../src/lib/components/admin/dashboard/AdminDashboard.svelte)–[`143`](../../../src/lib/components/admin/dashboard/AdminDashboard.svelte) keeps month/year traffic detail plus a separate full member strip, and inventory remains three cards with three detail rows at [`134`](../../../src/lib/components/admin/dashboard/AdminDashboard.svelte)–[`136`](../../../src/lib/components/admin/dashboard/AdminDashboard.svelte). The approved design explicitly removes those patterns.
- Focus handoff is missing for route changes. [`AdminShell.svelte:83`](../../../src/lib/components/admin/layout/AdminShell.svelte)–[`92`](../../../src/lib/components/admin/layout/AdminShell.svelte) closes the drawer but never focuses the new `h1`/`#admin-content`, contrary to the accepted keyboard requirement.

## Edge Cases Found by Scout

- pre-`0014` analytics reads/writes do degrade on the expected `no such table` message; no raw hash/session/IP fields are present in the reviewed admin DTO types
- pageview cleanup with 501–5,000 expired rows returns the wrong final `hasMore`
- same-name ranking members can swap order
- authenticated Google users with `ctv/admin` role are misclassified
- page change during a slow heartbeat can be missed
- session expiry/role downgrade retains sensitive page state

## Recommended Actions

1. Fix API test import resolution and make all focused gates green.
2. Add fail-closed invalidation to analytics/community before any browser verification.
3. Fix cleanup backlog state and navigation heartbeat queuing with regression tests.
4. Correct role/identity classification and bound/materialize ranking work.
5. Finish the two-series analytics chart and compact dashboard acceptance, then run real desktop/mobile/light/dark/keyboard Browser verification.

## Metrics

- Type coverage: not measured; `npm run check:sveltekit` passed with 0 errors/0 warnings
- Test coverage: not measured; no focused tests were found for the new analytics/community API/service/UI contracts
- Linting issues: `git diff --check` clean for narrowed scope
- Build: `npm run build:sveltekit` passed
- Tests: `test:server:sveltekit` 26/26 passed; `test:jobs` 10/10 passed; `test:api:sveltekit` failed at import before tests; focused admin dashboard component test 2/4 failed

## Plan Follow-up

- Phase 01: partial; routes/sidebar present, but compact dashboard acceptance and component/E2E gates are not complete.
- Phase 02: partial; schema/API/page exist, but tracking race, missing pageview chart series, and API verification block completion.
- Phase 03: partial; page/ranking exist, but classification, scaling, stable tie-break, and session-loss privacy block completion.
- Phase 04: incomplete; related gates are red and no browser evidence/screenshots are present in the plan reports.

## Unresolved Questions

- None required to fix the blockers. Product confirmation is only needed if “internal” was intended to mean legacy-provider accounts rather than the UI-approved Admin/CTV role group.

Status: DONE_WITH_CONCERNS
Summary: Review blocks landing on API gate failure, stale sensitive data after auth loss, retention false failures, pageview loss race, misclassification, and unbounded ranking work.
Concerns/Blockers: Seven blocker/high findings above; feature phases must remain incomplete.
