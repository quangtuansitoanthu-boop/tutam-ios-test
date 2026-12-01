---
phase: 3
title: Regression docs and Browser
status: completed
priority: P1
dependencies:
  - 2
effort: medium
---

# Phase 3: Regression docs and Browser

## Overview

Khóa routes/RBAC/UI bằng focused tests, review blast radius, đồng bộ docs và xác minh Browser.

## Requirements

- Test admin/CTV navigation, filtering, empty album recovery, default practice category và editor handoff.
- Chạy Svelte check/build cùng regression suites chạm catalog/admin/session.
- Browser desktop/mobile, light/dark; console sạch.

## Related Code Files

- Modify: `tests/component/admin-dashboard.test.ts`
- Create/Modify: `tests/e2e/admin-content-managers.spec.ts`
- Modify: docs architecture/codebase/design/API khi contract user-visible đổi.

## Implementation Steps

1. Thêm component/source contract và E2E hành vi thực.
2. Chạy focused tests, check/build, broader regression.
3. Code review side effects trên public catalogs/RBAC/editor.
4. Browser verify desktop/mobile; cập nhật docs/plan/report/journal.

## Success Criteria

- [x] Tất cả acceptance criteria có bằng chứng test hoặc Browser.
- [x] Không thêm endpoint/schema/env/capability; `offset` là mở rộng tương thích ngược cho resource reads.
- [x] Review độc lập GO, không blocker.

## Risk Assessment

Local Wrangler runtime có thể va cổng hoặc fixture; dùng runner hiện hữu, dừng runtime sau Browser và ghi rõ mọi giới hạn môi trường.
