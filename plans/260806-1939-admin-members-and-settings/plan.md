---
title: 'Quản trị thành viên, cài đặt và danh sách nội dung tối giản'
description: >-
  Bổ sung CRUD thành viên an toàn, trang trạng thái hệ thống và chuẩn hóa các
  trang quản lý nội dung về giao diện bảng.
status: completed
priority: P1
branch: detached-worktree
tags:
  - feature
  - frontend
  - backend
  - api
  - auth
blockedBy: []
blocks: []
created: '2026-08-06'
createdBy: 'ck:plan'
source: skill
---

# Quản trị thành viên, cài đặt và danh sách nội dung tối giản

## Overview

Tạo `/admin/members` cho tài khoản Google và nội bộ; Admin có thể thêm tài khoản nội bộ, sửa, đổi vai trò, đặt lại mật khẩu và xoá với các hàng rào chống mất quyền quản trị. Tạo `/admin/settings` chỉ đọc. Đồng thời chuyển Sách, Pháp thoại và Tu tập về giao diện bảng; toàn bộ thống kê vẫn thuộc Bảng điều khiển.

## Phases

| Phase | Name | Status |
|-------|------|--------|
| 1 | [Dịch vụ và API thành viên an toàn](./phase-01-secure-member-service-and-api.md) | Completed |
| 2 | [Trang Thành viên, Cài đặt và bảng nội dung](./phase-02-admin-members-settings-routes-and-table-first-uis.md) | Completed |
| 3 | [Kiểm thử, tài liệu và xác minh Browser](./phase-03-tests-docs-and-browser-verification.md) | Completed |

## Dependencies

- Baseline shell/dashboard: `../260806-1732-admin-dashboard/` (completed).
- Baseline Pháp thoại/Tu tập: `../260806-1844-admin-content-managers/` (completed).
- Schema `app_users`, `legacy_accounts`, `auth_sessions`; không cần migration mới.
- Không phụ thuộc plan đang mở; không deploy hoặc commit trong phạm vi này.

## Acceptance criteria

- Chỉ Admin truy cập API và hai route mới; CTV tiếp tục chỉ quản trị nội dung.
- Bảng Thành viên gộp hai loại tài khoản, không lộ hash/salt/provider subject.
- Thêm tài khoản nội bộ; sửa/đổi quyền/đặt lại mật khẩu/xoá đúng theo loại tài khoản.
- Không thể tự xoá, tự hạ quyền hoặc xoá/hạ quyền Admin cuối cùng; phiên liên quan bị thu hồi sau thay đổi nhạy cảm.
- Sách, Pháp thoại, Tu tập chỉ còn header/toolbar gọn và bảng responsive; trình biên tập/công cụ phụ chỉ xuất hiện khi người dùng yêu cầu.
- Cài đặt hiển thị trạng thái hệ thống bằng dữ liệu thật, không cho sửa secrets/biến môi trường.
- Focus, keyboard, mobile, light/dark, empty/error/loading states và noindex hoạt động.
- Focused tests, Svelte check, build và Browser desktop/mobile pass.

## Scope boundary

- Không tạo thủ công tài khoản Google chưa có identity; Google user xuất hiện sau lần OAuth đầu tiên.
- Không thêm role mới, permission builder, bulk action, audit-log schema hoặc writable system settings.
- Không thay đổi public content routes hoặc contract OAuth hiện tại.

## Rollback

- UI/routes/API mới có thể revert độc lập; không có migration dữ liệu.
- Thay đổi layout quản lý nội dung giữ nguyên endpoint/editor hiện tại, nên rollback không làm mất dữ liệu.

## Unresolved questions

- None.
