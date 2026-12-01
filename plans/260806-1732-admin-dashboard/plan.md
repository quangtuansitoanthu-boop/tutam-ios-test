---
title: Khu vực Quản trị và dashboard vận hành
status: completed
priority: P1
effort: large
branch: detached-worktree
tags: [admin, analytics, sveltekit, d1]
created: 2026-08-06
completed: 2026-08-06
---

# Khu vực Quản trị và dashboard vận hành

## Trạng thái

- Trạng thái: hoàn tất
- Owner: controller session
- Phạm vi: SvelteKit production; legacy rollback giữ nguyên

## Mục tiêu

Tạo khu vực `/admin` có sidebar, top header và main content đồng nhất với website; dashboard dùng dữ liệu D1 thật để hiển thị traffic, tổng quan nội dung/thành viên và visitor đang online.

## Phases

- [x] [Analytics và presence contract](./phase-01-analytics-and-presence-contract.md)
- [x] [Admin shell và dashboard](./phase-02-admin-shell-and-dashboard.md)
- [x] [Regression, docs và Browser](./phase-03-regression-docs-and-browser.md)

## Dependencies

- Root session/RBAC/CSRF contract hiện tại.
- D1 migrations, `active_visitors`, `app_users`, content tables.
- Token/font/theme trong `src/lib/styles/`.

## Acceptance criteria

- `/admin` chỉ mở cho `ctv/admin`; dữ liệu thành viên/online nhạy cảm chỉ Admin thấy.
- Desktop có sidebar + sticky top header; mobile có drawer, không tràn ngang, hit target tối thiểu 44px.
- Dashboard hiển thị traffic hôm nay/tháng/năm, chuỗi 14 ngày, tổng sách/pháp thoại/thành viên và visitor online bằng dữ liệu thật.
- Presence ghi lịch sử theo ngày, path an toàn và metadata trình duyệt mức tối thiểu; không lưu IP hoặc raw session token.
- Điều hướng Sách/Pháp thoại/Tu tập tái sử dụng công cụ hiện có; dark mode, focus và reduced motion vẫn hoạt động.
- Check, build, focused tests và Browser desktop/mobile đều pass.

## Scope boundary

- Không thêm mutation đổi role thành viên hoặc cấu hình hệ thống trong vòng này.
- Không deploy production, không đổi legacy rollback runtime.
- Không thêm chart/UI dependency mới.

## Rollback

- UI/admin API có thể revert độc lập.
- Migration chỉ thêm cột/bảng/index; không xóa hay đổi dữ liệu hiện có.

## Kết quả

- 3/3 phase hoàn tất; review độc lập: GO.
- Check, build, toàn bộ focused/regression suites đã chạy và admin E2E đều pass.
- Browser xác minh desktop/mobile, light/dark, drawer modal, không tràn ngang và console không lỗi.
- Không deploy production; deploy scripts đã buộc chạy migration trước khi publish.
