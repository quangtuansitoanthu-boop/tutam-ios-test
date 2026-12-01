# Bỏ màn hoa sen riêng khi khởi động

- Launcher dùng cửa sổ trong suốt, tắt preview và bỏ theme SplashScreen chứa biểu tượng hoa sen. StartupActivity vẽ trực tiếp ảnh phong cảnh từ bộ 10 ảnh WebP đã đóng gói.
- Giữ nền ảnh khi chuyển sang MainActivity; bỏ hiệu ứng chuyển Activity để hạn chế khoảng đen giữa hai màn.
- Không thêm ảnh, tải mạng, API hoặc truy vấn D1. Không thay đổi tài khoản và dữ liệu người dùng.
- Gradle assembleDebug thành công. 11 kiểm tra giao diện đạt, gồm vòng lặp 10 ảnh, bố cục dọc/ngang, tự đóng khi sẵn sàng và tìm kiếm Pháp thoại ở 360/390/768px Việt/Anh.
- Đã cài cập nhật trên emulator Android 17. Chuỗi ảnh startup-direct-sequence.png xác nhận chuyển từ launcher sang ảnh phong cảnh mà không qua màn hoa sen riêng. Lần kiểm tra ghi video sau đó gặp timeout/render chậm trên emulator; chưa xác nhận thời gian khởi động trên thiết bị thật.
- Bản cài: output/android/tu-tap-ui-20261022.apk. SHA-256 đi kèm trong output/android/tu-tap-ui-20261022.sha256.

## Sửa nền khởi động nháy hai lần và banner audio

- Android có plugin StartupScreen chỉ dùng nền native. HTML bỏ lớp #app-startup trước khi tải giao diện, tránh hiển thị thêm nền WebView với ảnh và hiệu ứng riêng.
- Bỏ việc tự bật nền sau mỗi onStart/onStop. Mở từ launcher vẫn chuyển đúng một chỉ số ảnh từ StartupActivity sang MainActivity; quay lại từ hộp thoại hệ thống hay ứng dụng khác không bật nền thêm lần nữa.
- Banner audio nhỏ và thanh phát hỗ trợ vuốt phải để ẩn, kèm chữ hướng dẫn. Audio tiếp tục phát; vào Pháp thoại để hiện lại, hoặc chọn album mới.
- Giữ thao tác cuộn dọc, kéo thanh tua và các nút bấm. Kéo ngắn, vuốt trái hay hủy thao tác không đóng banner.
- Kiểm tra: svelte-check 0 lỗi (116 cảnh báo CSS có sẵn); 6 unit test thao tác vuốt đạt; 6 kiểm tra khởi động đạt. Kiểm tra UI thực tế tại 360/390px xác nhận ẩn cả hai dạng banner, audio tiếp tục chạy và mở lại qua Pháp thoại.
- Tài sản vẫn đóng gói cục bộ, không thêm request D1.
- APK cuối build thành công và cài cập nhật thành công. SHA-256: 160CF1DE36572E8EFA2A862557D20EF03BC5FE9D05562141EF7EEB848E07862D.
- Lần xác minh WebView sau cold-start cuối trên emulator Android 17 bị timeout; log cho thấy Activity hiển thị chậm và tiến trình bị dừng. Chưa xác nhận bằng video rằng bản cuối hết nháy trên thiết bị thật; cần kiểm tra thực tế bằng APK mới. Các kiểm tra một lớp nền và thao tác audio trong trình duyệt đã đạt như ghi trên.

## Kiểm tra lại nháy nền khi khởi động

- Phát hiện StartupActivity dùng taskAffinity rỗng và MainActivity được mở bằng NEW_TASK: hai cửa sổ nằm ở hai task, có thể gây chuyển cảnh thừa khi đóng màn mở đầu.
- Đã bỏ taskAffinity riêng/excludeFromRecents và NEW_TASK; thêm NO_ANIMATION khi bàn giao, tắt transition khi đóng StartupActivity.
- Đóng StartupActivity sau lần vẽ đầu của lớp nền MainActivity, thay vì đóng đúng lúc fade-out.
- assembleDebug đạt; APK đã cài cập nhật. Log cold-start xác nhận StartupActivity và MainActivity cùng task 305, sau đó chỉ còn MainActivity.
- Máy giả lập Android 17 render chậm (StartupActivity ~9.8 giây, MainActivity ~5.1 giây), dịch vụ UWB lỗi lặp và ảnh chụp có lúc đen. Chưa xác nhận hết nháy bằng video hoặc trên thiết bị thật.
- APK cập nhật: output/android/tu-tap-ui-20261022.apk; checksum cùng thư mục.
