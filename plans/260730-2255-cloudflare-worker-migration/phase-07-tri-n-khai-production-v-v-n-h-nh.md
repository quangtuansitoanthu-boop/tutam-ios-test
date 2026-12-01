---
phase: 7
title: "Triển khai production và vận hành"
status: deployed-with-google-oauth-exception
priority: P1
dependencies: [6]
effort: "1-2 ngày + theo dõi"
---

# Phase 7: Triển khai production và vận hành

> Thực thi 2026-07-31: `quangtu.vn` và `media.quangtu.vn` live, D1 sealed,
> R2 exact verification pass, `r2.dev` disabled. Google OAuth còn thiếu
> credentials/callback.

## Overview

Tạo production D1/Worker, import artifact đã nghiệm thu, nối `quangtu.vn` và `media.quangtu.vn`, kiểm chứng sau cutover và thiết lập vận hành/rollback. Không có Supabase fallback.

## Context Links

- Plan: [plan.md](./plan.md)
- Staging runbook: `/Users/chien/Desktop/tutam/docs/staging-rehearsal-runbook.md`
- [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)
- [R2 pricing](https://developers.cloudflare.com/r2/pricing/)

## Requirements

- Chỉ dùng đúng Worker artifact/migrations đã pass staging.
- Tạo `quangtu-app`, `quangtu-db`; bind bucket `quangtu`; không Pages.
- `quangtu.vn` là Worker custom domain; `www` redirect về apex.
- `media.quangtu.vn` là R2 custom domain; tắt `r2.dev`.
- Production OAuth callback và secrets được cấu hình ngoài repo.
- Có pre-cutover D1 bookmark/export, Worker version ID và R2 manifest.
- Rollback không được xóa hoặc ghi đè dữ liệu production mới một cách mù quáng.
- Stable object keys là immutable; delete dùng tombstone + tối thiểu 30 ngày retention.
- Baseline 103-object verification tách khỏi post-cutover operation/delta ledger.

## Architecture

`quangtu.vn -> Worker static/API -> D1/R2`; `media.quangtu.vn -> public R2 custom domain/cache`; observability và runbook bao quanh cutover.

## File Inventory

| Action | File | Test impact |
|---|---|---|
| Modify | `/Users/chien/Desktop/tutam/wrangler.jsonc` | Production bindings/routes |
| Create | `/Users/chien/Desktop/tutam/scripts/deploy/deploy-production.js` | Guarded cutover |
| Create | `/Users/chien/Desktop/tutam/scripts/deploy/verify-production.js` | Post-cutover gate |
| Create | `/Users/chien/Desktop/tutam/docs/cloudflare-deployment-guide.md` | Operator guide |
| Create | `/Users/chien/Desktop/tutam/docs/cloudflare-rollback-runbook.md` | Recovery contract |
| Modify | `/Users/chien/Desktop/tutam/docs/system-architecture.md` | New architecture |
| Modify | `/Users/chien/Desktop/tutam/docs/codebase-summary.md` | New modules/commands |
| Modify | `/Users/chien/Desktop/tutam/docs/project-roadmap.md` | Migration status |
| Generate | `/Users/chien/Desktop/tutam/.migration-work/production-acceptance.json` | Untracked evidence |

## Interface Checklist

- [ ] Guarded `deploy production` command requires staging acceptance artifact.
- [ ] Production D1 creation/migration/import/verify.
- [ ] Worker deploy/version capture and custom domain attach.
- [x] R2 custom domain/cache/CORS policy and `r2.dev` disabled.
- [ ] Google production callback and secret readiness.
- [ ] DNS/redirect/TLS/headers validation.
- [ ] Health, logs, usage metrics and alert thresholds.
- [ ] Worker rollback and D1 Time Travel procedures.
- [ ] D1 delta export rule before any destructive rollback.
- [ ] R2 operation/delta ledger and retained-object reconciliation.

## Implementation Steps

1. Obtain explicit go/no-go after reviewing staging acceptance.
2. Re-hash local source and compare Phase 1 manifest; abort on drift.
3. Create fresh production D1 candidate, import under run ID, verify per-PK roots and seal; only then deploy Worker binding. On interruption delete/recreate the unbound candidate.
4. Confirm immutable R2 baseline matches 103-object manifest; reconcile test/new-object ledger separately.
5. Deploy immutable Worker artifact; configure production secrets and Google callback.
6. Attach `media.quangtu.vn` to R2, configure caching/CORS, disable `r2.dev`; verify every referenced object.
7. Attach `quangtu.vn` to Worker and configure `www`/legacy redirects.
8. Run read-only production smoke first. Any write/upload smoke uses tracked `_acceptance/<run-id>/` records/keys and explicit cleanup ledger.
9. Monitor Worker errors, D1 rows read/written, auth failures, R2 operations and HTTP status.
10. Keep source backup immutable; schedule D1 export and R2 operation-ledger retention beyond Time Travel.
11. Remove staging resources only in a later explicitly approved cleanup, never as part of cutover.
12. Update docs only with verified production facts.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | Pre-cutover source/target verifier | Exact pass |
| Critical | Apex/API/media/TLS | Correct origin and valid HTTPS |
| Critical | Google + legacy auth/RBAC | All production flows pass |
| Critical | CRUD/sync/upload/PDF/private talk | No regression/data leak |
| Critical | Old Supabase/Vercel network calls | Zero |
| High | `www`, clean URLs, legacy URLs | Correct permanent redirects |
| High | PWA old-cache upgrade | New app/API loads safely |
| Critical | Old SW without prompt acceptance | New runtime path loads; zero Supabase request |
| High | Worker version rollback drill | Known version restored |
| High | D1 restore decision drill | Bookmark/export/delta procedure understood |
| High | D1 rollback with media changes | Retained immutable R2 objects reconcile before reopen |
| Medium | Usage limits | Dashboards/thresholds documented |

## Success Criteria

- [ ] `quangtu.vn` chạy bằng Worker; không có Pages/Vercel/Supabase runtime.
- [x] `media.quangtu.vn` trả đủ object với cache/MIME/CORS đúng.
- [ ] Production acceptance report pass toàn bộ critical/high gates.
- [ ] Auth, roles, CRUD, sync, PWA và offline behavior giữ nguyên.
- [ ] Rollback runbook có version/bookmark/manifest thực tế.
- [ ] Baseline and post-cutover R2 deltas are reported separately.
- [ ] Docs phản ánh đúng kiến trúc production.

## Dependency Map

Chỉ bắt đầu sau Phase 6 và human go/no-go. Không có phase implementation nào sau cutover; cleanup staging là task riêng cần phê duyệt.

## Risk Assessment

| Risk | Mitigation |
|---|---|
| DNS/service-worker cache kéo dài sự cố | New runtime path, takeover worker, old-cache test, rollback Worker version |
| Không có Supabase fallback | Full staging gate, immutable backup, D1 Time Travel/export |
| Rollback làm mất write/media mới | Export D1 delta; R2 immutable retention + operation ledger; prefer code rollback |
| Free-tier limit gây outage mới | Monitor daily API/D1/R2 usage; upgrade based on measured threshold |
| Public bucket exposes non-media | Bucket allowlist audit; không lưu backup/private artifacts |
