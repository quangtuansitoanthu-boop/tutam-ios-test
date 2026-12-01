# Phase 03 — Hoạt động cộng đồng và xếp hạng tu tập

## Files

- admin community service/repository/API
- `src/routes/admin/community/**`
- `src/lib/components/admin/community/**`
- styles and focused tests

## Steps

1. Tổng hợp online theo guest, Google member và internal admin/CTV.
2. Hiển thị bảng hoạt động thời gian thực dùng DTO presence đã sanitize.
3. Tổng hợp practice logs của tài khoản đăng nhập theo active days, streak, log count và totals-by-type.
4. Dựng ranking tuần/tháng/năm; tuyệt đối không trả note riêng tư và không xếp hạng guest.
5. Thêm empty/error/loading states và refresh định kỳ có hủy request an toàn.

## Validation

- Phân loại tài khoản dựa trên identity thật.
- Ranking tie-break ổn định và không cộng chéo đơn vị công phu.
- RBAC admin-only và dữ liệu nhạy cảm không rò rỉ.

## Completion

- [x] Online breakdown phân loại guest, Google và Admin/CTV theo role thật.
- [x] Ranking tuần/tháng/năm dùng SQL aggregate có giới hạn và tie-break ổn định.
- [x] Dữ liệu legacy malformed/overflow không làm API lỗi và không lộ note/identifier.
