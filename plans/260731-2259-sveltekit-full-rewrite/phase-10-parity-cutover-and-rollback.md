---
phase: 10
title: "Parity, cutover and rollback"
status: pending
priority: P1
dependencies: [5, 6, 7, 8, 9]
---

# Phase 10: Parity, cutover and rollback

## Overview

Đóng mọi parity gap, diễn tập rollback, cutover `quangtu.vn` một lần và chỉ sau stabilization mới xóa legacy source/deprecate contracts.

## Requirements

- Zero unresolved Critical/High parity/security/data/PWA findings.
- D1/R2/Drive/browser data checks before/after cutover; no destructive migration.
- Old `quangtu-app` deployment/config/secrets remains runnable throughout rollback window.
- Cutover route và cron are separately reversible; no simultaneous cleanup schedules.

## Architecture

Release candidate is an immutable uploaded Worker version promoted from staging. Smoke through the Phase 9 route-free preview mechanism, verify current route owner, attach custom domain with an exact command/API operation, then transition cron. Rollback uses the recorded inverse route operation first.

## File Inventory

| Action | Path | Purpose / test impact |
|---|---|---|
| Create | `tests/parity/full-feature-matrix.md`, `reports/*` | signed evidence |
| Create | `scripts/deploy/cutover-checklist.md`, `rollback-runbook.md` | operator procedure |
| Modify | `package.json`, production workflow, `wrangler.jsonc`, docs | replace legacy build/check/deploy contracts after approval |
| Replace | legacy-only `tests/build/*`, check scripts | SvelteKit build/PWA compatibility tests before deleting source |
| Delete after stabilization | root HTML, legacy `src/scripts/*`, old SW/v37 aliases, static copier | remove replaced UI |
| Preserve | legacy SW fixtures, migrations, rollback tag/artifact | regression/history |
| Update | architecture/API/deployment/roadmap/codebase docs | actual final state |

## Function / Interface Checklist

- [ ] Every API method/status/header/error/role consumer has parity evidence.
- [ ] Every UI route/modal/player/admin/practice flow has desktop/mobile evidence.
- [ ] Old storage/IDB/SW fixtures survive upgrade and rollback.
- [ ] Production D1 row/invariant queries and R2 object samples match before/after.
- [ ] Cutover verification excludes/normalizes ephemeral presence/views and reconciles durable live writes from a consistent snapshot boundary/audit interval.
- [ ] OAuth/Drive/Range/download/presence/jobs pass production-safe smoke.
- [ ] Rollback command/route/cron order tested with no manual data undo.
- [ ] Legacy deletion waits through telemetry-based stabilization/support gate, not elapsed calendar time alone.
- [ ] Package scripts and tests no longer reference deleted HTML/JS/SW/static copier.

## Dependency Map

All feature phases + PWA + staging/jobs → release candidate → human approval → web route cutover → cron cutover → monitoring → stabilization → cleanup.

## Implementation Steps

1. Resolve all product gates; rerun whole plan consistency and accepted red-team actions.
2. Execute automated/full Browser/device/accessibility/visual/performance/security matrix.
3. Capture a consistent data boundary; separate ephemeral tables and reconcile durable live writes instead of demanding impossible whole-DB equality.
4. Promote the exact staging-approved version with jobs disabled; verify version/config/asset digests and pretraffic smoke limitations.
5. Record route owner, run exact attach operation for `quangtu.vn`, verify core journeys and inverse rollback command.
6. Disable old cron, enable jobs, verify one run; monitor error/auth/media/PWA metrics.
7. Trigger rollback drill or rollback immediately if threshold breached.
8. After telemetry-based support/stabilization gate, replace legacy package checks/tests, remove legacy UI, update docs/CI and retain rollback-compatible artifact.

## Test Scenario Matrix

| Priority | Scenario | Release gate |
|---|---|---|
| Critical | auth/API/data/media/Drive | zero contract/data mismatch |
| Critical | v37 PWA upgrade + rollback | no blank/stale/data loss |
| Critical | D1/R2 before/after normalized invariants | expected durable deltas reconciled; ephemeral writes excluded |
| Critical | route and cron rollback | rehearsed, time-bounded |
| High | 390/430/1440 + iOS/Android/Desktop | full feature/visual parity |
| High | 4G/offline/large PDF/audio/ZIP | graceful/bounded behavior |
| Medium | a11y/performance/bundle/observability | agreed thresholds pass |

## Todo

- [ ] Product decisions and plan validation complete.
- [ ] Full automated/browser/device matrix signed.
- [ ] Data/media/PWA/rollback evidence signed.
- [ ] Production cutover explicitly approved and executed.
- [ ] Stabilization complete before legacy deletion.

## Success Criteria

- `quangtu.vn` runs SvelteKit with all accepted behavior and zero data loss.
- Rollback remains possible without reverse migration during agreed window.
- Jobs run once, old cron off, production monitoring healthy.
- Docs/CI/source reflect one supported SvelteKit runtime after stabilization.

## Risk Assessment / Security

- Big-bang blast radius: release owner follows checklist; no improvised commands.
- SW and auth failures trigger immediate route rollback; data anomalies stop release.
- Regression gate: all suites, production verifier, Browser/device sign-off, data checks and rollback drill.

## Next Steps

- Archive plan only after stabilization, documentation sync and explicit production acceptance.
