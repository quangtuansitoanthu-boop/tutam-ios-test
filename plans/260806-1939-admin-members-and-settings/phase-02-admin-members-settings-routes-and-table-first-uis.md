---
phase: 2
title: "Trang Thành viên, Cài đặt và bảng nội dung"
status: completed
priority: P1
dependencies: [1]
---

# Phase 2: Trang Thành viên, Cài đặt và bảng nội dung

## Overview

Tạo hai route Admin-only và thống nhất bốn trang quản lý quanh table-first pattern. Form/editor và công cụ nhập/đồng bộ chỉ mở theo thao tác, không chiếm chỗ thường trực.

## Requirements

- `/admin/members`: tìm kiếm/lọc role/type, bảng desktop, row layout mobile, thêm/sửa/xoá/đổi role/đặt lại password bằng dialog có focus management.
- `/admin/settings`: bảng trạng thái analytics/media/presence dựa trên contract dashboard; chỉ đọc và giải thích nơi cấu hình vận hành.
- `/admin/books`, `/admin/phap-thoai`, `/admin/tu-tap`: không có stat cards; giữ thao tác thiết yếu và editor hiện có.
- Dashboard tiếp tục là nơi duy nhất hiển thị số liệu tổng quan.
- Sidebar dùng route thật, shell có title đúng, CTV không thấy/truy cập Members/Settings.

## Architecture

Page server của Members fetch API mới; Settings tái sử dụng system-status từ dashboard endpoint. UI gọi mutation qua `fetchWithSessionRefresh` + `requireBrowserCsrf`, cập nhật state sau server success và thông báo lỗi theo response envelope. `ArticleAdminModal`/audio editor tiếp tục là editor chuẩn, tránh nhân đôi form.

## Related Code Files

- Create: `/Users/chien/.codex/worktrees/3d16/tutam/src/routes/admin/members/+page.server.ts`
- Create: `/Users/chien/.codex/worktrees/3d16/tutam/src/routes/admin/members/+page.svelte`
- Create: `/Users/chien/.codex/worktrees/3d16/tutam/src/routes/admin/settings/+page.server.ts`
- Create: `/Users/chien/.codex/worktrees/3d16/tutam/src/routes/admin/settings/+page.svelte`
- Create: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/members/AdminMemberManager.svelte`
- Create: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/members/AdminMemberDialog.svelte`
- Create: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/settings/AdminSettingsTable.svelte`
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/layout/AdminSidebar.svelte`
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/layout/AdminShell.svelte`
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/books/BookManager.svelte`
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/talks/AdminTalkManager.svelte`
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/practice/AdminPracticeManager.svelte`
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/styles/admin-content-management.css`
- Modify/Create only if needed: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/styles/admin-member-management.css`

## Implementation Steps

1. Chuyển sidebar anchors thành `/admin/members` và `/admin/settings`; thêm title mapping và active state.
2. Tạo Admin-only page loaders; CTV bị redirect về `/admin/books` nhất quán với dashboard.
3. Xây member table + dialog theo loại tài khoản; disable/giải thích các thao tác self-protected; server vẫn là nguồn quyền quyết định.
4. Tạo settings status table từ dữ liệu thật; không render giá trị secret hoặc control giả.
5. Refactor Sách thành bảng với search/filter/actions; mở `ArticleAdminModal` cho create/edit và chỉ mở import JSON khi yêu cầu.
6. Xóa stat blocks khỏi Pháp thoại/Tu tập; giữ toolbar/filter/table; đưa Drive/archive hoặc công cụ phụ vào action mở theo nhu cầu.
7. Loại CSS thống kê không còn dùng; giữ table/mobile pattern và design tokens admin hiện tại.

## Success Criteria

- [x] Admin thao tác CRUD/role/password bằng UI và thấy phản hồi rõ ràng.
- [x] CTV không thấy sidebar item và không tải được page data nhạy cảm.
- [x] Bốn trang quản lý dùng table-first; không có card thống kê ngoài dashboard.
- [x] Create/edit/import/sync hiện hữu không bị mất chức năng, chỉ chuyển thành on-demand UI.
- [x] Dialog trap/restore focus, Escape/close hợp lý; nút nguy hiểm có confirm.
- [x] Mobile không tràn ngang; row action và hit target dùng được; dark/light đồng nhất.

## Risk Assessment

- BookManager đang chứa nhiều chức năng: thay bố cục nhưng tái sử dụng `ArticleAdminModal` và import helpers, không viết lại editor.
- Session mục tiêu bị thu hồi có thể gồm chính người đang quản trị nếu sửa chính mình: UI cảnh báo và server áp invariant theo loại mutation.
- Secondary tools dễ bị “mất”: giữ entry rõ trong toolbar nhưng collapse/dialog mặc định đóng.

## Security Considerations

- Route loader chỉ hỗ trợ UX; API vẫn enforce `members:manage`.
- Không nhúng password hiện tại vào DOM; password mới chỉ tồn tại trong dialog state và reset khi đóng.
- Settings chỉ hiển thị boolean/operational labels, không hiển thị secret names/values chi tiết ngoài contract hiện hữu.
