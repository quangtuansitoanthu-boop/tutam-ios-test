# Cập nhật giao diện, lịch và đọc sách — 22/10/2026

## Kết quả

- Pháp thoại: tìm kiếm chiếm một hàng riêng ở màn hình nhỏ, cao 48px; nhóm làm mới, bộ lọc và Top 10 xuống hàng dưới. Tìm kiếm và tab dùng chung khối sticky, bám theo chiều cao tiêu đề đo bằng ResizeObserver để tránh đè giao diện khi mở bộ lọc hoặc có vùng an toàn Android. Thanh tải sách tiếng Anh chuyển vào nội dung bên dưới tiêu đề, có bố cục và màu đồng bộ. Không thêm API hoặc truy vấn D1.
- Trang chủ: lời chào → lịch → nhắc nhở/ngày lễ cá nhân → trích dẫn. Tăng chữ thông tin hiện diện và căn đều nội dung nhắc nhở.
- Tu tập: tiêu đề căn giữa, nhắc nhở phía trên; Đồng hành tu tập đứng trước Chế độ hành trì, tiêu đề nhóm căn giữa.
- Lịch: ngày vía tra theo khóa ngày âm lịch để chọn đúng nhân vật, không lặp ngày vía ở tháng nhuận. Ngày thường luân phiên 10 ảnh phong cảnh Phật giáo, không dùng ảnh Phật/Bồ Tát. Tự chuyển ngày khi qua nửa đêm hoặc trở lại ứng dụng, không gọi API.
- 10 ảnh nền WebP tổng 930.516 byte, giảm khoảng 97% so với PNG gốc; thêm 9 ảnh ngày vía tổng 496.644 byte. Nguồn và giấy phép lưu tại static/images/calendar/feast-credits.json; ảnh Thích Quảng Đức có ghi công trong lịch.
- Đọc sách: Android sử dụng bộ đọc TextToSpeech native thay cho Web Speech không có trong WebView; chia đoạn, hỗ trợ giọng/tốc độ/dừng/tiếp tục và báo lỗi thiếu giọng. Sách thường chờ tải nội dung chương trước khi đọc; gộp yêu cầu tải chương trùng. PDF lưu đệm văn bản 24 trang. PDF quét ảnh chưa có OCR nên không thể đọc thành tiếng khi không có lớp văn bản.
- Công cụ đọc: chia sẻ nằm cạnh lưu offline, bỏ nút tải về trùng; đóng công cụ không tạo lịch sử giả, Back ưu tiên đóng bảng công cụ/đánh dấu và trả focus về đúng nút.
- Tiến độ đọc lưu cục bộ trước, gộp đồng bộ máy chủ trong 30 giây và flush khi đóng; TTS chạy trên thiết bị, không dùng D1.

## Kiểm tra

- svelte-check: 0 lỗi; 116 cảnh báo CSS đang có trong dự án.
- Unit: 29 tệp, 146 kiểm tra đạt (reader, reading, lunar, native back).
- Reader E2E với backend cục bộ: 6 luồng đạt, gồm đọc sách thường/PDF, công cụ và phục hồi phiên.
- Giao diện/tránh chồng nút: 27 kiểm tra đạt; tìm kiếm Pháp thoại thêm 6 kiểm tra đạt ở 360/390/768px, Việt/Anh, kiểm tra cả sáng/tối và mở bộ lọc.
- Native Android: bộ điều khiển TTS thực tế bắt đầu và hoàn tất cả văn bản sách thường và văn bản PDF, không dùng speechSynthesis của trình duyệt. Bản APK cuối cài cập nhật thành công; ô tìm kiếm đo trên WebView cao 48px, tiêu đề bắt đầu tại y=0.
- Build Android thành công, 609 tài nguyên kiểm tra SHA-256; Gradle assembleDebug thành công.
- Không triển khai backend hoặc thay đổi dữ liệu production. Các vấn đề chức năng còn lại được theo dõi trong functional-audit.md; không coi toàn bộ app đã hết lỗi.

## Bản cài thử

- output/android/tu-tap-ui-20261022.apk
- SHA-256: 3B14C318F91B95FA62F342B51BC56644BCB2E7E6530D0F44BCB648E5A137F02B
- Ảnh kiểm tra Android: talks-search-android.png

## Tinh chỉnh khung nhắc nhở

- Bỏ chuỗi hạt trong khung nhắc nhở trang chủ và Tu tập; chữ căn đều hai bên, sử dụng toàn bộ vùng nội dung.
- Bỏ nền xám và viền bao từng ngày lễ cá nhân trên trang chủ; nền trong suốt, căn thẳng với khung chung, các mục phân cách bằng đường kẻ mảnh.
- Kiểm tra trực quan 360/390px, xác nhận xoá ở cả 3 điểm truy cập và căn đều toàn chiều ngang đều đạt.
- Đồng bộ Capacitor và Gradle assembleDebug hoàn tất; APK trên đã được cập nhật.

## Bảng màu Tu tập sáng hơn

- Đổi 11 màu thẻ sang nền lavender, đào, vàng, ngọc, hồng sen, xanh da trời và các màu đồng hành tương ứng. Dùng chữ đậm màu thay cho chữ trắng để duy trì tương phản trên nền sáng.
- Đồng bộ tiêu đề màn hình thiết lập, danh mục và hộp thoại liên quan theo màu thẻ; giữ màu nhấn riêng cho nút thao tác.
- Kiểm tra 10 tổ hợp độ rộng/chế độ sáng tối và tương phản tối thiểu 4.5:1 đạt; svelte-check 0 lỗi, Gradle assembleDebug thành công.
- Chỉ đổi CSS, không thêm tài nguyên ảnh hay request D1.

## Avatar Google trên lời chào

- Giữ ảnh trong phiên đã lưu khi API làm mới cùng user ID trả avatar trống; không chuyển ảnh giữa tài khoản và không giữ sau đăng xuất. Chấp nhận picture/imageUrl khi avatarUrl rỗng.
- Trạng thái lỗi ảnh gắn với URL và tài khoản, nên ảnh mới có thể hiển thị sau khi ảnh cũ tải lỗi.
- Backend Google OAuth cập nhật ảnh trong cùng truy vấn sửa hồ sơ sẵn có, không thêm endpoint hay polling. Thay đổi backend nằm trong mã nguồn, chưa triển khai production.
- Phiên cũ đã mất cả URL ảnh cần đăng nhập Google lại một lần để nhận URL ảnh; không suy đoán ảnh từ địa chỉ Gmail.
- 7 unit test và 2 E2E Việt/Anh đạt, svelte-check 0 lỗi, mobile build và Gradle đạt. Test ảnh sử dụng dữ liệu giả và chặn URL ảnh Google bằng fixture, không thay đổi tài khoản thật.

## Logo và màn hình khởi động

- Logo mới là sen hồng, cánh vàng và lá xanh ngọc; đồng bộ icon launcher thường/tròn/adaptive ở 5 mật độ, ảnh thương hiệu trong app và icon Google Play. Không thay đổi avatar Google.
- Nền cuối cùng dùng chính ảnh người dùng gửi: codex-clipboard-00c1d648-69a7-44b9-8b78-3748245b8ac6.png. Nén WebP 118.120 byte; lớp kính mờ và chữ được dựng bằng CSS, không sửa nội dung ảnh gốc.
- Biểu trưng sen do Image Gen tạo; nguồn gốc tại thư mục generated_images của Codex, bản dùng trong dự án tại assets/branding/lotus-mark.png. Nền hồ sen tạo ban đầu được thay bằng ảnh người dùng chọn, lưu bản trước trong branding-before.
- Android 12 trở lên có bước splash hệ thống nền đơn sắc và logo; sau đó WebView dùng ảnh nền khi khởi tạo. Màn hình chuyển tiếp tự ẩn sau khi app vẽ xong, không chờ API hay cố tình kéo dài khởi động, có giới hạn an toàn 15 giây. Tôn trọng giảm chuyển động. Nền cửa sổ/WebView cùng tông ngà để giảm nháy trắng.
- 11 ảnh splash native WebP tổng 737.168 byte, giảm 82% so với PNG mới và nhẹ hơn 11 ảnh PNG ban đầu (2.319.132 byte). Không dùng D1, không tải ảnh khởi động từ mạng.
- Tái tạo tài nguyên: node scripts/generate-branding.mjs; script cũ generate-splash-screens.mjs chuyển sang dùng chung nguồn mới. Tài nguyên trước thay đổi được sao lưu trong branding-before.
- QA: 4 E2E đạt (360x800, 390x844, 844x390 và truy cập trình duyệt thông thường); svelte-check 0 lỗi; mobile build và Gradle đạt. Kiểm tra alpha cho splash icon/adaptive icon không có pixel rõ nằm ngoài vòng an toàn. Cài cập nhật và khởi động lạnh trên emulator-5554 thành công, trang chủ hiện và lớp khởi động đã gỡ. Không xoá dữ liệu tài khoản.
- Ảnh xem trước: startup-390.png; ảnh launcher và splash hệ thống: startup-native-0.png, startup-native-1.png.

## Màn hình chờ native và đổi 10 ảnh mỗi lần mở

- Bản trước chỉ có ảnh trong lớp WebView, nên splash hệ thống nền trơn chiếm phần dễ thấy nhất. Bản này dùng StartupActivity nhẹ để vẽ ảnh trước khi khởi tạo WebView/SDK; MainActivity giữ cùng ảnh đến khi giao diện báo sẵn sàng, sau đó chuyển nhẹ. Splash biểu tượng bắt buộc của Android vẫn có thể xuất hiện trước bước ảnh.
- Theo yêu cầu mới, nền chờ luân phiên đúng 10 ảnh DAILY_CALENDAR_ARTWORKS, thay cho ảnh cố định. Đọc trực tiếp assets public/images/calendar, không nhân bản tài nguyên, không gọi mạng hoặc D1. Lượt ảnh lưu trong SharedPreferences, chỉ quay lại ảnh đầu sau 10 lượt; quay màn hình giữ ảnh đang chọn.
- Mở từ icon và đưa app trở lại nền trước đều có xử lý đổi ảnh; chuyển giữa các tab không đổi ảnh. Bootstrap activity không xuất hiện trong Recents và được đóng khi main sẵn sàng, tránh ảnh hưởng Back. Giữ nguyên phiên và màn hình đang dùng.
- Có thời gian chuyển tiếp ảnh tối thiểu 650ms sau màn hình hệ thống và giới hạn bảo vệ 15 giây ở MainActivity; giải phóng view/callback khi đóng.
- Native QA ba lần mở liên tiếp: index 8→9, 9→0, 0→1, tất cả đổi đúng một lượt; MainActivity vẫn là activity đang hoạt động sau khi chuyển. Bằng chứng startup-rotation-native.json và startup-final-sequence.png (ảnh thứ 9 vườn thiền được vẽ trực tiếp trên Android).
- 5 E2E đạt, bao gồm đủ 10 ảnh trước khi lặp và kích thước dọc/ngang; mobile build 614 tài nguyên xác minh SHA-256, Gradle thành công.

## Khôi phục cover Phật Tử Thiên Địa Du Ký

- Hai ảnh bìa đã có trong APK; đường dẫn /api/media/covers/... không được đổi về /covers/... nên yêu cầu ảnh đi nhầm endpoint.
- Chuẩn hóa cả đường dẫn tương đối API và áp dụng lại tại ArticleCard để xử lý dữ liệu cũ trong cache. Giữ thông tin vị trí ảnh #pos và đường dẫn CDN dự phòng đúng; không lặp lại CDN khi ảnh từ xa đã lỗi.
- 6 unit test liên quan đạt, kiểm tra trình duyệt với chế độ native/offline xác nhận ảnh thật quyển 1 và 2 tải hoàn tất từ /covers/ và có naturalWidth > 0. Bằng chứng du-ky-cover-1-fixed.png và du-ky-cover-2-fixed.png.
- Build mobile và Gradle thành công; không thay đổi cơ sở dữ liệu, không thêm request D1.
