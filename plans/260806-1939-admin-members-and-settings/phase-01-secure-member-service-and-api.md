---
phase: 1
title: Dịch vụ và API thành viên an toàn
status: completed
priority: P1
dependencies: []
---

# Phase 1: Dịch vụ và API thành viên an toàn

## Overview

Tạo contract quản trị thành viên thống nhất trên `app_users` và `legacy_accounts`, dùng RBAC/CSRF/error envelope hiện hữu và không thay đổi schema.

## Requirements

- `GET /api/admin/members`: danh sách hợp nhất, sắp xếp ổn định, chỉ trả DTO an toàn.
- `POST /api/admin/members`: tạo tài khoản nội bộ `{ username, password, role }`, role chỉ `ctv|admin`.
- `PATCH /api/admin/members/:kind/:id`: `kind=google|internal`; Google cho sửa `displayName,email,role`, nội bộ cho sửa `username,role` và password mới tùy chọn.
- `DELETE /api/admin/members/:kind/:id`: xoá đúng principal; auth identities/sessions được xử lý theo foreign key hoặc thu hồi rõ ràng.
- Mutations bắt buộc same-origin + CSRF; unique conflict trả `409` với thông báo tiếng Việt.
- Không tự xoá/hạ quyền; không xoá/hạ quyền Admin cuối cùng tính trên cả hai bảng; thu hồi session sau role/password mutation.

## Architecture

`api-handler.ts` xác thực capability và mutation guard, sau đó gọi service. Service whitelist payload, chuẩn hóa username/email, hash PBKDF2 bằng pepper hiện hữu, thực hiện guarded SQL và map DTO. Kiểm tra Admin cuối cùng phải nằm trong cùng guarded mutation/batch để hai request đồng thời không vượt qua bằng kiểm tra rời rạc.

## Related Code Files

- Create: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/server/services/admin-members.ts` — DTO, validation và CRUD hai account stores.
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/server/auth/legacy.ts` — helper tạo PBKDF2 metadata tương thích login.
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/server/auth/rbac.ts` — capability `members:manage` Admin-only.
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/server/http/api-handler.ts` — routes, methods, CSRF và response status.
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/tests/api/api-contract.test.js` — contract, authorization và invariants.

## Implementation Steps

1. Viết tests API cho anonymous/CTV denial, safe list DTO, create/update/delete, duplicate conflicts và method contracts.
2. Thêm `hashLegacyPassword` dùng PBKDF2-SHA256, salt ngẫu nhiên, 60.000 iterations và `LEGACY_PASSWORD_PEPPER`.
3. Tạo service với discriminated member DTO (`kind`, `id`, identity fields, role, timestamps) và field whitelist theo loại tài khoản.
4. Dùng guarded SQL cho self/last-admin invariants; xác minh affected rows trước khi trả success.
5. Thu hồi session theo `user_id` hoặc `legacy_account_id` sau đổi role/password; deletion dựa trên cascade nhưng vẫn kiểm tra kết quả.
6. Gắn routes vào dispatcher, dùng `members:manage`, `enforceSameOriginMutation`, `readJson`, `apiError`/`ServerInputError` hiện hữu.

## Success Criteria

- [x] API chỉ Admin truy cập; method sai trả 405.
- [x] Password lưu đúng định dạng và đăng nhập được bằng verifier hiện tại.
- [x] Response không chứa `password_*`, token, issuer hoặc provider subject.
- [x] Self-delete/self-demotion và last-admin mutation bị từ chối nhất quán.
- [x] Role/password changes làm session mục tiêu mất hiệu lực ngay.
- [x] Không có migration hoặc breaking change với login/OAuth hiện tại.

## Risk Assessment

- Race ở last-admin: tránh count-then-write rời rạc; dùng predicate/batch có tính nguyên tử và test hai account stores.
- Tự khoá phiên hiện tại: cấm self-demotion/delete; cho phép sửa tên/email nhưng không thu hồi phiên nếu không cần.
- D1 error khác nhau: map unique constraint có kiểm soát, không trả raw SQL error.

## Security Considerations

- Password plaintext chỉ tồn tại trong request; không log hoặc trả về.
- Validation giới hạn độ dài/body size; normalize username NFKC; email trim/lowercase để khớp unique index.
- Quyền luôn kiểm tra ở server, không dựa vào sidebar/UI.
