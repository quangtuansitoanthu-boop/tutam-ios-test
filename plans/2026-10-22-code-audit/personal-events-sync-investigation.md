# Điều tra đồng bộ ngày lễ cá nhân — 23/10/2026

Người dùng xác nhận Android 1.2.14, bấm Thử lại vẫn không đồng bộ.

## Kết quả xác minh

- Luồng: storage v2 theo tài khoản → hàng đợi personal-events-sync → GET /api/personal-events → CSRF thật → POST qua CapacitorHttp trên native → user_sync_data.sync_metadata trên server.
- Server ràng buộc tài khoản từ session, revision chống ghi đè và cập nhật metadata bằng JSON_SET. Không thay đổi schema, quyền truy cập hoặc dữ liệu production trong lần này.
- Tái hiện được lỗi trên client: sau khi đọc outbox, chờ requireBrowserCsrf; người dùng thêm lịch trong lúc chờ; bản outbox cũ ghi đè thay đổi mới. Test đỏ xác nhận mất mục added-during-refresh.
- Đã sửa bằng cách đọc lại outbox sau khi lấy CSRF và kiểm tra pending/conflict trước khi gửi. Test xanh xác nhận giữ và gửi đầy đủ mục mới.
- Bổ sung lastHttpError chỉ gồm HTTP status và mã lỗi có giới hạn, không lưu token/cookie hoặc thông báo server tùy ý; UI song ngữ hướng dẫn khi hết phiên/CSRF, từ chối quyền hoặc server 5xx. Xóa chẩn đoán khi gửi thành công.

## Kiểm thử

- 54 unit test đạt: outbox, cách ly tài khoản, xung đột, lỗi ghi, native auth/transport, lịch cá nhân và bridge nhắc lịch.
- 6 API integration test của nhóm personal event data safety đạt trên database thử nghiệm; 55 test ngoài nhóm không chạy.
- svelte-check: 0 lỗi, 116 cảnh báo hiện có.
- Log: .cache/personal-sync-red.log, personal-sync-green.log, personal-sync-api.log, personal-sync-check.log.

## Giới hạn và bước còn lại

- Không có thiết bị adb kết nối; GET không xác thực đến cả quangtu.vn và Workers fallback từ Node đều fetch failed. Chưa có HTTP status hoặc log của yêu cầu thất bại trên điện thoại người dùng.
- Chưa thể khẳng định lỗi outbox trên là nguyên nhân duy nhất của triệu chứng bấm Thử lại. Cần thu lỗi GET/POST thực tế và kiểm tra cookie/CSRF của Android, hoặc kiểm tra bằng bản QA có chẩn đoán mới.
- Thay đổi mới chỉ trong mã nguồn; chưa deploy server, rebuild AAB hay cập nhật bản 1.2.14 trên điện thoại. AAB Play Console gốc giữ nguyên.
- Không xóa storage, đăng xuất tài khoản hoặc ghi vào dữ liệu production để thử lỗi.

## Xác minh trực tiếp trên Android và chuẩn bị triển khai

- Kết nối Pixel 7 emulator-5554, đọc WebView qua CDP. Tài khoản đã đăng nhập, có CSRF; outbox giữ 1 ngày lễ.
- GET `/api/personal-events` thực tế trả HTTP 404, mã `not_found`, thông báo “API không tồn tại”. Gọi trực tiếp CapacitorHttp đến cả Workers fallback và quangtu.vn cũng trả 404. Đây là nguyên nhân trực tiếp của lỗi đồng bộ được báo trên Android.
- Sao lưu thư mục dữ liệu riêng của app vào `.cache/personal-sync-device/before.tar` (99.096.064 byte); bản chụp lịch before.json và after.json giữ riêng trong cache.
- `npm run build:android` đạt, Capacitor sync Android đạt, SHA-256 679 tài nguyên đạt. Build assembleDebug đạt; `adb install -r` đạt, không uninstall/clear data. So sánh events trước/sau cập nhật giống hệt. App mới ghi nhận lastHttpError 404/not_found.
- Build web server và dry-run production đạt. Cấu hình secret cả quangtu-web/quangtu-jobs được xác minh; jobs production đang enabled.
- Node CLI ban đầu lỗi chứng chỉ; khắc phục bằng NODE_USE_SYSTEM_CA=1, dùng CA hệ thống, không tắt TLS verification.
- Script preflight gốc gặp vấn đề chạy npx.cmd qua execFile trên Windows. Đã gọi lại cùng hàm kiểm tra với adapter chạy Node trực tiếp vào CLI Wrangler; kiểm tra đạt, không bỏ qua logic kiểm tra.
- Database production đã export và kiểm tra bằng helper backupProductionD1; metadata: `.artifacts/backups/2026-10-23T04-04-33-526Z-lRy7w6/metadata.json`. Không thay đổi dữ liệu production.
- Đang chờ xác nhận triển khai server theo require-production-approval.js; chưa deploy production. Bản Android mới không thể đồng bộ thành công khi server vẫn thiếu endpoint.
- `npm run test:core` hoàn tất exit 0: check/build, migration, parity, unit/component (889 đạt, 1 bỏ qua), auth, API, server, PWA, jobs, deployment, worker đều đạt. Không chạy E2E đầy đủ trong lượt này.

## Hoàn tất production sau xác nhận của người dùng

- Người dùng đã đồng ý triển khai server. Deploy quangtu-web thành công; bật lại workers_dev trong env.production để giữ remote mặc định Android. Bản production cuối: `7eab9736-8422-44ee-bb13-207f45e6874b`, phục vụ quangtu.vn và quangtu-web.quangtu-ansitoanthu.workers.dev.
- Không chạy migration hoặc xóa dữ liệu. Không đổi secrets. Sao lưu D1 và app vẫn được giữ.
- Máy ảo gặp DNS transient; mở lại tiến trình app (không clear data), sau đó đồng bộ tự chạy thành công.
- GET qua native HTTP trả 200 với nguyên lịch “gio”, revision 1. Local record `pending=false`, `status=synced`, events và base khớp. Evidence riêng: `.cache/personal-sync-device/production-verification.json`.
