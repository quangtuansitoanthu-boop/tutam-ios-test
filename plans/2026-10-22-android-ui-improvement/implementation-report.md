# Kết quả cải tiến Android — 22/10/2026

## Giao diện đã triển khai

- Trang chủ theo thứ tự đã xác nhận: lời chào + tài khoản/cài đặt + thống kê → lịch → trích dẫn hay → các phần khác. Đã bỏ thẻ Tiếp nối hành trình và chuyển trích dẫn lên đúng vị trí đó, chỉ hiển thị một lần.
- Lịch chuyển từ nền đen sang trắng ngà, kính mờ và ánh vàng nhẹ; ảnh tôn tượng có cột riêng, nút đổi ảnh nằm ở footer, không có mảng kính/nút đè ảnh.
- Tu tập, Kinh sách và Pháp thoại ở trang chủ đều có sáu ô. Hai nội dung bổ sung sử dụng ID và ảnh bìa có sẵn, không tạo nội dung giả.
- Minh họa hành trì có màu; giữ ảnh tràng hạt đã được chấp nhận.
- Các thẻ Tu tập và Đồng hành dùng chuyển sắc dịu, màu riêng cho từng chức năng. Bảng màu chung nằm trong `src/lib/styles/practice-theme.css`, được dùng lại ở màn chuẩn bị, danh mục, hộp thoại và điều khiển đọc tương ứng.
- Khối kỷ niệm cá nhân: tiêu đề 16px, tên sự kiện 17px, ngày 15px, nội dung 14–15px; tiêu đề xuống dòng, tên trống có nhãn thay thế, nút thêm/xóa có vùng bấm lớn hơn. Không chỉnh dữ liệu kỷ niệm thật để chụp ảnh thử.
- Đã bỏ các thông báo nổi che nội dung; chuyển lời nhắc tài khoản/hướng dẫn xuống luồng trang. Font giao diện được đóng gói để hoạt động ngoại tuyến.

## Lỗi đã sửa và bằng chứng

- Cộng đồng: bỏ tải lại trang cưỡng bức khi mở; gửi cookie ở bước tải dữ liệu; làm mới dữ liệu khởi tạo thay vì giữ danh sách rỗng trong 48 giờ; phục hồi CSRF khi phiên cũ thiếu token thật; báo lỗi tham gia lên giao diện; cập nhật số thành viên một lần sau thành công và giữ trạng thái khi thất bại.
- Kiểm tra chỉ đọc trên WebView Android với đúng API origin: phiên máy chủ hợp lệ, có CSRF; API chiến dịch HTTP 200, đang mở, trả về 7 chiến dịch. Không tham gia/rời chiến dịch bằng tài khoản thật. Kiểm thử giả lập API xác nhận lỗi → thử lại → tham gia thành công, bộ đếm 7 → 8.
- Audio: xử lý lỗi phát media thay vì để promise lỗi không được bắt; tránh đăng ký store sau khi người dùng đã rời màn.
- Ngoại tuyến: không thay phản hồi ghi dữ liệu thất bại bằng dữ liệu đọc đóng gói; giữ nguyên yêu cầu hủy. Cache chỉ giữ nội dung công khai và tuân thủ private/no-store.
- Điều hướng: các hộp thoại dùng chung được đưa vào ngăn xếp Back; hộp thoại lịch cá nhân giữ và trả focus đúng. Sửa Back cho xác nhận, tràng hạt, setup lễ Phật, công phu và danh mục; đo chiều cao header thực tế để không che hàng Quay lại/Thêm bài khi có safe area.
- D1: bỏ tải trùng ở loader; dùng chung cache theo principal, TTL 15 phút cho cộng đồng, không polling/refocus/reconnect/retry tự động; chỉ tải chiến dịch ở form khi cần. Kiểm thử xác nhận mỗi endpoint tải một lần và quay lại màn khi còn cache không tải lại.
- Backend cộng đồng: bỏ JOIN qua cột `practice_sessions.campaign_id` không tồn tại; các ca tiến độ/riêng tư liên quan trên D1 cục bộ đã đạt. Sửa này đang ở source, cần phát hành Worker để có hiệu lực trên máy chủ.
- Đóng gói: đồng bộ tài nguyên không ghi lại file giống hệt; lỗi copy bắt buộc làm build thất bại; kiểm tra SHA-256 sau đồng bộ Android. Build cuối kiểm tra 586 tài nguyên.
- Đã loại bỏ hoạt ảnh thông báo vô hạn. Mẫu đo idle trên cùng giả lập: trước có 1.109 frame trong khoảng 18,7 giây; sau có 0 frame trong khoảng 35,7 giây. Kết quả này chỉ chứng minh bỏ vẽ lại liên tục lúc nghỉ, không chứng minh FPS, mức pin hoặc tốc độ trên máy thật.

## Kiểm tra

| Phạm vi | Kết quả |
|---|---|
| Type/Svelte check | 0 lỗi; 112 cảnh báo CSS/selector cần dọn tiếp |
| Unit trong `tests/unit` | 95 file, 511 bài đạt |
| Đóng gói/deployment | 7 file, 68 bài đạt |
| Luồng giao diện và nút điều khiển | 29 bài đạt; gồm 9 màn Tu tập tại 360px/390px và bốn ca admin với safe area 0/44px |
| Responsive trang chủ | 10 tổ hợp: 360/390/412/768/1440px × sáng/tối; đúng thứ tự, không tràn ngang |
| Ảnh màn chi tiết | 9 màn × sáng/tối; kiểm tra trực quan và màu nhấn |
| Tương phản thẻ Tu tập | Chữ trắng đạt tối thiểu 4,5:1 ở cả hai đầu chuyển sắc |
| Android debug APK | Gradle thành công; cài đè bằng `adb install -r`, giữ dữ liệu |
| Hardware Back trên giả lập | Mở hộp chọn thiền → Back → về hub, không bắt đầu phiên |

Kiểm tra nút dùng hit test tại tâm vùng bấm để phát hiện lớp che, so sánh hình chữ nhật giữa các nút và thử nút quay lại ở các màn phù hợp. Không tính nút được chủ động ẩn trên mobile là nút có thể thao tác.

## Chưa hoàn tất để phát hành chính thức

Bộ `npm run test:unit` rộng hơn, gồm cả component/legacy contracts, hiện còn **14 file lỗi, 26 bài lỗi; 107 file và 690 bài đạt**. Những lỗi này liên quan các đường dẫn server đã bị di chuyển/xóa và các hợp đồng giao diện cũ (home/library/admin/audio/shell). Không bỏ test hoặc khôi phục server cũ để làm xanh giả. Một contract cộng đồng được cập nhật theo cơ chế tải dữ liệu một owner và đã chạy lại đạt.

Đã bắt đầu và tổng hợp đợt rà từng chức năng: [Báo cáo chức năng và đề xuất sửa](./functional-audit.md). Có lỗi mới cần ưu tiên ở schema quản lý thành viên, vòng đời file đã xóa, kỷ niệm cá nhân/đổi tài khoản/đồng bộ và tương thích plugin thông báo. Các lỗi mới này được tách riêng khỏi danh sách sửa giao diện đã hoàn thành.

Chưa đo đủ startup, cuộn dài, background audio, mất mạng/đổi tài khoản và bộ nhớ trên máy Android thật. Trace Perfetto trước đó không ghi đúng chuỗi điều hướng nên không dùng để kết luận nghẽn CPU. Chưa có căn cứ chuyển sang Rust. Thực hiện tiếp theo `stability-performance-plan.md`; chưa cam kết hết mọi lỗi và chưa phát hành production.

## Bản xem và APK

- `home-light.png`, `home-dark.png`, `calendar-light.png`, `calendar-dark.png`.
- `practice-modes.png`, `practice-companion.png`, `detail-*-light.png`, `detail-*-dark.png`.
- `personal-reminders-light.png`, `personal-reminders-dark.png`: dữ liệu giả lập, gồm tên dài và sự kiện chưa đặt tên.
- APK debug cuối: `output/android/tu-tap-ui-20261022.apk`.

Tệp XML/screenshot Android có dữ liệu tài khoản và log thô được giữ trong vùng `output/` bị Git bỏ qua. Không thay đổi membership, nhật ký hoặc tài khoản thật trong quá trình QA.
