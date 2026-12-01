---
phase: 9
title: "Jobs, CI, staging and observability"
status: blocked_external
priority: P1
dependencies: [3, 8]
---

# Phase 9: Jobs, CI, staging and observability

## Overview

Tạo `quangtu-jobs`, tách deploy pipelines, provision staging riêng và thêm monitoring/release gates mà không cho feature branch chạm production.

## Requirements

- `quangtu-web` SvelteKit Worker và `quangtu-jobs` Worker config/deploy độc lập.
- Dedicated `quangtu-staging` R2; staging D1 riêng; Drive chỉ Viewer/read trừ scan test đã kiểm soát.
- OAuth callback `staging.quangtu.vn`; secrets quản lý Cloudflare, không GitHub/log.
- Cron old/new không chạy đồng thời; jobs có `JOBS_ENABLED` kill switch.
- Provision all seven existing secrets on `quangtu-web`; prove old/new Workers validate the same live session cookie. Define policy for in-flight OAuth state during cutover.
- Add a route-free/pretraffic preview mechanism with explicit `APP_ORIGIN`, auth limitations and exact attach/detach ownership commands.
- Upload one immutable Worker version/artifact, record code/config/asset digests, and promote that exact version rather than rebuilding for production.
- Deploy a `LEGACY_JOBS_ENABLED` control to old Worker before cutover so cron can stop without redeploying its live route.

## Architecture

Web owns fetch/static/assets. Jobs imports shared media/presence cleanup services and only binds DB/MEDIA/ENV/JOBS_ENABLED. CI feature branch tests/builds/deploys staging; production requires environment approval và Phase 10 release procedure.

## File Inventory

| Action | Path | Purpose / test impact |
|---|---|---|
| Modify | `wrangler.jsonc` | SvelteKit web local/staging/prod config |
| Create | `workers/jobs/src/index.ts`, `wrangler.jobs.jsonc` | scheduled Worker |
| Modify | `.github/workflows/deploy-cloudflare-worker.yml` | preserve old main deploy until cutover |
| Create | `.github/workflows/deploy-sveltekit-staging.yml` | branch staging gates |
| Create | `scripts/deploy/verify-sveltekit-{staging,production}.js` | health/API/PWA smoke |
| Create | `scripts/deploy/{promote-worker-version,verify-secret-continuity}.js` | immutable promotion + pretraffic proof |
| Create | `tests/jobs/*`, `tests/deployment/*` | cron/deploy contracts |
| Modify after verification | `docs/deployment-guide.md` | actual commands/resources |

## Function / Interface Checklist

- [x] Jobs uses only DB/MEDIA/ENV/JOBS_ENABLED and no OAuth/session secrets.
- [x] Repeated/overlapping cleanup is idempotent; partial R2/D1 failure recorded.
- [x] Staging bucket cannot resolve production canonical writes.
- [x] CI redacts secrets and prevents production deploy from feature branch/fork.
- [x] Production deploy requires manual environment approval and schema prerequisite.
- [x] Logs carry request/event IDs without cookie/token/contact/body leakage.
- [ ] All seven secrets exist on new service without logging values; both Workers accept one test session.
- [x] Old cron can be disabled independently of old custom-domain config.
- [ ] Production candidate digest/version exactly matches staging-approved artifact; local immutable candidate has 268 verified digests.

## Dependency Map

Phase 3 server/auth + Phase 8 final build/PWA → staging deploy; Phase 9 and feature parity block Phase 10. Jobs reuses Phase 2 services.

## Implementation Steps

1. Provision/declare staging domain, R2 bucket, D1/bindings and Google callback; document secrets only by name.
2. Build jobs Worker/kill switch and idempotency/failure tests.
3. Add staging CI: install/check/unit/integration/build/dry-run/deploy/verify/browser smoke.
4. Add web/jobs health and structured error metrics; define alert/rollback thresholds.
5. Rehearse jobs disabled→pretraffic version smoke→old cron kill switch off→jobs on; verify route owner and inverse commands.
6. Freeze production workflow changes until Phase 10 approval.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | feature branch CI | staging only, no prod authority |
| Critical | old/new cron overlap attempt | prevented/detected |
| Critical | missing/mismatched secret/session | pretraffic gate fails |
| Critical | staging vs production artifact digest | exact version match |
| Critical | jobs partial D1/R2 failure | idempotent recovery |
| High | OAuth staging round trip | cookie/callback parity |
| High | staging media CRUD/Drive Range | isolated bucket + 206 |
| Medium | logs/errors | actionable, no sensitive data |

## Todo

- [ ] Staging R2/domain/OAuth callback ready; bucket exists, candidate deployment and callback verification remain.
- [x] Jobs Worker and kill switch pass.
- [ ] Staging CI/verify/browser gates pass.
- [x] Observability and release thresholds documented.

## Success Criteria

- A push to rewrite branch safely deploys full staging and never production.
- Web/jobs can be enabled/disabled independently without duplicate cleanup.
- Staging exercises production-like D1/R2/Drive/auth/PWA behavior.

## Risk Assessment / Security

- Current staging shares prod R2; must isolate before any rewrite write test.
- Cron/custom-domain transitions are mutable external actions reserved for Phase 10.
- Gate: CI policy tests + staging verifier + scheduled dry-run/repeat/failure suite.

## Next Steps

- Phase 10 executes exhaustive parity, release approval, cutover and rollback drill.
