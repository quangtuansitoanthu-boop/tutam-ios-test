# Thông báo Android dài hạn và phục hồi sau reboot

Ngày kiểm tra: 22/10/2026, múi giờ Việt Nam.

## Thay đổi

- Android lưu quy tắc lặp thay vì chỉ gửi trước 45 ngày. Quy tắc bao gồm thời khóa theo thứ trong tuần, vía Phật/Bồ Tát, Thập Trai, Thọ Khang và ngày lễ cá nhân âm/dương lịch, hằng năm/hằng tháng.
- Bộ tính âm lịch native dùng cùng thuật toán UTC+7 như web. Nội dung thông báo được biên dịch từ chính bộ định dạng TypeScript cho mọi dạng tháng đủ/thiếu/nhuận, tránh duy trì hai bảng ngày lễ khác nhau.
- Hai alarm OS phục vụ lần nhắc gần nhất và kiểm tra lại hằng ngày. Receiver chạy không cần Activity, WebView, Internet hoặc mở app; sau mỗi lần gửi sẽ tự tính lần tiếp theo, không còn hạn 45 ngày trên Android.
- Receiver khôi phục khi BOOT_COMPLETED, MY_PACKAGE_REPLACED, TIME_SET và TIMEZONE_CHANGED. Dữ liệu riêng được đọc sau khi người dùng mở khóa máy lần đầu sau reboot, không đưa tên ngày lễ vào vùng lưu trước mở khóa.
- Kế hoạch ghi bằng AtomicFile trong vùng riêng noBackupFilesDir. Không sửa/xóa các bản ghi ngày lễ ở localStorage hay server. Nâng cấp APK và reboot giữ tệp; gỡ app/xóa dữ liệu vẫn theo quy tắc Android bình thường.
- Kiểm tra schema trước khi thay kế hoạch. Lỗi đọc dữ liệu cá nhân/cài đặt không bị diễn giải thành lịch rỗng. Nếu ghi native thất bại, không xóa alarm plugin cũ. Lỗi hủy alarm trong bước chuyển đổi được trả về để retry.
- Chỉ hủy lịch 45 ngày cũ sau khi kế hoạch native được xác nhận. Đổi tài khoản xóa phần nhắc cá nhân; không chạm lịch nguồn của tài khoản cũ. Đã sửa/xóa ngày lễ thì nội dung hiển thị riêng cũ cũng được dọn.
- Lưu khóa lần đã gửi để tránh nhắc trùng khi reboot/đổi giờ. Khi tắt máy/lỡ alarm, chỉ bù các lần trong 24 giờ gần nhất; không dồn thông báo của nhiều tuần. Làm mới app không bỏ qua alarm đang giao trễ.
- Âm thanh/rung có channel theo lựa chọn, nội dung riêng trên màn hình khóa; giữ mức chặn/âm thanh/rung mà người dùng đã chọn ở channel cũ khi chuyển đổi.
- iOS/web giữ luồng riêng; không khẳng định hai nền tảng đó có cơ chế native dài hạn mới.

## Kiểm thử

### Android thực thi trên emulator

6 instrumentation tests đạt, gồm:

1. Đối chiếu 3.636 ngày dương lịch trong 101 năm 2000–2100 với kết quả âm lịch của web.
2. Đối chiếu nội dung và thời gian nhắc âm lịch trên 800 ngày liên tiếp, bao gồm tháng thiếu/nhuận.
3. Tính lễ âm/dương và lặp hằng tháng ở năm 2096, không phụ thuộc cửa sổ 45 ngày.
4. Kế hoạch sai schema không ghi đè bản hợp lệ; xóa nhắc cá nhân không xóa lịch nguồn.
5. Mô phỏng cursor vắng 60 ngày: gửi lần gần nhất hợp lệ, không lặp lại khi tick/refresh.
6. Mô phỏng ghi AtomicFile bị gián đoạn: phục hồi bản trước từ backup.

### Cài đè, reboot và giao thông báo

- Chỉ thao tác package kiểm thử `vn.quangtu.tutam.securityqa`; không gỡ/xóa dữ liệu package chính.
- Lưu một lễ cá nhân QA sau 100 ngày và thời khóa thử 23:16. Cài đè APK bằng `adb install -r`: kế hoạch trước/sau giống nhau, còn 1 lễ cá nhân.
- Reboot emulator thật. Không mở app; màn hình chính vẫn là NexusLauncher. BOOT_COMPLETED tự nạp kế hoạch, cập nhật cursor và đăng ký lại cả alarm gần nhất/watchdog.
- NotificationManager xác nhận thông báo `QA Sau khởi động lại`, ID 1744497073, tag tutam-reminder, channel tutam_reminders_v2_sv, đã hiển thị sau reboot. OS giao muộn trong cửa sổ inexact; không coi đây là bảo đảm đúng phút.
- Sau khi gửi, tệp tự chứa khóa `2026-10-22:daily:qa-reboot:all` và nextAt ngày 23/10/2026 lúc 23:16. Kế hoạch vẫn nguyên vẹn.
- Bấm thông báo mở đúng `/tu-tap`. So sánh dữ liệu localStorage trước cài đè với sau reboot cho ba khóa ngày lễ, cài đặt nhắc và công tắc: giống hoàn toàn.
- Đã khôi phục dữ liệu thử của package QA về bản trước kiểm tra.

### Các kiểm tra khác

- 41 test tập trung thông báo/lịch cá nhân đạt.
- 74 test deployment đạt, bao gồm hồi quy manifest không liệt kê dot-path bị AAPT bỏ khỏi APK.
- `svelte-check`: 0 lỗi, 116 cảnh báo baseline.
- Build mobile Android, assembleDebug/assembleRelease thành công.
- Lượt unit/component toàn bộ: 863 đạt, 2 thất bại trong GuestNoticeBanner contract, 1 bỏ qua. Hai ca cũ yêu cầu text hardcode và banner tại `/tu-tap`, trong khi UI song song đã dùng bản dịch và bỏ banner ở trang này. Không thay đổi UI/test đó trong phạm vi thông báo; không báo toàn bộ suite xanh. Các thay đổi nhỏ sau lượt này đã chạy lại 41 test tập trung.

## Bằng chứng và tái chạy

- `.cache/durable-instrumentation.log`, `.cache/durable-focused-unit.log`, `.cache/durable-deployment.log`, `.cache/durable-final-check.log`.
- `.cache/durable-before-upgrade.json`, `.cache/durable-after-upgrade.json`, `.cache/durable-after-reboot.json`, `.cache/durable-after-delivery.json`, `.cache/durable-reboot-result.json`.
- `.cache/durable-notification-after-reboot.png` và cây UI xác nhận thông báo/bấm mở trang. Không công bố ảnh toàn bộ notification shade vì có thể chứa thông báo khác.
- Tạo fixture bằng `GENERATE_ANDROID_REMINDER_FIXTURES=1` khi chạy test `tests/unit/durable-reminder-fixtures.test.ts`; chép `.cache/durable-reminder-fixtures.json` vào androidTest assets của bản QA. Instrumentation test tự từ chối chạy với package không kết thúc bằng `.securityqa`.
- Khi build/test Android dùng JDK 21. Không cần thêm quyền exact alarm, foreground service hoặc bỏ tối ưu pin.

## Giới hạn

- Alarm inexact chịu độ trễ do Android/Doze/tiết kiệm pin; đã chứng minh nhận sau reboot, chưa chứng minh đúng phút trên mọi hãng máy.
- Force-stop, chặn thông báo, app hibernation hoặc giới hạn chạy nền do người dùng/hãng máy có thể ngăn alarm. Android không cho ứng dụng tự vượt qua các trạng thái đó. Mở lại app sẽ đồng bộ quy tắc; dữ liệu ngày lễ vẫn được giữ.
- Chưa kiểm máy vật lý Samsung/Xiaomi/Oppo, chưa chờ nhiều tuần thực; kết luận dài hạn dựa trên quy tắc không có hạn, đối chiếu lịch tương lai, thử cursor vắng 60 ngày và alarm tự nối sau giao nhận.
- Bản QA chưa phát hành production/store; versionCode vẫn 16, cần chốt source/tăng phiên bản khi phát hành chính thức.

## APK cuối và xác minh đóng gói

- File: `output/security-data-20261022/tu-tap-reminders-durable-1.2.13.apk`, 158.159.658 byte.
- SHA-256: `7477A9D81B00459DF715FEAEA124370B5B1F97D88EB966C37B4281CC0BB3CC40`.
- `apksigner verify --print-certs` thành công; certificate SHA-256 giữ nguyên `210d08cf01e300eefd22d3c254af95ab614c506de6a7bd46d095dd5a438ab5a8`.
- Mở trực tiếp ZIP APK và đối chiếu SHA-256/size từng mục trong manifest: **678/678 tài nguyên đạt**. Manifest không còn liệt kê `.well-known/assetlinks.json`, vì AAPT bỏ dot-path khi đóng gói. Không bỏ sách, âm thanh, video để làm kiểm tra đạt.
- Lượt instrumentation cuối vẫn **6/6 đạt**, log `.cache/durable-instrumentation-final.log`. Tệp debug output trong checkout chung đã bị tác vụ song song dọn/di chuyển nên bước cài lại debug cuối báo thiếu file; instrumentation cuối chạy trên package QA đã cài, cùng mã native đã kiểm reboot. Các sửa JS cuối (đọc strict và báo lỗi hủy lịch) được xác minh bằng test tập trung và build; bản release được sao lưu riêng, xác minh chữ ký và tài nguyên như trên.
