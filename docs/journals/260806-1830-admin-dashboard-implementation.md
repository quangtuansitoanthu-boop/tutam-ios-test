---
title: Admin dashboard implementation
date: 2026-08-06 18:23
severity: High
component: Admin dashboard / SvelteKit production
status: Resolved
---

# Admin Dashboard Implementation

## Context

Phần admin dashboard được hoàn tất quanh ba mảng: contract analytics/presence trên D1, shell `/admin` responsive cho Admin/CTV, và regression/docs/browser. Phạm vi bị khóa rõ: RBAC phải chặn CTV khỏi dashboard dữ liệu nhạy cảm, còn public presence vẫn phải giữ được hành vi cũ.

## What happened

Chúng ta thêm `migrations/0013-admin-dashboard-analytics.sql`, `GET /api/admin/dashboard`, và luồng presence mới ghi `currentPath` đã normalize cùng metadata trình duyệt mức tối thiểu. Dashboard lấy số liệu thật từ `active_visitors` và `visitor_daily_presence`, hiển thị traffic 14 ngày, số visitor online, và tổng quan nội dung/thành viên.

Shell admin cũng được dựng lại để chạy được trên desktop và mobile: sidebar, top header, drawer, focus trap, scroll lock, và chuyển hướng CTV sang `/admin/books`. Bộ kiểm tra focused tests và Browser desktop/mobile đều đã chạy, và review độc lập cuối cùng kết luận GO. Tôi không ghi nhận production deployed ở đây; bước đó là một quy trình riêng.

## Reflection

Phần khó chịu nhất là đây không còn là “chỉ thêm một trang dashboard”. Một sai sót nhỏ ở RBAC hoặc privacy là đủ làm lộ metadata nhạy cảm, nên mỗi claim phải bám vào test và review. Cũng bực vì migration gate phải được nhắc đi nhắc lại, nhưng chính gate đó ngăn chúng ta đẩy code mới khi D1 chưa sẵn bảng.

## Decisions

- Chọn D1 summary tables thật thay vì fake cache hoặc số liệu dựng sẵn.
- Chặn dashboard bằng `admin:dashboard`; CTV chỉ được vào `/admin/books`.
- Không trả IP, raw session token, hay hash thô trong DTO dashboard/presence.
- Thêm gate `CLOUDFLARE_PRODUCTION_APPROVED=yes npm run migrate:production` trước deploy, để migration fail thì publish dừng luôn.
- Giữ dashboard read-only, không mở mutation role hay config hệ thống trong vòng này.

## Next

- Giữ browser regression cho `/admin` khi các luồng presence/admin thay đổi tiếp.
- Theo dõi backlog cleanup của `visitor_daily_presence` và `active_visitors` sau khi rollout.
- Câu hỏi mở: chưa có; production deploy vẫn phải đi qua quy trình phát hành riêng và không được mặc định là đã xong.
