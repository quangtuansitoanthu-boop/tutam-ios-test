---
phase: 2
title: Admin inventory pages
status: completed
priority: P1
dependencies:
  - 1
effort: large
---

# Phase 2: Admin inventory pages

## Overview

Xây hai inventory page đồng nhất admin dashboard, reuse modal/editor hiện hữu và cập nhật điều hướng.

## Requirements

- Header rõ title/context/public-page action; summary strip; toolbar search/filter/sort.
- Inventory table/card responsive, actions theo role, loading/error/empty/refresh states.
- Không nhân bản form hoặc mutation logic.

## Architecture

Mỗi domain có manager component sở hữu filter state và refresh. Pháp thoại nhúng `AudioAdminPanel`; Tu tập mở `ArticleAdminModal`. Cả hai dùng chung stylesheet admin-content-management để giữ layout/tokens đồng nhất.

## Related Code Files

- Create: `src/lib/components/admin/talks/AdminTalkManager.svelte`
- Create: `src/lib/components/admin/practice/AdminPracticeManager.svelte`
- Create: `src/lib/styles/admin-content-management.css`
- Create: `src/routes/admin/phap-thoai/+page.svelte`
- Create: `src/routes/admin/tu-tap/+page.svelte`
- Modify: `src/lib/components/admin/layout/AdminSidebar.svelte`
- Modify: `src/lib/components/admin/layout/AdminShell.svelte`
- Modify: `src/lib/components/admin/dashboard/AdminDashboard.svelte`

## Implementation Steps

1. Xây talk inventory + source/visibility/health filters và editor handoff.
2. Xây practice inventory + category/status/sort và create/edit handoff.
3. Cập nhật sidebar/topbar/dashboard links; giữ public contextual links trong page header.
4. Hoàn thiện mobile/table layout, focus, reduced motion và dark mode.

## Success Criteria

- [x] Hai routes nằm hoàn toàn trong admin shell và có active navigation.
- [x] CTV không thấy delete/Drive; Admin thấy đúng capabilities.
- [x] Không có horizontal overflow ở 390px và 768px.

## Risk Assessment

Rủi ro z-index/focus do editor modal lồng dưới admin shell; reuse modal đang có và Browser kiểm tra trực tiếp. Mutation refresh phải abort-safe để không ghi state sau destroy.
