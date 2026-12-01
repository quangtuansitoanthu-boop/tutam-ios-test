---
title: Quản trị chuyên biệt Pháp thoại và Tu tập
description: >-
  Đưa quản lý Pháp thoại và Tu tập vào admin shell bằng inventory pages tái sử
  dụng editor và API hiện có.
status: completed
priority: P1
branch: detached-worktree
tags:
  - feature
  - frontend
  - admin
  - sveltekit
blockedBy: []
blocks: []
created: '2026-08-06T11:46:53.579Z'
createdBy: 'ck:plan'
source: skill
---

# Quản trị chuyên biệt Pháp thoại và Tu tập

## Overview

Tạo `/admin/phap-thoai` và `/admin/tu-tap` như hai bề mặt quản lý chính thức. Public routes vẫn hoạt động và giữ inline authoring để tương thích; admin routes dùng lại `AudioAdminEditor`, `AudioAdminPanel`, `ArticleAdminModal` và API/RBAC hiện tại.

## Phases

| Phase | Name | Status |
|-------|------|--------|
| 1 | [Shared data and route contracts](./phase-01-shared-data-and-route-contracts.md) | Completed |
| 2 | [Admin inventory pages](./phase-02-admin-inventory-pages.md) | Completed |
| 3 | [Regression docs and Browser](./phase-03-regression-docs-and-browser.md) | Completed |

## Dependencies

- Baseline admin shell đã hoàn tất tại `../260806-1732-admin-dashboard/`.
- Baseline editor/API tại `../260803-0800-admin-workflow-parity/` và `../260731-1649-google-drive-album-scanner/`.
- Không bị chặn bởi plan đang mở; không đổi D1 schema, endpoint hay capability. Resource reads được mở rộng tương thích ngược bằng `offset` để tải đủ inventory.

## Acceptance criteria

- CTV/Admin mở được hai route mới trong admin shell; guest/user bị redirect bởi layout hiện tại.
- Pháp thoại hiển thị cả album không có track, tìm kiếm/lọc visibility/source, thống kê và mở đúng editor; Drive/delete vẫn Admin-only.
- Tu tập chỉ hiển thị `KINH PHẬT`/`CÁC NGHI THỨC`, hỗ trợ tìm kiếm/lọc category/status/sort, tạo đúng category mặc định và sửa/xóa theo RBAC.
- Sidebar, topbar, dashboard CTA và contextual public links trỏ đúng; không còn external marker cho hai mục admin.
- Public `/phap-thoai` và `/tu-tap` giữ luồng đọc/nghe và inline authoring hiện tại.
- Responsive, light/dark, keyboard/focus và empty/error states đạt contract admin hiện hữu.
- Check, build, focused unit/component/E2E và Browser desktop/mobile pass.

## Scope boundary

- Không thêm migration, endpoint hoặc capability RBAC; chỉ thêm query `offset` có giới hạn vào resource reads hiện hữu.
- Không quản trị cấu hình mõ/tràng hạt/thiền, không upload MP3 trực tiếp, không bulk mutation.
- Không bỏ inline editor khỏi public pages trong vòng này.
