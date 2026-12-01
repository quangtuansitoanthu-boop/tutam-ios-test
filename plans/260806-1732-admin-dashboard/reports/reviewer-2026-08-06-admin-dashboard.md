# Code Review Summary

## Scope

- Files: current 47-file pending admin-dashboard change set; delta re-review focused on deploy/migration gating, presence retention, dashboard health/counts, client lifecycle/session handling, drawer accessibility, timezone contract, and regression tests.
- LOC: approximately +2,527 / -86 including new files and this report at review time.
- Focus: final production-readiness re-review after blocker fixes.
- Scout findings: traced changed contracts through web/jobs deploy commands, cleanup runner, D1 repository/service, dashboard DTO/UI, session events, root-layer overlays, plan, and focused tests.

## Overall Assessment

**GO for production, conditional on the normal approval-gated deploy procedure.** All prior P1 and P2 findings are resolved in the current tree. No new blocking correctness, authorization, privacy, Svelte 5 lifecycle, query-efficiency, or accessibility defect was found in the fix delta.

Production was not deployed or queried during this review. The code now makes future web and jobs deploys apply migrations before publishing.

## Critical Issues (P0)

None.

## High Priority (P1)

None remaining.

### Resolved — Migration release gating and truthful degraded health

- [`package.json:37`](/Users/chien/.codex/worktrees/3d16/tutam/package.json:37) adds an approval-gated production migration command.
- Web and jobs deploys invoke it before publish at [`package.json:38`](/Users/chien/.codex/worktrees/3d16/tutam/package.json:38) and [`package.json:39`](/Users/chien/.codex/worktrees/3d16/tutam/package.json:39); migration failure stops the `&&` chain.
- Missing analytics schema now makes both analytics and presence health unavailable at [`admin-dashboard.ts:110`](/Users/chien/.codex/worktrees/3d16/tutam/src/lib/server/services/admin-dashboard.ts:110).
- Cleanup no longer swallows missing-schema errors at [`presence.ts:83`](/Users/chien/.codex/worktrees/3d16/tutam/src/lib/server/services/presence.ts:83), so the jobs boundary records the failure and throws.

### Resolved — Analytics retention backlog was invisible

- [`presence-repository.ts:139`](/Users/chien/.codex/worktrees/3d16/tutam/src/lib/server/repositories/presence-repository.ts:139) drains up to ten bounded 500-row batches and checks for remaining expired rows after each batch.
- `hasMore` is propagated through the service/jobs contract and makes `summary.ok` false at [`cleanup-runner.ts:138`](/Users/chien/.codex/worktrees/3d16/tutam/src/jobs/cleanup-runner.ts:138).
- The scheduled entrypoint throws on partial cleanup at [`jobs/index.ts:77`](/Users/chien/.codex/worktrees/3d16/tutam/src/jobs/index.ts:77), making backlog observable to worker monitoring.

## Medium Priority (P2)

None remaining.

### Resolved — 50-row online list was presented as the total

- A separate indexed count query is implemented at [`admin-dashboard-repository.ts:94`](/Users/chien/.codex/worktrees/3d16/tutam/src/lib/server/repositories/admin-dashboard-repository.ts:94).
- The DTO exposes `onlineVisitorCount`, and [`OnlineVisitorsTable.svelte:24`](/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/dashboard/OnlineVisitorsTable.svelte:24) distinguishes the total from the 50 most recent rows.

### Resolved — Refresh/session lifecycle could retain or restore sensitive data

- [`AdminDashboard.svelte:21`](/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/dashboard/AdminDashboard.svelte:21) uses an `AbortController` plus disposed/aborted checks before post-await state or navigation effects.
- Teardown aborts the active request at [`AdminDashboard.svelte:57`](/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/dashboard/AdminDashboard.svelte:57).
- Root session changes immediately redact and leave the admin route at [`AdminDashboard.svelte:52`](/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/dashboard/AdminDashboard.svelte:52), covering expiry and role loss without waiting for the 60-second poll.

### Resolved — Drawer did not fully dominate/recover from root sibling focus

- Sidebar/scrim now sit above the root PWA banner at [`admin-layout.css:29`](/Users/chien/.codex/worktrees/3d16/tutam/src/lib/styles/admin-layout.css:29) and [`admin-layout.css:171`](/Users/chien/.codex/worktrees/3d16/tutam/src/lib/styles/admin-layout.css:171).
- The key handler recovers focus when the active element is outside the sidebar at [`AdminShell.svelte:56`](/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/layout/AdminShell.svelte:56).
- Mobile presentation exposes `role="dialog"` and `aria-modal="true"` at [`AdminSidebar.svelte:54`](/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/layout/AdminSidebar.svelte:54); workspace inerting, Escape, scroll lock, resize close, and focus restoration remain intact.

## Low Priority (P3)

### P3 — Privacy regression test should use an exact DTO allowlist

- [`api-contract.test.js:552`](/Users/chien/.codex/worktrees/3d16/tutam/tests/api/api-contract.test.js:552) now checks several forbidden serialized names, but it would miss plausible camelCase additions such as `visitorHash`, `networkHash`, `principalId`, or `userAgent`.
- Current implementation is safe by inspection: none of those values is present in `AdminDashboardData` or the mapped response.
- Recommendation: recursively assert the exact allowed response keys, or at minimum test both storage-style and DTO-style sensitive names.

### P3 — Admin-specific browser matrix still lacks tablet/dark and modal-boundary behavior

- [`admin-dashboard.spec.ts:5`](/Users/chien/.codex/worktrees/3d16/tutam/tests/e2e/admin-dashboard.spec.ts:5) validates desktop light plus a 390px drawer flow, but the admin spec is not selected for the 768px/dark projects and does not create a PWA banner to prove its focus/pointer isolation.
- Source/component assertions cover the new mechanisms, but they are weaker than behavioral interaction coverage.
- Recommendation: include the admin spec in tablet/dark projects and add focus wrap/outside recovery, Escape/restoration, and PWA-banner isolation assertions.

## Edge Cases Found by Scout

- Missing migration before either worker deploy: now blocked by deploy sequencing; missing schema also produces unhealthy state/failing cleanup.
- 501 expired analytics rows: now drains across multiple batches and preserves fresh rows.
- More than 5,000 expired rows: now leaves `hasMore=true`, marks cleanup non-OK, logs error evidence, and throws.
- More than 50 active visitors: total remains accurate while row detail stays bounded.
- Navigation/component destruction during refresh: request abort and disposed guards prevent late effects.
- Session expiry or role loss between polls: session event immediately redacts and redirects.
- Focus escapes toward root overlays: z-index dominance plus outside-focus recovery returns focus to the drawer.
- Vietnam midnight boundary: implementation, plan, and tests now consistently use `Asia/Ho_Chi_Minh`.

## Positive Observations

- RBAC remains layered: nested admin loads prevent CTV dashboard SSR, while the API independently requires `admin:dashboard`.
- Dashboard output remains `no-store`, parameterized, bounded, and free of raw IP, hash, token, principal ID, and raw user-agent fields.
- Aggregates are executed in parallel without N+1 behavior; active-window and retention filters have supporting indexes.
- Cleanup has a bounded execution ceiling and an explicit backlog signal, avoiding both unbounded D1 work and silent retention drift.
- Migration `0013` remains additive and legacy column-list writes remain compatible.

## Recommended Actions

1. Land using the documented approval-gated deploy commands; verify production `/admin` and scheduled cleanup evidence after publish.
2. Harden the privacy test to an exact DTO key allowlist.
3. Expand the admin Playwright scenario to tablet/dark and modal-boundary interactions.

## Plan Follow-up

- Phase 01: complete by implementation and focused regression evidence; privacy allowlist hardening remains optional P3.
- Phase 02: complete by implementation; additional modal interaction coverage remains optional P3.
- Phase 03: focused check/tests and desktop/mobile browser scenario pass. The lead may mark complete; tablet/dark admin-specific coverage is recommended follow-up, not a release blocker.

## Metrics

- Type Coverage: not instrumented; fresh `svelte-check` reports 0 errors and 0 warnings.
- Test Coverage: no percentage configured for this slice.
- Fresh focused gates: component 4/4, API 22/22, server 25/25, jobs 10/10, Playwright dashboard 1/1.
- Build: not rerun in this delta review; lead reported CI build success and the previous review independently passed the production build before this fix delta.
- Linting Issues: no dedicated lint script; Svelte diagnostics 0.

## Unresolved Questions

None blocking. Production migration state should still be confirmed through normal post-deploy evidence because this review did not query Cloudflare directly.
