---
title: Phân loại secret theo môi trường chạy
status: completed
priority: P1
created: '2026-08-28T10:06:00+07:00'
source: user-request
---

# Phân loại secret theo môi trường chạy

## Outcome

Local và `production-remote` dùng được ba giá trị bảo mật nội bộ dành riêng cho
development mà không yêu cầu người phát triển nhập tay. Credential Google chỉ
cần cấu hình khi kiểm tra tính năng tương ứng, còn deploy production tiếp tục
bắt buộc đủ toàn bộ secret thật.

## Constraints

- Không đưa credential Google, production secret hoặc dữ liệu cá nhân vào git.
- Không làm yếu kiểm tra secret khi deploy production.
- Không đổi API, D1/R2 binding, callback OAuth hoặc hành vi xác thực.
- Không chạm các thay đổi trình soạn thảo đang có trong working tree.

## Non-goals

- Không tạo hoặc cài credential Google/Cloudflare thay người vận hành.
- Không deploy, migrate, commit, push hoặc mở PR.
- Không thay đổi cách ký session/OAuth state hay thuật toán rate-limit hash.

## Acceptance criteria

- `production-remote` có mặc định local cho `SESSION_SECRET`,
  `OAUTH_STATE_SECRET`, `RATE_LIMIT_SALT` và không phát cảnh báo bắt buộc cả sáu
  secret khi khởi động.
- Google OAuth pair chỉ phải thêm khi cần đăng nhập; Service Account chỉ phải
  thêm khi dùng luồng Google Drive.
- `production` khai báo bắt buộc đủ sáu secret để Wrangler chặn deploy thiếu cấu
  hình.
- Test deployment, Svelte check và build pass; tài liệu nêu đúng phạm vi từng
  secret.

## Validation

- Focused test đỏ trước sửa: `remote.secrets` vẫn chứa danh sách sáu khóa.
- `npm run test:deployment:sveltekit`: 5 files, 18 tests pass.
- `npm run check:sveltekit`: 0 lỗi, 0 cảnh báo.
- Build với `CLOUDFLARE_ENV=production-remote` và cả sáu biến bị unset: pass,
  không còn cảnh báo thiếu required secret hay vars không kế thừa.
- `git diff --check`: pass; không thay API, DB, OAuth callback hoặc deploy.
