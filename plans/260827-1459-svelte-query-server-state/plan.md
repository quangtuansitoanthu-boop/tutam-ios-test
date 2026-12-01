---
title: Tích hợp Svelte Query cho server state
status: completed
priority: P1
created: '2026-08-27T14:59:00+07:00'
source: user-request
---

# Tích hợp Svelte Query cho server state

## Outcome

Dùng TanStack Svelte Query làm lớp quản lý server state cho catalog nội dung và
CRUD quản trị: cache/dedupe request, trạng thái tải/lỗi nhất quán, mutation và
invalidation/refetch sau thay đổi.

## Constraints

- Giữ SvelteKit `+page.server.ts` cho SSR, auth và dữ liệu ban đầu của admin.
- Giữ nguyên same-origin API, CSRF, RBAC, D1/R2 và response contracts.
- Query không tự chạy trong SSR; dữ liệu server load được đưa vào `initialData`.
- Không chuyển local UI state, reader state, audio offline state hoặc form draft
  sang Svelte Query.

## Non-goals

- Không thay API/schema/database.
- Không thêm persisted query cache hoặc Devtools vào production.
- Không tự commit, push, deploy hoặc tạo PR.

## Phases

1. Thêm provider và cấu hình QueryClient an toàn cho SvelteKit SSR.
2. Chuẩn hóa query keys/options cho article và talk catalogs.
3. Chuyển catalog công khai và inventory admin sang query + initial data.
4. Chuyển save/delete callbacks sang mutation invalidation dùng chung.
5. Chạy focused tests, check/build, E2E CRUD và review kiến trúc/docs.

## Acceptance criteria

- Catalog dùng cache và tự hủy request qua signal của Query.
- Dữ liệu admin SSR hiển thị ngay, không client-fetch trùng lúc hydrate.
- Tạo/sửa/xóa/import/scan invalidates đúng article/talk query family.
- Loading/error/retry hoạt động; auth/CSRF vẫn do lớp hiện tại đảm nhiệm.
- Svelte check, build, unit/component/API và E2E CRUD liên quan đều pass.

## Risks and rollback

- Query key sai có thể để catalog cũ sau mutation; key families và test hồi quy
  phải chứng minh invalidation đúng phạm vi.
- Có thể rollback provider/query adapters và package dependency; không có dữ
  liệu hoặc migration cần hoàn tác.

## Validation

- `npm run test:rewrite:core`: pass check/build và 489 tests.
- E2E `admin-content-managers` + `reader-admin-books`: 22/22 pass; focused
  admin rerun sau user-scoped cache keys: 5/5 pass.
- Browser local: `/`, `/phap-thoai`, `/tu-tap` tải đúng catalog, quay lại trang
  chủ dùng cache không hiện skeleton; guest `/admin` redirect; không có console
  warning/error.
- `npm audit --omit=dev` vẫn báo 4 advisory có sẵn qua SvelteKit/nanoid; package
  TanStack mới không nằm trong dependency path bị báo và không chạy auto-fix
  breaking ngoài phạm vi.
