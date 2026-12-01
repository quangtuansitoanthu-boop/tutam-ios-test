# Phase 01 — Điều hướng và dashboard gọn

## Files

- `src/lib/components/admin/layout/AdminSidebar.svelte`
- `src/lib/components/admin/layout/AdminShell.svelte`
- `src/lib/components/admin/layout/AdminNavIcon.svelte`
- `src/lib/components/admin/dashboard/AdminDashboard.svelte`
- `src/lib/styles/admin-dashboard.css`
- focused component/E2E tests

## Steps

1. Thêm hai mục admin-only cho analytics và community trong nhóm `Tổng quan`.
2. Giữ `/admin` là Bảng điều khiển và làm dashboard thành bề mặt tóm tắt: KPI, mini trend, inventory, community/system preview và deep links.
3. Chuyển online table đầy đủ sang community; dashboard chỉ giữ số online và preview ngắn.
4. Bảo toàn drawer/focus trap/scroll lock và CTV redirect.

## Validation

- Sidebar active state và topbar title đúng cả ba route.
- Dashboard không lặp các bảng chuyên sâu.
- Component tests và mobile drawer E2E pass.

## Completion

- [x] Ba route tổng quan và active state đúng theo RBAC.
- [x] Dashboard gọn, không lặp bảng analytics/community đầy đủ.
- [x] Drawer mobile, focus handoff và E2E đã xác minh.
