---
title: "Chuyển Tu tập sang Cloudflare Worker, D1 và R2"
description: "Chuyển PWA từ Supabase/Vercel sang một Cloudflare Worker dùng Static Assets, D1 và R2, bảo toàn snapshot backup cục bộ."
status: deployed-with-oauth-blocker
priority: P1
branch: "main"
tags: [infra, backend, database, api, auth, critical]
blockedBy: []
blocks: []
created: "2026-07-30T15:54:26.300Z"
createdBy: "ck:plan"
source: skill
---

# Chuyển Tu tập sang Cloudflare Worker, D1 và R2

## Overview

Triển khai kiến trúc đã duyệt trong [báo cáo brainstorm](../reports/260730-2252-cloudflare-migration-brainstorm-report.md). Worker `quangtu-app` phục vụ UI và `/api/*`; D1 `quangtu-db` lưu dữ liệu/auth; bucket R2 `quangtu` lưu media. Không gọi Supabase live. `database.backup.sql` và `storage/` là nguồn duy nhất.

## Phases

| Phase | Name | Status |
|-------|------|--------|
| 1 | [Chốt baseline và bảo vệ backup](./phase-01-ch-t-baseline-v-b-o-v-backup.md) | In progress — chờ baseline commit |
| 2 | [Thiết lập runtime và test harness](./phase-02-thi-t-l-p-runtime-v-test-harness.md) | Completed (local) |
| 3 | [Xây pipeline chuyển đổi và kiểm chứng dữ liệu](./phase-03-x-y-pipeline-chuy-n-i-v-ki-m-ch-ng-d-li-u.md) | Completed (local) |
| 4 | [Xây Worker API auth và R2](./phase-04-x-y-worker-api-auth-v-r2.md) | Completed (local) |
| 5 | [Chuyển frontend PWA khỏi Supabase](./phase-05-chuy-n-frontend-pwa-kh-i-supabase.md) | Completed (local) |
| 6 | [Diễn tập staging và nghiệm thu](./phase-06-di-n-t-p-staging-v-nghi-m-thu.md) | Completed except Google OAuth |
| 7 | [Triển khai production và vận hành](./phase-07-tri-n-khai-production-v-v-n-h-nh.md) | Deployed except Google OAuth |

## Dependencies

- Không có plan khác chặn.
- Cần chốt/commit đợt tổ chức repo đang dang dở trước Phase 2.
- Cần Google OAuth Web client ID/secret để hoàn tất nghiệm thu auth.
- Wrangler phải chọn đúng target account; không ghi account ID vào repo.

## Execution Strategy

Các phase chạy tuần tự vì schema, API, frontend và cutover dùng chung contracts. Phase 1–5 không tạo production service. Phase 6 mới tạo staging resources; Phase 7 mới nối domain production.

## Non-Goals

- Không dùng Pages, Vercel hoặc Supabase live.
- Không redesign UI hoặc thay tính năng.
- Không port Supabase sessions, refresh tokens, realtime/storage internals.
- Không thay Archive.org, Google Fonts, PDF.js hoặc JSZip.

## Global Acceptance

- 569 app rows, 86 identities/users, 84 sync rows, 2 legacy accounts được chuyển theo snapshot.
- 103 R2 objects, tổng 226.096.964 byte, key/size/SHA-256 khớp.
- Không còn request runtime tới Supabase/Vercel.
- Google + legacy login, RBAC, CRUD, sync, PWA và media vượt test matrix.
- Có deterministic verifier, staging evidence và rollback runbook trước cutover.

## References

- [Brainstorm được duyệt](../reports/260730-2252-cloudflare-migration-brainstorm-report.md)
- [Kiến trúc hiện tại](../../docs/system-architecture.md)
- [Cloudflare Workers testing](https://developers.cloudflare.com/workers/testing/)
- [D1 limits](https://developers.cloudflare.com/d1/platform/limits/)
- [R2 public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/)

## Unresolved Questions

- Cần người dùng cung cấp/chọn Google OAuth Web client và đăng ký callback
  `https://quangtu.vn/api/auth/google/callback`.

## Production Execution — 2026-07-31

- đúng Cloudflare account và zone `quangtu.vn` active
- staging/production D1 import được export lại và đối chiếu canonical digest: 0 mismatch
- production migration sealed: 11 bảng, 844 dòng import
- R2 custom domain exact SHA-256: 103 object, 226.096.964 byte
- Worker Custom Domain `quangtu.vn` và R2 `media.quangtu.vn` active
- `r2.dev` disabled; Pages/Vercel/Supabase live không dùng
- 47 tests + check/build pass; staging và production Browser/API smoke pass
- PBKDF2 legacy chốt 60.000 vòng theo quyết định dùng Workers Free
- Google OAuth chưa nghiệm thu do thiếu client credentials/callback

## Red Team Review

### Session — 2026-07-30

**Findings:** 15 (14 accepted, 1 rejected)  
**Severity:** 3 Critical, 11 High, 1 Medium

| # | Finding | Severity | Disposition | Applied To |
|---|---|---|---|---|
| 1 | Snapshot-only không chứa write sau backup | Critical | Reject: user chọn snapshot duy nhất, live unavailable | Phase 1 boundary |
| 2 | Old service worker phục vụ JS Supabase | Critical | Accept | Phase 5–7 |
| 3 | Stored XSS ride cookie session | Critical | Accept | Phase 4–6 |
| 4 | Remote D1 import thiếu sealed run/recovery | High | Accept | Phase 3, 6, 7 |
| 5 | Counts không chứng minh nội dung row | High | Accept | Phase 1, 3 |
| 6 | D1/R2 CRUD split-brain | High | Accept | Phase 4 |
| 7 | D1 rollback không phục hồi R2 | High | Accept | Phase 4, 7 |
| 8 | Staging/prod media URLs khác artifact | High | Accept | Phase 3–7 |
| 9 | OAuth mapping có thể tách UUID/sync | High | Accept | Phase 3, 4, 6 |
| 10 | Baseline 103 objects xung đột write mới | Medium | Accept | Phase 6, 7 |
| 11 | Cookie auth thiếu CSRF/cookie contract | High | Accept | Phase 4, 5 |
| 12 | Client-supplied sync IDs tạo IDOR | High | Accept | Phase 4 |
| 13 | Legacy KDF chưa chốt | High | Accept | Phase 3, 4 |
| 14 | Abuse controls chưa có binding/threshold | High | Accept | Phase 2, 4, 6 |
| 15 | CDN scripts thiếu SRI/CSP gate | High | Accept | Phase 2, 5, 6 |

### Whole-Plan Consistency Sweep

- Files reread: `plan.md` và 7 phase files.
- Decision deltas: snapshot-only, stable media keys, sealed imports, D1/R2 saga, mixed-version PWA, auth/CSRF/identity.
- Stale references reconciled: environment-specific stored media URLs; exact bucket count after writes; generic rate-limit choice.
- Unresolved contradictions: 0.

## Validation Log

### Session 1 — 2026-07-30

**Trigger:** Plan deep sau brainstorm được duyệt  
**Questions reused from discovery:** 7

#### Confirmed Decisions

- Production dùng Worker Static Assets; không Pages.
- Không dùng Vercel.
- Không gọi Supabase live; backup SQL + storage folder là source duy nhất.
- Bảo toàn snapshot: 569 app rows, 86 users/identities, 84 sync rows, 2 legacy accounts, 103 media objects.
- Giữ UI/tính năng, Google login, username/password legacy và external CDNs.
- Domain chính `quangtu.vn`; production media `media.quangtu.vn`.
- Tái sử dụng bucket `quangtu`; người dùng Google chấp nhận đăng nhập lại.

### Verification Results

- Tier: Full.
- Claims checked: 46 representative code/schema/filesystem/platform claims.
- Verified: 44 | Failed: 0 | Unverified: 2.
- Verified evidence includes: 569 public COPY rows; 103 app objects excluding `.DS_Store`; 226.096.964 bytes; current auth/sync/storage/PWA call sites; D1/Worker/R2 documented limits.
- Unverified: Google OAuth client access; `quangtu.vn` zone ownership in target account.
- Both unverified items are explicit Phase 6 blockers, not implementation assumptions.

### Whole-Plan Consistency Sweep

- Files reread: `plan.md` và 7 phase files after red-team propagation.
- Decision deltas checked: 8.
- Reconciled stale references: 5.
- Unresolved contradictions: 0.
