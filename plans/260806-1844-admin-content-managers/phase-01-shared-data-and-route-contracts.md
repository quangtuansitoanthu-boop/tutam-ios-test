---
phase: 1
title: Shared data and route contracts
status: completed
priority: P1
dependencies: []
effort: medium
---

# Phase 1: Shared data and route contracts

## Overview

Tạo contract loader riêng cho inventory quản trị và route server loads, không làm thay đổi payload/API công khai.

## Requirements

- Admin talk loader giữ album rỗng/broken; public loader tiếp tục loại album không có track.
- Admin practice loader trả `LibraryArticle` đầy đủ nhưng chỉ hai category Tu tập.
- `ArticleAdminModal` nhận default/allowed categories tùy chọn và luôn cho sửa trạng thái.

## Architecture

Tách mapper dùng chung trong `content-catalogs.ts`, thêm hai hàm admin-specific. Route server dùng SvelteKit `fetch`, session/RBAC tiếp tục do `/admin/+layout.server.ts` sở hữu.

## Related Code Files

- Modify: `src/lib/browser/content-catalogs.ts`
- Modify: `src/lib/components/admin/articles/ArticleAdminModal.svelte`
- Create: `src/routes/admin/phap-thoai/+page.server.ts`
- Create: `src/routes/admin/tu-tap/+page.server.ts`

## Implementation Steps

1. Thêm mapping/loader admin cho album và bài Tu tập.
2. Mở rộng article modal bằng props tùy chọn, backward-compatible.
3. Thêm protected server loads; không thêm API/schema.

## Success Criteria

- [x] Public catalog behavior không đổi.
- [x] Album rỗng có mặt trong admin data.
- [x] New practice article bị giới hạn đúng hai category.

## Risk Assessment

Rủi ro chính: vô tình làm public loader hiện album rỗng hoặc modal cho tạo sai category. Giảm thiểu bằng hàm loader tách biệt và focused tests.
