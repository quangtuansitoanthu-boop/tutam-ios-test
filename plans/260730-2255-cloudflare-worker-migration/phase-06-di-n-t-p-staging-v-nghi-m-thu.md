---
phase: 6
title: "Diễn tập staging và nghiệm thu"
status: completed-with-google-oauth-exception
priority: P1
dependencies: [3, 4, 5]
effort: "2-3 ngày"
---

# Phase 6: Diễn tập staging và nghiệm thu

> Thực thi 2026-07-31: D1/R2/API/Browser pass; Google OAuth chưa thể chạy
> vì workspace không có OAuth Client ID/Secret.

## Overview

Tạo staging trên đúng Cloudflare account, chạy migration/rehearsal từ backup và thu evidence nghiệm thu. Đây là phase đầu tiên được phép tạo Cloudflare resources.

## Context Links

- Plan: [plan.md](./plan.md)
- Brainstorm: [report](../reports/260730-2252-cloudflare-migration-brainstorm-report.md)
- [Worker custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
- [R2 public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/)

## Requirements

- Xác nhận Wrangler đang chọn đúng target account mà không ghi account ID/token.
- Tạo `quangtu-app-staging` và `quangtu-db-staging`; không tạo Pages.
- Tái sử dụng bucket `quangtu`; trước upload phải kiểm tra vẫn không có object ngoài manifest hoặc staging prefix.
- Destructive upload tests chỉ dùng `_staging/<run-id>/`; cleanup và xác minh sau test.
- Secrets nhập bằng Wrangler secret/dashboard, không ghi repo/chat/log.
- Supabase live hoàn toàn không được gọi.
- Chỉ bind staging Worker vào D1 run đã sealed; interrupted import phải recreate target.
- Staging dùng cùng stable object keys; chỉ `MEDIA_PUBLIC_BASE_URL` khác production.

## Architecture

`local verified artifacts -> staging D1/Worker + existing R2 -> staging domains/preview -> automated verifier + E2E -> signed acceptance report`.

## File Inventory

| Action | File | Test impact |
|---|---|---|
| Modify | `/Users/chien/Desktop/tutam/wrangler.jsonc` | Staging binding/domain contract |
| Create | `/Users/chien/Desktop/tutam/scripts/deploy/verify-cloudflare-target.js` | Account/resource guard |
| Create | `/Users/chien/Desktop/tutam/scripts/deploy/deploy-staging.js` | Repeatable deployment |
| Create | `/Users/chien/Desktop/tutam/scripts/deploy/run-staging-acceptance.js` | Full acceptance |
| Create | `/Users/chien/Desktop/tutam/docs/staging-rehearsal-runbook.md` | Operator steps |
| Generate | `/Users/chien/Desktop/tutam/.migration-work/staging-acceptance.json` | Untracked evidence |
| Modify | `/Users/chien/Desktop/tutam/tests/browser/*.spec.js` | Remote staging suite |

## Interface Checklist

- [ ] Target-account guard and expected resource names.
- [ ] Staging Worker/D1 creation is idempotent.
- [ ] Production bucket precondition check.
- [ ] Remote D1 import with prepared/batched values.
- [ ] Migration run ledger/seal and bind guard.
- [ ] R2 upload resume/retry and exact verifier.
- [ ] Staging OAuth callback/secret configuration.
- [ ] Staging cleanup limited to `_staging/<run-id>/`.
- [ ] Evidence report redacts account/user/secret data.

## Implementation Steps

1. Dry-run Wrangler build and print only safe target-account label.
2. Create staging D1/Worker; bind existing R2 without enabling production domain.
3. Configure staging vars/secrets and registered Google callback.
4. Import normalized backup into fresh disposable staging D1 run; verify every PK digest and seal before binding.
5. Upload 103 production media objects to `quangtu`; compare manifest immediately.
6. Use staging media proxy/hostname while resolving the same stable keys; no environment-specific URL persists in D1.
7. Run database/object verifier, API contract tests, browser E2E, PWA/offline and security matrix.
8. Test rollback of a staging Worker version and D1 Time Travel bookmark.
9. Clean staging test prefix; prove immutable 103-object baseline remains exact and reconcile allowed staging deltas separately.
10. Produce acceptance report with every gate and explicit failures.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | Wrong Wrangler account/resource | Stop before mutation |
| Critical | D1 remote verification | All counts/hashes/FKs/JSON pass |
| Critical | R2 remote verification | 103 keys; 226.096.964 bytes; hashes pass |
| Critical | Full auth/RBAC/E2E | All role and ownership gates pass |
| Critical | CSRF/OAuth/IDOR/XSS suite | Exact-origin, UUID mapping, sanitization pass |
| Critical | Supabase network capture | Zero request |
| High | Worker/D1 rollback rehearsal | Documented restore succeeds |
| High | Interrupted R2 import | Safe resume, no duplicate/corrupt object |
| High | Staging cleanup | Only test prefix removed |
| Medium | PWA update from old cache fixture | New backend loads, API not cached |
| High | Rate-limit distributed rehearsal | Documented thresholds return 429 and log safely |

## Success Criteria

- [ ] Staging acceptance report has zero critical/high failures.
- [ ] Remote target equals source manifest.
- [ ] Google OAuth and both legacy accounts pass without exposing credentials.
- [ ] Rollback rehearsal succeeds.
- [ ] Old service worker fixture passes without clicking update prompt.
- [ ] D1 bind guard rejects unsealed migration run.
- [ ] Production domain remains untouched.
- [ ] User reviews staging evidence before Phase 7.

## Dependency Map

Consumes outputs of Phases 3–5. Blocks all production domain/resource operations in Phase 7.

## Risk Assessment

| Risk | Mitigation |
|---|---|
| Wrong Cloudflare account | Preflight guard and exact safe label confirmation |
| Existing bucket unexpectedly non-empty | Stop; never overwrite unknown key |
| Staging test deletes production media | Unique prefix, scoped cleanup, post-clean manifest |
| OAuth callback unavailable | Treat as blocking acceptance failure |
| Staging differs from production | Same Worker artifact/migrations; environment vars only |
