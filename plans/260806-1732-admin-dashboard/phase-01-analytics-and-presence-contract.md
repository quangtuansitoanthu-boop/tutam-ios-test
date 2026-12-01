# Phase 01 — Analytics và presence contract

## Context

`active_visitors` hiện chỉ có visitor hash, network hash và `last_seen_at`; dashboard cần traffic history và metadata online mà không làm yếu privacy/security boundary.

## Files

- `migrations/0013-admin-dashboard-analytics.sql`
- `src/lib/browser/presence.ts`
- `src/lib/server/http/api-handler.ts`
- `src/lib/server/repositories/presence-repository.ts`
- `src/lib/server/services/presence.ts`
- New admin dashboard repository/service modules
- Focused API/server tests

## Steps

- [x] Thêm additive schema cho metadata active visitor và daily unique visitor history.
- [x] Gửi pathname đã chuẩn hóa trong heartbeat; derive browser/device từ User-Agent server-side.
- [x] Ghi principal metadata từ trusted session, không từ request body.
- [x] Thêm `GET /api/admin/dashboard`, admin-only, trả DTO đã giới hạn.
- [x] Test RBAC, aggregation, privacy fields và missing-table fallback.

## Validation

- Traffic period counts dùng unique visitor hash, timezone `Asia/Ho_Chi_Minh` ổn định tại storage boundary.
- Online window giữ nguyên 120s; heartbeat interval giữ nguyên 60s.
- Không log hoặc trả network hash/visitor hash/session token.
