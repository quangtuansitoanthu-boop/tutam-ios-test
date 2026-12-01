# Khôi phục Kinh sách khi dịch vụ phản hồi lỗi

## Kết quả

- Khi kiểm tra, API vẫn trả 95 bản ghi sách hợp lệ; không có bằng chứng dữ liệu đã mất. Một lần kiểm tra qua WebView mất khoảng 5,5 giây.
- Luồng dự phòng cũ chỉ nhận lỗi ở bước gọi fetch, bỏ qua HTTP lỗi, phản hồi HTML và một số lỗi lúc đọc body. Vì vậy Android có thể hiện lỗi toàn trang dù đã có sách trong bộ cài.
- Giữ mã trạng thái HTTP và lỗi timeout khi đọc danh sách. Android có thể dùng sách công khai đóng gói sẵn khi gặp 5xx, 429, lỗi endpoint, HTML, JSON hỏng hoặc timeout; vẫn tôn trọng hủy yêu cầu và lỗi xác thực 401/403.
- Khi dịch vụ lỗi, không khôi phục tùy tiện các PDF đã tải hoặc nội dung nháp. Phân tách tài khoản và quy tắc quyền truy cập vẫn được giữ.
- Giữ danh sách đã nhận được nếu lần làm mới thất bại. Không xóa, đặt lại hay sửa tiến độ đọc.
- Không thêm truy vấn D1. Luồng dự phòng thành công tránh các lần thử lại tự động không cần thiết.

## Kiểm tra

- svelte-check: 0 lỗi, 116 cảnh báo CSS có sẵn.
- 34 unit test liên quan đạt, gồm HTTP 429/500/503, HTML, JSON hỏng, body timeout, hủy yêu cầu và lỗi xác thực.
- Hai luồng UI Android giả lập trong trình duyệt đạt: máy báo online nhưng API lỗi/HTML; vẫn thấy sách và đọc được chương Báo ứng hiện đời tập 7 từ tài nguyên cục bộ.
- 629 tài nguyên Android kiểm tra SHA-256 đạt. Gradle assembleDebug thành công. Cài cập nhật trên emulator thành công.
- Kiểm tra trực tiếp module thực tế trong Android WebView khi navigator.onLine=true: phục hồi 68 sách công khai từ bộ cài cho cả HTTP 503, HTML và body timeout; không truy vấn máy chủ trong các tình huống giả lập này. HTTP 401 vẫn bị từ chối. Kết quả: library-recovery-native.json.

## Bản cài

- output/android/tu-tap-library-fix-20261022.apk
- SHA-256: 808F7EBA0B5D66622B1E4C39E986F082098741C8B6D93BFFFE7BDF14F3F56B10
