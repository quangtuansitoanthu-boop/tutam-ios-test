# Tối ưu vuốt, chạm và máy ít tài nguyên — 22/10/2026

## Đã triển khai

- Android, thiết bị báo RAM không quá 4GB/không quá 4 nhân, hoặc người chọn giảm chuyển động dùng chế độ hiệu ứng nhẹ. Giữ màu và bố cục; giảm blur và hiệu ứng trang trí chạy liên tục. Spinner thể hiện tiến trình thật vẫn hoạt động.
- CSS hiệu năng được nạp ở khung ứng dụng chung. Bỏ ép translateZ trên các thanh cố định: ngoài chi phí layer, transform còn thay đổi vùng neo của hộp thoại fixed bên trong.
- Màn chính Android dùng cửa sổ không trong suốt để giảm ghép lớp nền. Cửa sổ launcher giữ cơ chế hiển thị ảnh khởi động đã có.
- Vuốt banner audio đo kích thước một lần khi bắt đầu, gộp cập nhật theo requestAnimationFrame; không đọc lại layout ở từng pointermove. Giữ cuộn dọc, thanh tua và âm thanh khi ẩn banner.
- Ảnh bìa lazy dùng chung một IntersectionObserver. Cache ảnh đang dùng được giữ; ảnh không còn dùng bị thu hồi blob URL theo giới hạn 24 ảnh hoặc 8MiB dữ liệu blob. Đây là giới hạn cache ảnh nhàn rỗi, không phải giới hạn tổng RAM app. Bản lưu trên thiết bị vẫn dùng cho offline.
- Tìm kiếm tái sử dụng chuỗi đã chuẩn hoá, có giới hạn 256 văn bản ngắn và 32 truy vấn. Không giữ vô hạn các chuỗi dài, không thay đổi kết quả tiếng Việt có/không dấu.
- Thanh tab chỉ preload mã khi chạm, tắt preload dữ liệu. Chạm lại tab hiện tại cuộn về đầu và gửi sự kiện reset thay vì điều hướng lại. Không thêm truy vấn D1.

## Số đo và quyết định

- Benchmark tìm kiếm cùng 190.000 phép đối chiếu: 1.913ms → 256ms, cùng 47.800 kết quả khớp. Đây là benchmark riêng của hàm tìm kiếm, không phải app nhanh hơn 7 lần.
- Đã thử content-visibility trên từng thẻ. Trong trình duyệt giảm tốc CPU 6 lần, p95 khoảng cách khung hình ở lần đo riêng là 33,4ms khi bật và 16,7ms khi tắt. Đã loại bỏ thay đổi này để tránh dựng layout lúc cuộn.
- Bản cuối, kịch bản cuộn 4 giây/68 sách trong trình duyệt giảm tốc CPU 6 lần: p50 16,7ms, p95 16,8ms, 1 khung trên 50ms; không có animation trang trí chạy liên tục ở màn thư viện.
- Android emulator: trước 18 callback khung hình/4 giây, p95 800ms; sau 24 callback, p95 283,4ms. Hai lần khác trạng thái tải và số sách 68/70, chỉ là bằng chứng tham khảo, chưa phải phép A/B chuẩn hay số FPS trên máy thật.
- gfxinfo trên emulator vẫn có tỷ lệ khung trễ cao sau sửa. AVD đang cấu hình 2GB RAM/4 nhân, Android 17; GPU đi qua Android Emulator OpenGL ES Translator trên Radeon 780M. Chưa có bằng chứng để cam kết 60FPS trên mọi thiết bị yếu. Cần đo thêm trên máy thật bằng cùng một luồng và bản build phù hợp.
- Không suy luận rò rỉ bộ nhớ chỉ từ hai snapshot PSS. Giới hạn cache được kiểm tra qua việc thu hồi URL và bảo vệ ảnh vẫn đang hiển thị.

## Kiểm tra

- svelte-check: 0 lỗi, 116 cảnh báo CSS có sẵn.
- 43 unit test liên quan đạt.
- 30 kiểm tra giao diện/điều khiển đạt; sau quyết định bỏ content-visibility, 3 kiểm tra liên quan chạy lại đạt.
- Audio ở 360/390px: ẩn được cả hai dạng banner, âm thanh tiếp tục, trở lại Pháp thoại mở lại được; chế độ hiệu ứng nhẹ không còn animation vô hạn của trình phát.
- Android thực tế: profile efficient, 70 thẻ sách, không có màn báo lỗi, header không blur/transform.
- Đồng bộ 654 tài nguyên Android, Gradle assembleDebug thành công, cài cập nhật thành công. Không triển khai backend, không xóa dữ liệu người dùng.

## Bản cài

- output/android/tu-tap-performance-20261022.apk
- SHA-256: BCF71B1D63CA400B1155A8FE8B261EB1BC4423E7ED14B33F34EAB251F8D0D468

Các tệp performance-*.json, performance-*-gfxinfo.txt, performance-unit.log và performance-*-e2e.log trong thư mục này lưu kết quả đo/kiểm tra.
