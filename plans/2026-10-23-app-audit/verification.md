# Rà soát chức năng và giao diện — 23/10/2026

## Phạm vi và cách kiểm

Áp dụng CLAUDE.md, debugging-capacitor, capacitor-testing, capacitor-offline-first và capacitor-security cho các đường lưu dữ liệu/cookie. Chỉ dữ liệu QA cục bộ; giữ nguyên các thay đổi có sẵn. Không deploy, không ghi/migrate production.

- Browser: 9 route công khai × 320/390/1440 px × sáng/tối = 54 ảnh. Không phát hiện tràn ngang hoặc pageerror trong lượt chụp. Đây không phải bằng chứng mọi tương tác đều đúng.
- Android: Pixel 7 emulator, Android 17/WebView 155, package QA riêng. Đã chạy các route, thiền, lần chuỗi, Lễ Phật, onboarding Thanh Tịnh, nhập Chép kinh bằng bàn phím thật, đổi theme, form ngày lễ và nội dung sách đang mở khi offline. Chi tiết: `output/app-audit-20261023/android/report.md`.
- Kiểm thử tự động: unit/API/D1, browser chức năng và core gate. Kết quả cuối cập nhật bên dưới.

## Lỗi đã xác nhận và sửa

1. **Chép kinh bị header che/chặn tap — chuyển ngoài phạm vi theo chỉ đạo người dùng:** backlink top 18 px nhưng header Android cao 108 px; elementFromPoint trả header. Bản sửa padding ban đầu đã qua browser regression ở ba độ rộng. Sau đó phiên khác thay giao diện và ghi đè padding; người dùng xác nhận giữ Chép kinh cho phiên ấy. Không ghi đè giao diện mới, không tính lỗi này là đã sửa trên source mới. Bằng chứng geometry trong báo cáo Android; bỏ ba ca geometry của trang cũ khỏi file regression mới để không áp đặt flow cũ lên công việc phiên khác.
2. **Nhắc nhở báo thành công sai:** service nuốt lỗi localStorage, UI bỏ qua `success: false` của bộ đặt lịch. Service trả trạng thái lưu; UI thông báo lỗi bộ nhớ hoặc phân biệt đã lưu trên máy/chưa đặt lịch, có role alert/status. Giữ bản cũ khi ghi lỗi. Hai unit regression đã thất bại trước sửa; thêm hai browser regression kiểm tra thông báo thật.
3. **Thanh Tịnh gửi POST native thiếu đường Origin phù hợp:** chuyển sang helper native hiện có, giữ CSRF/cookie và chỉ dùng fetch thường khi helper không áp dụng; không replay request native lỗi. Regression cho pledge/sync thất bại trước sửa; thêm ca không gửi trùng khi timeout.
4. **Backend nhánh mobile thiếu API Thanh Tịnh:** route stats trả 404 khi mở Tu tập. Đồng bộ service/routes và hai migration 0032/0033 từ tutam-main hiện có, giữ origin/CSRF/quyền admin. Stats là aggregate công khai có cache; không đọc session riêng cho aggregate này. API regression xác nhận 404 trước sửa và kiểm lại quyền. Hai test D1 kiểm pledge đồng thời không đếm trùng và rollback batch. Chỉ áp dụng DB QA local, không chạy migration cloud.
5. **Dán Word giữ class rác trong trình biên tập quản trị:** browser thật tái hiện `MsoNormal` còn trong nội dung. Loại class Office sau bước nhận dạng heading, giữ class do người soạn đặt và giữ chữ/đậm/nghiêng. Cả đường DOM và regex dùng cùng quy tắc; unit regression thất bại trước sửa. Đã qua 13 unit của bộ dán; suite admin cuối 9/9 pass gồm lưu/đọc lại bài, tiêu đề/danh sách/link/bảng trong chương, CRUD, drawer và dashboard.
6. **Fragment URL lỗi làm router ném URIError:** `/huong-dan#%` tái hiện pageerror `URI malformed` dù handler của trang đã catch. Router giải mã trước handler trang. Guard nhỏ chạy trước router, chỉ bỏ fragment không giải mã được; giữ pathname, query, history.state và fragment hợp lệ. Áp dụng initial URL/hashchange/popstate, không gọi mạng hoặc ghi storage. Browser regression có sẵn đã thất bại trước sửa; thêm unit kiểm URL hợp lệ và history state.

## Kiểm thử cũ và giới hạn

Baseline E2E dừng sau 12 lỗi: 10 pass/212 chưa chạy. Nhiều lỗi do selector CKEditor cũ (editor hiện là contenteditable), kỳ vọng dashboard/danh mục cũ và fixture audio `/assets/audio/tieng-mo.mp3` không còn tồn tại. Đã sửa đường fixture sang tài sản hiện có; không khôi phục editor cũ hoặc đổi sản phẩm để chiều selector cũ.

Lượt mở rộng tạm loại suite `dedicated admin content managers` và ca dashboard dùng heading cũ, để chạy những domain phía sau thay vì dừng ở đầu suite. Sau đó cập nhật selector tiếng Việt/contenteditable, tab lọc hiện có, route thư viện và heading dashboard, chạy riêng suite admin trên DB QA độc lập. Không khôi phục CKEditor hoặc các control cỡ chữ/dãn dòng của editor cũ; test hiện kiểm các thao tác định dạng thực có trong UI.

Fixture audio đổi sang `.m4a` hiện có; accessible name hiện là `Phát album …`. Phép poll server thống kê dùng `cache: no-store` để không nhầm cache HTTP có chủ đích với việc không ghi DB. Các kiểm thử khác còn kỳ vọng layout, modal login hoặc quản trị ở route cũ được ghi là chưa qua; không quy mọi timeout thành lỗi sản phẩm.

Android sau sửa: đã build/sync APK QA riêng, kiểm lỗi quota cài đặt nhắc nhở trên WebView native: alert đúng, giữ dữ liệu cũ, không báo thành công giả. Source hash và giới hạn: `output/app-audit-20261023/android-after/report.md`. Không đăng nhập hoặc POST Thanh Tịnh thật.

Chưa xác minh iOS, điện thoại vật lý, OAuth provider thật, tất cả OEM/giới hạn pin, notification giao đúng giờ hoặc APK phát hành chính thức.

Lượt E2E rộng không xanh: nhiều ca còn vào `/` để tìm thư viện, dùng modal session đã chuyển sang Cá nhân, hoặc mong control/layout đã thay. Một lỗi tải module động trả HTML ở harness local được kiểm lại bằng browser độc lập: route admin mở 200 và có đúng heading; không kết luận là lỗi production. Phép seek bản ghi Thanh Tịnh trên web local chưa đạt vị trí cuối; ca native Blob cùng file đã qua. Chưa xác minh header Range trên web production, không đổi media hoặc tuyên bố web seek đã sửa.

## Kết quả cuối

- Quét sau sửa: 54 ảnh công khai, 0 overflow/0 pageerror/không còn API stats 404. Thêm 16 ảnh quản trị 390 px sáng/tối, 0 overflow/0 pageerror. Đây là snapshot của bản build tại lúc kiểm.
- Lượt core đầu: check 0 errors/113 warnings; build pass; 1.474 tests pass/3 skipped qua đủ 10 suite thành phần.
- Core sau bản sửa Word: `npm test` pass, 1.475 tests pass/3 skipped; check 0 errors/112 warnings; build pass.
- Admin E2E cuối: 9/9 pass. Các lần trước có selector cũ và lỗi cleanup test nhận dialog hai lần; đã sửa harness và chạy lại đủ 9 ca. Log: `.cache/app-audit-admin-final-pass.log`.
- Lượt 76 ca chức năng hiện hành đã chạy tới ca 67; dừng khi nhóm reader cũ tiếp tục đợi endpoint/control không còn. Không tính ca chưa xong là pass. Nhiều mode thiền/lần chuỗi/Lễ Phật/Thanh Tịnh/nghi thức, safe area, theme, cài đặt ngày lễ đã qua; hai ca chọn Kinh strict-match thêm link Chép kinh đã được sửa selector chỉ chọn button. Tracker test được cập nhật default hiện tại là tháng rồi kiểm click Hôm nay/Tuần này.
- **Core cuối sau guard fragment: `npm test` PASS**, 1.485 test pass/3 skipped, check 0 errors/112 warnings, build pass. Số unit tăng thêm có bao gồm thay đổi đồng thời của phiên phụ trách Chép kinh; đây là kết quả toàn checkout lúc chạy, không quy mọi test mới cho audit này. Log `.cache/app-audit-core-complete.log`.
- **Browser regression cuối: 10/10 PASS**, gồm malformed initial/hashchange giữ query và mở FAQ hợp lệ, hai lỗi lưu reminder, category Kinh 360/390 px, startup web/native và tracker với bàn phím/chuyển bộ lọc. Log `.cache/app-audit-final-regressions-pass.log`. Lượt đầu tracker thao tác trước mount ổn định chưa mở dialog; dùng helper settleClient hiện có và chạy lại đủ 10 ca, không đổi app để chiều test.
- **Admin E2E: 9/9 PASS** trên DB QA khác, log `.cache/app-audit-admin-final-pass.log`. Tổng hai lượt xác minh cuối là 19 ca, không phải toàn bộ bộ E2E.
- API bổ sung kiểm guest 401, member 403, admin 200 cho danh sách người tham gia; pass. Không mở rộng quyền hoặc bỏ CSRF/Origin.
- Android reminder quota đã pass trên APK QA như ghi trên. Native POST Thanh Tịnh mới chỉ được kiểm bằng mock transport và API/D1; chưa xác minh bằng tài khoản thật.
- SHA-256 source liên quan sau sửa: `output/app-audit-20261023/final-source-hashes.json`.
- Không deploy, không cloud migration, không sửa tutam-main trong audit này. Đã đóng emulator/CDP/forward và runtime QA; giữ nguyên dữ liệu app chính và các thay đổi có sẵn.

## Tệp triển khai

- `src/app.html`: guard fragment trước router.
- `src/lib/browser/practice-reminder-service.ts`, `src/lib/components/practice/reminder/PracticeReminderCard.svelte`: lưu và phản hồi lỗi trung thực.
- `src/lib/browser/thanh-tinh-client.ts`: transport native, cache 48 giờ giữ nguyên, không retry request native qua fetch thường.
- `src/lib/server/services/thanh-tinh.ts`, `src/lib/server/http/api-handler.ts`, `src/hooks.server.ts`: parity API, quyền và aggregate caching.
- `migrations/0032-thanh-tinh-pledges.sql`, `0033-align-thanh-tinh-stats.sql`: cùng file đã có ở tutam-main, chỉ chạy trên DB local QA trong phiên này.
- `src/lib/components/admin/editor/paste-cleaner.ts`: bỏ class Office sau nhận dạng heading, giữ nội dung/format.
- Regression mới và cập nhật selector/fixture trong `tests/unit`, `tests/api`, `tests/server`, `tests/e2e`.
