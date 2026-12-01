---
phase: 3
title: "Kiểm thử, tài liệu và xác minh Browser"
status: completed
priority: P1
dependencies: [1, 2]
---

# Phase 3: Kiểm thử, tài liệu và xác minh Browser

## Overview

Chứng minh API invariants, UI table-first, RBAC và luồng Browser trên desktop/mobile; cập nhật tài liệu theo behavior thực tế.

## Requirements

- Tests không dùng fake production data; seed chỉ nằm trong isolated test runtime.
- Cover cả Google/internal account, Admin/CTV/anonymous và self/last-admin paths.
- Regression cho public content pages, existing editors, dashboard stats và admin navigation.
- Browser xác minh trực tiếp bằng plugin Browser như người dùng yêu cầu.

## Related Code Files

- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/tests/api/api-contract.test.js`
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/tests/component/admin-dashboard.test.ts`
- Create/Modify: `/Users/chien/.codex/worktrees/3d16/tutam/tests/component/admin-member-management.test.ts`
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/tests/e2e/admin-dashboard.spec.ts`
- Create/Modify: `/Users/chien/.codex/worktrees/3d16/tutam/tests/e2e/admin-member-management.spec.ts`
- Modify as evidence requires: `/Users/chien/.codex/worktrees/3d16/tutam/tests/e2e/admin-content-managers.spec.ts`
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/docs/api-contract.md`
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/docs/system-architecture.md`
- Modify if present behavior table changes: `/Users/chien/.codex/worktrees/3d16/tutam/docs/codebase-summary.md`

## Implementation Steps

1. Chạy API contract focused tests; thêm assertions về safe DTO, hashing, conflicts, session revocation và final-admin guard.
2. Chạy component/source tests cho route links, titles, role visibility, table-only pages và dialog states.
3. Chạy Svelte check, focused E2E, broader server/unit regression và production build; sửa regression thay vì nới assertion.
4. Cập nhật API/architecture docs sau khi contract thực tế pass.
5. Dùng Browser mở Members, Settings, Books, Talks, Practice và Dashboard ở desktop/mobile; thử create/edit/role/delete an toàn, keyboard, console, overflow, light/dark.
6. Chụp ảnh màn hình Members và các table-first pages để bàn giao cho người dùng.

## Success Criteria

- [x] Focused API/component/E2E pass; Svelte check 0 errors và production build pass.
- [x] Anonymous/CTV không đọc hoặc mutate member API; Admin CRUD hoạt động đúng.
- [x] Self/last-admin invariants và session revocation có bằng chứng test.
- [x] Dashboard giữ thống kê; ba content pages không còn stat sections.
- [x] Browser desktop/mobile không có console error hoặc horizontal overflow.
- [x] Ảnh chụp dùng đường dẫn tuyệt đối và được hiển thị trong bàn giao.
- [x] Docs mô tả đúng endpoints, role matrix và route structure.

## Risk Assessment

- E2E mutation có thể làm hỏng fixture: mỗi test dùng account riêng và teardown/isolated D1.
- Screenshot sai trạng thái: xác minh seeded principal và route trước khi chụp.
- Test quá khớp markup: ưu tiên role/name/behavior thay vì class nội bộ.

## Rollback Notes

- Nếu Browser phát hiện regression editor, giữ table page nhưng khôi phục entry vào editor hiện hữu; không đổi dữ liệu/API.
- Không deploy. Không chạy destructive operation trên production DB.

## Unresolved Questions

- None.
