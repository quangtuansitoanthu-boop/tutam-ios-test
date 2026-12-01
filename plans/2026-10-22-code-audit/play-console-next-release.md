# Việc cần xử lý ở lần phát hành Android tiếp theo

Ghi nhận ngày 23/10/2026 theo yêu cầu người dùng.

## Cảnh báo thiếu tệp gỡ rối của Play Console

- Bản 1.2.14 (versionCode 17) có cảnh báo không có tệp deobfuscation liên kết với AAB.
- Cấu hình hiện tại trong `android/app/build.gradle`: `minifyEnabled false`; không tạo mapping R8/ProGuard. Cảnh báo này không chặn phát hành hiện tại.
- Người dùng yêu cầu lưu lại để xử lý trong lần sau; chưa thay đổi cấu hình hoặc đóng gói lại bản 17.

### Kế hoạch trước lần đóng gói tiếp theo

1. Rà soát quy tắc R8/ProGuard và yêu cầu giữ lớp của Capacitor, các plugin, thành phần được gọi qua reflection và receiver thông báo.
2. Thử bật tối ưu/làm rối trên bản release thử nghiệm. Không bật chỉ để xóa cảnh báo nếu chưa kiểm chứng tính ổn định.
3. Kiểm thử trên bản release đã tối ưu: khởi động, đăng nhập, đồng bộ, nâng cấp giữ nguyên dữ liệu và lịch đã lưu, thông báo dài hạn và khôi phục sau reboot, phát âm thanh cùng các plugin native.
4. Kiểm tra mapping được tạo và được nhúng vào AAB; xác minh bundle và chữ ký. Lưu mapping tương ứng chính xác với từng versionCode để phân tích crash/ANR.
5. Nếu có lỗi tương thích, khắc phục và kiểm thử lại trước khi phát hành; giữ cấu hình ổn định hiện có nếu chưa đạt.

Tài liệu: https://support.google.com/googleplay/android-developer/answer/9848633

## Định dạng ghi chú phát hành

## Tiến độ xử lý R8 ngày 23/10/2026

- Đã thêm cờ thử nghiệm `-PenableReleaseR8=true`; mặc định vẫn tắt đến khi hoàn tất QA trên thiết bị.
- Dùng `proguard-android-optimize.txt` cho bản thử và giữ annotation bridge Capacitor cùng thông tin dòng mã cho stack trace. Không bật resource shrinking ở bước này.
- 7 kiểm tra cấu hình R8/bảo mật Android đạt. Build R8 `:app:bundleRelease` thành công trong 59 giây; bundletool 1.18.3 validate thành công.
- Xác minh AAB có `BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map` (10.405.550 byte); mapping giữ tên DurableRemindersPlugin, ReaderSpeechPlugin và CapacitorPlugin.
- Bản thử và mapping lưu tại `output/r8-qa-1.2.14/`. Đây là bản QA, dùng lại versionCode 17, không phải bản cập nhật để tải lên Play Console.
- SHA-256 bản Play Console gốc không đổi: `484291B5A6DEAD5DA39374E2A2A11F84234C49532A3143A9861A8ADD3E652F70`.
- Chưa xác minh runtime R8: adb không có thiết bị kết nối tại thời điểm thực hiện. Cần kiểm tra đăng nhập, bridge/plugin, âm thanh, thông báo/reboot và nâng cấp giữ dữ liệu trước khi bật R8 mặc định hoặc tạo AAB phát hành mới. Build đạt không thay thế các bước QA này.

### Ghi chú phát hành song ngữ

- Giữ cả tiếng Việt và tiếng Anh: `<vi>...</vi>` và `<en-US>...</en-US>`.
- Không dùng `vi-VN` trong ô ghi chú của ứng dụng này (Play Console đã báo không hỗ trợ).
- Thay toàn bộ nội dung ô khi dán để tránh lồng thẻ hoặc lỗi “thẻ mở bị lặp”.
