---
title: "SvelteKit full rewrite planning"
date: "2026-07-31 22:56"
severity: "Medium"
component: "QuangTu.vn rewrite plan"
status: "Resolved"
---

# SvelteKit full rewrite planning

## Context

Phiên này chốt hướng viết lại toàn bộ QuangTu.vn sang SvelteKit 5 trên Cloudflare Workers, theo mô hình big-bang release sau khi staging đạt parity. Đây không phải việc triển khai code; đây là pha khóa quyết định kiến trúc và chia phase để tránh tự lừa mình rằng rewrite lớn có thể “đi nhanh rồi sửa sau”.

## What happened

Tôi đã hoàn tất plan 10 phase cho rewrite, kèm red-team sweep và consistency pass trên toàn bộ plan. Kết quả cuối: `ck` strict validation đạt 10 phases, 0 errors; red-team trả về 29 findings và đã nén thành 15 chỉnh sửa được áp dụng vào plan. Các quyết định sản phẩm đã được chốt rõ: `1A`, `2B`, `3A`, `4B`, `5A`, và yêu cầu dùng một master layout ở `src/routes/+layout.svelte`.

## Reflection

Điểm khó không nằm ở viết SvelteKit. Điểm khó là giữ nguyên hợp đồng cũ trong khi thay toàn bộ runtime dưới chân hệ thống: URL công khai, cookie `__Host-`, D1/R2/Drive, PWA, storage, reader modal, Tu Tập, Pháp Thoại, và cron. Nếu không khóa các quyết định này từ đầu, rewrite sẽ biến thành một đống “sắp xếp lại” vô nghĩa. Cái đáng mệt ở đây là phải nói không với vài hướng tiện tay nhưng phá parity.

## Decisions made

- Chọn full rewrite sang SvelteKit trên Cloudflare Workers, không dùng Pages/Vercel.
- Chọn 10 phase, nhưng production chỉ cutover một lần sau staging parity.
- Chấp nhận 15 chỉnh sửa từ red-team để khóa các lỗ hổng lớn trong plan.
- Giữ homepage visibility hiện tại (`2B`), giữ reader modal trên homepage (`4B`).
- Bỏ import Archive mới nhưng vẫn đọc được URL cũ (`3A`).
- Dùng self-host PDF.js/JSZip và font có license; Bookerly chỉ qua `local()` fallback (`5A`).
- Root `+layout.svelte` là master layout, không nhân bản shell ở nested layout.

## Next steps

Không có implementation hay deploy ở phiên này. Bước tiếp theo là bắt đầu Phase 1 theo plan đã chốt: scaffold SvelteKit, khóa compatibility map, tạo storage/sync boundary, rồi mới port dần server và UI. Không có câu hỏi chưa chốt.

