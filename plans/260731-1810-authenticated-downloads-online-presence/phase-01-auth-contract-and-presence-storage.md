# Phase 01 — Auth contract and presence storage

**Status:** completed

## Files

- `migrations/0008-active-visitors.sql`
- `src/worker/auth/rbac.js`
- `src/worker/api/presence.js`
- `src/worker/router.js`
- `src/scripts/cloudflare-api-client.js`
- `wrangler.jsonc`
- `tests/worker/*`

## Implementation

1. Thêm capability tải cho mọi phiên hợp lệ và `POST /api/downloads/access`; guest nhận `401 authentication_required`, thành công trả `{ allowed, role }`.
2. Thêm bảng D1 `active_visitors(visitor_id_hash PRIMARY KEY, network_hash, last_seen_at)` và index timestamp/network; chỉ lưu hash định danh trình duyệt và network.
3. Thêm `POST /api/presence` nhận `{ visitorId }`: validate, enforce public origin/rate limit, hash server-side, atomic batch throttle/admission/slot reuse/overflow và trả `{ activeCount, heartbeatIntervalSeconds: 60, activeWindowSeconds: 120 }`.
4. Thêm `PRESENCE_RATE_LIMITER` riêng và kill switch `PRESENCE_ENABLED` trong cả ba môi trường Wrangler.
5. Response dùng `Cache-Control: no-store`; không đưa bảng presence vào generic data API.

## Tests

- Ma trận guest/user/CTV/admin cho quyền tải.
- Presence dedupe, expiry, input/origin/rate-limit và privacy contract.
- Playback public vẫn trả `200/206` cho guest.

## Risks and rollback

- D1 writes tăng theo traffic; client chỉ ping khi visible mỗi 60 giây.
- Theo dõi rows written trong D1 Analytics; tắt `PRESENCE_ENABLED` nếu có nguy cơ chạm quota Free.
- Rollback code trước; bảng presence vô hại và có thể giữ hoặc drop sau.
