---
title: Ba trang tổng quan quản trị
status: completed
priority: P1
effort: large
branch: detached-worktree
tags: [admin, analytics, community, sveltekit, d1]
created: 2026-08-07
completed: 2026-08-07
---

# Ba trang tổng quan quản trị

## Quyết định đã duyệt

Nhóm `Tổng quan` trong sidebar gồm đúng ba trang:

1. `/admin` — Bảng điều khiển gọn, chỉ tóm tắt và dẫn sang trang chi tiết.
2. `/admin/analytics` — Phân tích truy cập trên một trang cuộn liên tục, gồm tổng quan, nguồn & nội dung, thiết bị & khu vực.
3. `/admin/community` — Hoạt động cộng đồng, gồm người đang online theo loại tài khoản và bảng xếp hạng tu tập.

## Phases

- [x] [Phase 01 — Điều hướng và dashboard gọn](./phase-01-navigation-and-compact-dashboard.md)
- [x] [Phase 02 — Hợp đồng analytics và trang phân tích](./phase-02-analytics-contract-and-page.md)
- [x] [Phase 03 — Hoạt động cộng đồng và xếp hạng tu tập](./phase-03-community-activity-and-practice-ranking.md)
- [x] [Phase 04 — Regression, tài liệu và Browser](./phase-04-regression-docs-and-browser.md)

## Acceptance criteria

- Sidebar Admin hiển thị đủ `Bảng điều khiển`, `Phân tích truy cập`, `Hoạt động cộng đồng`; CTV vẫn không thấy dữ liệu quản trị nhạy cảm.
- `/admin` giữ số liệu vận hành hiện tại nhưng gọn hơn, không lặp bảng chi tiết của hai trang chuyên sâu.
- `/admin/analytics` hiển thị mọi khối analytics trên cùng một trang và chỉ dùng dữ liệu D1 thật; trạng thái chưa đủ dữ liệu phải được mô tả rõ.
- `/admin/community` phân biệt khách, tài khoản Google và tài khoản quản trị; danh sách online không lộ IP, hash, token hay raw user-agent.
- Bảng xếp hạng ưu tiên số ngày tu tập và streak, không cộng các đơn vị công phu khác loại thành một điểm giả tạo; ghi chú riêng tư không xuất hiện.
- Desktop/mobile, light/dark, focus, reduced motion, RBAC, check/build và focused tests đều pass.

## Scope boundary

- Không triển khai goals/funnels hoặc bản đồ tương tác trong vòng này.
- Không dùng số giả, package chart mới, raw IP, raw referrer URL hoặc session token.
- Không thay đổi quyền viết nội dung, member CRUD hay legacy rollback runtime.
- Khu vực địa lý chỉ dùng metadata tổng hợp Cloudflare sẵn có khi hợp đồng request cung cấp; thiếu dữ liệu phải hiển thị trạng thái trống.

## Data and privacy constraints

- Tái sử dụng `visitor_daily_presence`, `active_visitors`, `user_sync_data`, `auth_identities` và component dashboard hiện có.
- Chỉ bổ sung aggregate/schema tối thiểu khi dữ liệu hiện tại không đủ; migrations additive và có retention cleanup.
- Khách chỉ được tổng hợp ẩn danh. Chỉ tài khoản đăng nhập mới có thể xuất hiện trong bảng xếp hạng tu tập.
- Không trả practice note, visitor hash, network hash hoặc identifier bí mật ra DTO quản trị.

## Rollback

- Routes/components mới có thể gỡ độc lập; `/admin` vẫn dùng contract dashboard hiện tại.
- Migration mới chỉ thêm bảng/index và không phá schema cũ.
- Presence phải tiếp tục degrade an toàn nếu analytics schema mới chưa được áp dụng.
