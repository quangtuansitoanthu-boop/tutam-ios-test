# Phase 02 — Download guards and polished UI

**Status:** completed

## Files

- `index.html`
- `phap-thoai.html`
- `src/styles/main.css`
- `src/scripts/main-application.js`
- `src/scripts/cloudflare-api-client.js`
- `src/scripts/cloudflare-application-runtime.js`
- `scripts/build-static-assets.js`
- `service-worker.js`
- `tests/build/*`

## Implementation

1. Dùng một helper chung gọi server auth gate trước PDF/EPUB và mọi đường MP3: single, ZIP, offline.
2. Guest nhận thông báo đăng nhập rõ ràng và hành động Google login giữ đúng `returnTo`; CTV/admin legacy vẫn qua gate bằng cookie.
3. Trạng thái button phản ánh guest/auth mà không làm mất khả năng đọc/nghe.
4. Thêm presence chip nhỏ, có green status dot, label trợ năng tĩnh; đặt trong vùng tìm kiếm và giữ hiển thị mobile. Lỗi/disabled thì ẩn, không hiện số 0 giả.
5. Runtime dùng chung cả bốn trang heartbeat ngay khi load/visibility trở lại, sau đó mỗi 60 giây khi document visible; định danh random lưu localStorage. Chỉ `index.html` render chip.
6. Bump PWA cache/version nếu asset thay đổi.

## Tests

- Source/build contract bao phủ đủ 5 thao tác tải và không gate playback/PDF reader.
- Presence chip, interval, visibility và responsive selector tồn tại.
- Browser test guest/auth, desktop/mobile và lỗi mạng.

## Risks and rollback

- Public media vẫn có thể được lưu bằng công cụ kỹ thuật; UI phải không tuyên bố DRM.
- Bảo toàn thay đổi Drive scanner đang chưa commit trong cùng worktree.
