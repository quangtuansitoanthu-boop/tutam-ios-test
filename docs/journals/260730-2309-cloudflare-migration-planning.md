---
date: 2026-07-30
session: cloudflare-migration-planning
---

# Journal: 2026-07-30 — Lập kế hoạch migration Cloudflare

## Context

Hoàn tất brainstorm và plan chuyển Tu tập cùng Quang Từ từ Supabase/Vercel sang Cloudflare Worker, D1 và R2. Nguồn duy nhất là `supabase/database.backup.sql` và `supabase/storage/`; không gọi Supabase live.

## What Happened

- Khảo sát runtime, 8 bảng ứng dụng, auth identities và 103 media objects.
- Chọn Worker Static Assets thay Pages.
- Chốt `quangtu.vn`, D1 và bucket R2 `quangtu`; UI/tính năng giữ nguyên.
- Viết brainstorm report và plan 7 phase.
- Red-team 15 findings; chấp nhận 14, bác 1 finding trái quyết định snapshot-only.
- Bổ sung sealed D1 import, per-row digest, stable media keys, D1/R2 saga, CSRF, OAuth mapping, mixed-version PWA và rollback.
- Chưa tạo Cloudflare Worker, D1, Pages, domain binding hoặc thay đổi R2.

## Reflection

Đây không phải đổi hosting đơn giản. Supabase đang cung cấp REST, auth, storage và trust boundary. Migration chỉ an toàn khi converter/verifier, auth server-side và PWA cutover được thiết kế cùng nhau.

## Decisions Made

| Decision | Rationale | Impact |
|---|---|---|
| Worker + Static Assets | Một deploy cho UI/API, bindings đầy đủ | Không tạo Pages |
| Snapshot-only | Supabase live bị limit và được user yêu cầu skip | Không có final live delta |
| D1 + R2 | Phù hợp dữ liệu/objects hiện tại | Cần converter và cross-store saga |
| Server-side auth/RBAC | Mô hình client trust hiện tại không an toàn | Google users đăng nhập lại một lần |
| Staging trước production | Không có Supabase fallback | Resource creation chỉ bắt đầu ở Phase 6 |

## Next Steps

- Hoàn tất baseline/backup guard.
- Dựng local runtime và test harness.
- Xây deterministic migration/verifier.
- Xác nhận Google OAuth client và ownership zone trước staging.

## Unresolved Questions

- Tái sử dụng hay tạo mới Google OAuth client.
- Xác nhận `quangtu.vn` thuộc đúng Cloudflare account.
