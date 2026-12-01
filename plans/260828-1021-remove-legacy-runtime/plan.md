---
title: Xóa legacy rollback runtime và chuẩn hóa npm commands
status: completed
priority: P1
created: '2026-08-28T10:21:00+07:00'
source: user-request
---

# Xóa legacy rollback runtime và chuẩn hóa npm commands

## Outcome

Repository chỉ còn SvelteKit web runtime và jobs Worker đang chạy production.
Các npm command mặc định trực tiếp sở hữu SvelteKit, không còn hậu tố
`:sveltekit`/`:rewrite` hay đường build/deploy `quangtu-app` rollback.

## Constraints

- Không deploy, migrate, commit, push hoặc thay đổi D1/R2.
- Giữ nguyên SvelteKit production behavior, jobs ownership và URL redirects cho
  liên kết `.html` cũ.
- Giữ các module `src/worker/*` đang được SvelteKit import; chỉ xóa entrypoint và
  runtime-only code không còn consumer production.
- Bảo toàn các thay đổi editor/secret đang có trong working tree.

## Non-goals

- Không xóa compatibility redirect hoặc cache-upgrade cleanup cần cho người dùng
  đã cài PWA trước đây.
- Không đổi API, schema, OAuth, media hay jobs schedule.
- Không xóa Cloudflare Worker `quangtu-app` từ xa; yêu cầu này chỉ xóa code và
  tooling trong repository.

## Phases

1. Khóa command contract mới bằng deployment tests.
2. Xóa config, entrypoint, static build, rollback/cutover tooling và test chỉ
   phục vụ legacy runtime; chuyển guide content sang ownership SvelteKit.
3. Chuẩn hóa `dev/build/preview/check/test`, target test names, CI và deploy
   callers.
4. Cập nhật README/docs hiện hành; giữ plans/journals lịch sử nguyên trạng.
5. Chạy focused tests, full core gate, build, Svelte check và diff review.

## Acceptance criteria

- Không còn npm script `*:sveltekit`, `test:rewrite*`, `dev:legacy`,
  `build:rollback` hoặc `deploy:legacy:rollback`.
- `npm run dev`, `build`, `preview`, `check`, `test`, `test:core`,
  `test:release` là command chính rõ nghĩa.
- Không còn `wrangler.jsonc`, legacy HTML entry/static service worker,
  `src/worker/index.js`, rollback deploy scripts hoặc test chỉ khóa rollback.
- CI/deploy/E2E dùng command mới và jobs verification không phụ thuộc Worker
  legacy tồn tại.
- Guide page, public assets, legacy URL redirects và PWA upgrade path tiếp tục
  hoạt động.
- Focused suites và `npm run test:core` pass; `git diff --check` sạch.

## Rollback

Khôi phục các file đã xóa và package/docs callers từ Git. Không cần rollback dữ
liệu hoặc Cloudflare vì không có thao tác remote.

## Validation

- `npm run test:core`: pass; Svelte check 0 errors/0 warnings, production build
  pass, 455 tests pass across migration, parity, unit, auth, API, server, PWA,
  jobs, deployment and Worker suites.
- `npm run test:e2e:list`: pass; 250 tests discovered through the normalized
  Playwright command.
- Focused E2E for browser/PWA compatibility and all `.html` redirects: 9/9 pass.
- `git diff --check`: pass.
- Active-code/docs scan finds no caller of deleted runtime/config/scripts. Old
  versioned resource URLs remain only in the PWA cache-cleanup contract.
