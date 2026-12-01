# Phase 02 — Hợp đồng analytics và trang phân tích

## Files

- additive D1 migration
- presence browser/service/repository
- admin analytics service/repository/API
- `src/routes/admin/analytics/**`
- `src/lib/components/admin/analytics/**`
- admin analytics styles and tests

## Steps

1. Mở rộng tracking tối thiểu để tổng hợp pageview/session, nguồn truy cập đã sanitize, thiết bị và khu vực mà không lưu raw IP/referrer.
2. Thêm contract admin-only cho KPI và chuỗi thời gian, nguồn, top pages, browser/OS/device và khu vực.
3. Dựng một trang cuộn liên tục theo thứ tự: KPI → chart → nguồn & nội dung → thiết bị & khu vực.
4. Tái sử dụng chart/table/card primitives và warm admin tokens; không thêm dependency.
5. Bổ sung retention cleanup cho aggregate mới.

## Validation

- Dữ liệu seed thực cho kết quả aggregate xác định được.
- Schema chưa có phải degrade thành empty state có giải thích.
- DTO không chứa IP, raw URL/referrer, visitor hash hay session id.

## Completion

- [x] Migration `0014`, heartbeat pageview/session và retention additive hoàn tất.
- [x] API/admin page tổng hợp đủ KPI, nguồn, nội dung, thiết bị và khu vực.
- [x] Missing-schema fallback, DTO privacy, range navigation và chart accessibility pass.
