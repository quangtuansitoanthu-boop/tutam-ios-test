# Triển khai Chép kinh — 23/10/2026

## Hành vi

- Mục Chép kinh trong Tu tập, route `/tu-tap/chep-kinh`; Địa Tạng → Diệu Pháp
  Liên Hoa → Thủ Lăng Nghiêm. Dùng đúng ba nguồn trong plan, 13/28/10 phẩm/quyển.
- Chép theo đoạn, chặn paste/drop/copy bản mẫu trong giao diện; hỗ trợ composition
  tiếng Việt, sửa/xóa/undo. Rà sai/thiếu/thừa tại máy và chọn lỗi để tới vị trí đó.
- Input thay đổi được lưu local ngay qua hàng ghi tuần tự. Android/iOS dùng
  Filesystem 7.1.9 `Directory.Data`, hai slot JSON kèm checksum; web dùng IndexedDB.
  Không lưu credentials trong kho chép kinh. Không bổ sung SQLite cho dữ liệu file.
- Chỉ bấm Lưu lên hệ thống mới ghi server, cho phép phẩm đang dở. Không timer,
  background sync, reconnect sync, auto-save on exit hoặc retry ngầm. Mỗi lần lưu
  chỉ bao gồm phẩm/quyển hiện tại. Bản không đổi không gửi lại.
- Bắt buộc app user và kiểm tra owner/session/origin/CSRF trên server. Guest được
  chép local; đăng nhập không tự gửi bản guest hoặc trộn tài khoản. Có thao tác nhận
  bản guest chủ động; chỉ bấm lưu sau đó mới gửi.
- Banner lần đầu và nhắc thường trực giải thích local/cloud, đăng nhập và mất nháp
  khi xóa dữ liệu/gỡ app. Chỉ ACK server mới báo lưu thành công. Khi gõ tiếp trong
  lúc gửi, phần mới được ghi rõ còn ở local. Rời màn có nhắc bản chưa lưu cloud.
- Có xem/khôi phục bản server theo thao tác người dùng, phân trang 20. CAS chống
  ghi đè; mutation ID bất biến chống retry trùng. Có thể giữ bản local thành lượt
  riêng để không ghi đè bản hệ thống khi xung đột. Không cộng bảng xếp hạng.

## D1 và dữ liệu nguồn

- Migration `0035-scripture-copying.sql`: một bảng, khóa owner/kinh/phẩm/lượt.
  Một phẩm = một row JSON, một câu conditional INSERT/UPDATE RETURNING cho lần lưu
  bình thường; retry/conflict có lookup theo khóa. Không tạo row khi mới chép,
  không ghi summary, event phím hoặc từng đoạn. FK account-delete cascade.
- Server đối chiếu completion với text canonical; không tin cờ hoàn thành client.
  Text mẫu ở bundle, không truy vấn D1 khi rà soát. Không đưa vào sync aggregate cũ.
- Văn bản build bằng `py scripts/books/build-copying-text.py`, giữ nguyên các từ
  hiển thị theo nguồn, kể cả nghi thức trước/sau. Script assert không mất/đảo từ
  khi chia đoạn, version dựa SHA-256. Không tuyên bố đã thẩm định dịch thuật.
- Max JSON text phẩm mẫu đo local: Địa Tạng 30.352 bytes, Pháp Hoa 44.910 bytes,
  Lăng Nghiêm 57.133 bytes. Không phải benchmark production.
- Giới hạn body API 550.000 bytes, texts 500.000 bytes, mỗi block có bound riêng.
  Request giảm không đồng nghĩa chỉ một row tính phí: còn index/auth và retry.

## Bằng chứng kiểm tra

- Test đỏ trước implementation: comparison/workspace và service chưa tồn tại.
- Test riêng logic: 19 unit/service/transport cases; gồm NFC/NFD, sai dấu/dấu câu,
  thiếu/thừa từ và offset, IME input types, 1.000 edits = 0 transport calls,
  retry sau timeout/reopen, stale ACK, account isolation, native transport CSRF,
  real SQLite CAS/idempotency/completion và pagination.
- `npm run test:api -- tests/api/scripture-copying.test.js`: 2 cases đạt trên
  Cloudflare D1 local, kiểm 401/403, partial save, retry và owner isolation.
- `npm test`: exit 0, log `.cache/copying-core-final.log`. Check 0 lỗi; build đạt;
  migration 9 đạt/2 skip, parity 17, unit/component 963 đạt/1 skip, auth 104,
  API 83, server 117, PWA 14, jobs 14, deployment 77, Worker 52. Các nhóm có thể
  trùng phạm vi. 112 warnings Svelte/CSS nằm ở 11 file ngoài chức năng mới.
- Hai E2E chức năng chính đã đạt trong runtime local có D1/seed session riêng;
  chưa dùng đăng nhập Google/Facebook thật. Các lượt kiểm tra cuối/Android được
  ghi bổ sung bên dưới.

### Kiểm tra cuối trên bản QA cách ly

- 4/4 Playwright E2E đạt (59,3 giây): local autosave/reopen, không tự gửi khi
  online/resume, guest được chuyển tới đăng nhập; authenticated partial save +
  unchanged-save không request + explicit restore; 320/390/1440px light/dark;
  guest adoption sau đăng nhập và giữ lượt riêng đều không gửi trước khi bấm lưu.
- Screenshot 6 tổ hợp tại `output/scripture-copying/`; đã xem ảnh 390px sáng/tối.
  Kiểm tự động xác nhận không tràn ngang; kiểm caret/sticky tiếp ở emulator.
- `svelte-check` sau thay đổi cuối: 0 lỗi, 112 warnings có sẵn; log copy QA
  `.cache/copying-final-check.log`. 10 file feature giữa QA và repo gốc có SHA-256
  khớp, evidence repo `.cache/copying-source-hashes.json`.
- E2E dùng port 8789, migration/seed giả riêng, build hiện hành đã được tạo trước;
  bỏ rebuild khi khởi động harness để tránh cold-build vượt startup timeout 120s.
  Không đổi logic feature hoặc giảm kiểm tra API. Log pass được chép về
  `.cache/copying-e2e-pass.log`.
- Browser E2E không khẳng định đã kiểm mất mạng thật: thử `context.setOffline`
  gây lỗi proxy của Wrangler trong một lượt. Kiểm resume bằng event và budget
  request vẫn đạt; kiểm offline native được ghi riêng khi có bằng chứng thiết bị.

### Android native (app QA riêng)

- `npm run build:android` + cap sync đạt; SHA-256 **689** tài nguyên Android đạt.
  `assembleDebug -PqaApplicationIdSuffix=.copyingqa` đạt (285 tasks, khoảng 56s).
  Cài mới package `vn.quangtu.tutam.copyingqa` trên emulator Pixel 7, Android 17,
  WebView Chrome 155; không uninstall/clear data/cài đè package chính.
- Native bridge xác nhận `isNativePlatform=true`, platform android. Gõ khi CDP
  network offline (`navigator.onLine=false`) báo Đã lưu trên máy; `adb run-as`
  xác nhận hai file thật ở `files/scripture-copying/*.0.json` và `*.1.json`.
- Force-stop/relaunch package QA phục hồi đúng text đã commit; sửa tiếp lưu được.
  Guest bấm lưu chuyển `/ca-nhan?tab=account` với nút đăng nhập Google. Quan sát
  không có request `/api/practice/copying` qua WebView khi gõ, online/visibility
  hoặc guest click; không tuyên bố đã capture toàn bộ traffic HTTP native/radio.
- Evidence: `output/scripture-copying/android-offline.json`, `android-restore.json`,
  `android-editor-offline.png`, `android-guest-login.png`. Đây là emulator native,
  không phải mock Filesystem, không phải máy vật lý hoặc đăng nhập OAuth thật.
- 411px không tràn ngang. Khi focus qua CDP, nội dung nhập/caret/nút rà còn thấy;
  reference sticky che một phần label khi cuộn. Chưa xác minh layout với bàn phím
  mềm: native tap gặp notification permission và System UI ANR lặp lại. Ảnh
  `android-keyboard-native.png` là chẩn đoán môi trường, **không phải** bằng chứng
  keyboard pass. Không quy ANR hệ thống thành lỗi của feature và không sửa code
  dựa trên nó. Cần kiểm softkeyboard/Telex/VNI trên thiết bị thật trước release.
- APK thử nghiệm: `output/scripture-copying/tu-tap-copyingqa-debug.apk`; báo cáo và
  build logs ở cùng thư mục. Đã đóng CDP/forward của phiên QA và force-stop app QA.

Một lượt gate ban đầu bị tranh output khi chạy build song song; lượt core tuần tự
sau đó đạt. Một tác vụ tracker khác tiếp tục build trong cùng checkout, làm gián
đoạn các trang cuối của một lượt E2E. Vì vậy kiểm tra cuối dùng bản QA copy có source
giống feature, dependencies vật lý, output riêng và port 8789; không tắt tác vụ khác.
QA chỉ điều chỉnh đường dẫn cache, port local và dereference tài nguyên khi copy.

## Phát hành

Đã migration/deploy production qua guard/backup với migration **0035** (chi tiết bên dưới). Chưa xác minh iOS bằng Xcode trên Windows;
đã khai báo Filesystem pod và privacy manifest FileTimestamp C617.1 trong project.
Giới hạn chặn paste là UI thông thường, không chống tuyệt đối automation hoặc client
bị sửa. Chưa load-test 5.000 client; chưa kiểm chứng bàn phím Telex/VNI trên máy thật.


## Production và tutam-main

Đã phát hành production ngày 23/10/2026, version `dc0ce6f1-26f7-4d58-89bb-dd34c7c3d294`. Migration Chép kinh đã đổi từ số dự kiến 0027 sang **0035** vì production đã có analytics ở 0027 và lịch sử tới 0034. Đã backup/verify trước apply; chỉ tạo bảng mới. Bản web đã được ghép vào tutam-main sau khi production verification thành công. Chi tiết và vị trí backup: `../tutam-main/plans/2026-10-23-scripture-copying/production-release.md` (tính từ thư mục dự án).
