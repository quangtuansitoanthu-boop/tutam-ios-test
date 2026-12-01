# Kế hoạch triển khai Ăn Chay Thanh Tịnh

Cập nhật ngày 12/11/2026. [Spec và danh mục 100 món](../../plans/ke-hoach-an-chay-thanh-tinh.md) · [Ảnh mockup duyệt](../../plans/an-chay-menu-mon.png) · [Chi tiết công thức](../../plans/an-chay-cong-thuc.png).

## Điều kiện bắt đầu

- [x] Người dùng duyệt ảnh giao diện và tên tab Menu món. Dùng ảnh chi tiết công thức để đối chiếu nội dung gia vị. Áp dụng tokens, Back, bàn phím, chữ lớn, vùng chạm 44 px và safe area khi triển khai.
- [ ] Ghi baseline luồng Tu tập, mở route trực tiếp, SSR web, SPA mobile, Back và chính sách offline. Nhật ký tutam-main ngày 12/11 đã được đọc lại, chưa thấy thay đổi phù hợp trong phạm vi đã rà.

## Giai đoạn 1 — Thực đơn và checklist ngoại tuyến

Tab Hôm nay chỉ có nguyên liệu và thực đơn, bỏ nút và checklist đi chợ. Checklist chỉ nằm trong Lịch tuần & Đi chợ. Giao diện kế thừa chế độ sáng/tối của app. Sau bộ chọn số người, hiện nguyên liệu trước các thẻ bữa. Trong công thức, hiện nguyên liệu trước cách nấu. Mọi lượng trong danh sách và trong từng bước tham chiếu cùng dữ liệu khẩu phần. Thời gian nấu và các chỉ dẫn không theo số người giữ theo công thức, trừ khi nguồn có hướng dẫn riêng.

- [ ] Mở rộng dữ liệu lên 100 món và đối chiếu từng món với bài công thức cụ thể từ nguồn ẩm thực uy tín. Ghi URL, khẩu phần gốc và những điểm đã điều chỉnh. Viết lại bằng lời của app, mô tả sơ chế, thứ tự, mức lửa, thời gian hoặc dấu hiệu chín, bước nêm và mẹo tùy chọn có nguồn. Ghi rõ loại gia vị ở cả danh sách nguyên liệu và bước nêm, kể cả khi lượng là “vừa đủ”. Với gia vị có định lượng, dùng cùng giá trị theo khẩu phần ở hai chỗ. Giữ ID ổn định, bổ sung sáu nhóm, vai trò trong bữa, khẩu phần gốc, tên chuẩn nguyên liệu, số lượng/đơn vị, ghi chú, nguồn công thức và nguồn/cách tính dinh dưỡng. Đối chiếu thuần chay và ngũ vị tân trên nguyên liệu, hướng dẫn và gia vị chế biến. Số liệu chưa xác minh được thì ẩn khỏi UI.
- [ ] Chuẩn bị lịch từ máy chủ gồm ba món mỗi ngày, tham chiếu ID ổn định. Dùng lại bộ tính lịch âm để ghi Mùng Một và Ngày Rằm. Kiểm tra giao ngày, tuần, năm và khi app trở lại foreground.
- [ ] Nhân lượng 1–12 người từ khẩu phần gốc. Gom theo tên chuẩn và đơn vị tương thích, đổi g/kg hoặc ml/l khi có quy tắc rõ. Giữ lượng định tính và nguyên liệu khác dạng riêng. Lưu cục bộ khẩu phần và checklist theo phạm vi thực đơn, giữ dấu khi lượng giữ nguyên, bỏ dấu khi lượng thay đổi. Có trạng thái dữ liệu lỗi và thử lại.
- [ ] Thêm route src/routes/tu-tap/an-chay/+page.svelte và thẻ trong PracticeCatalog. Đọc dữ liệu máy chủ qua kho cục bộ. Dùng lại shell, dialog, i18n và điều hướng hiện có. Đổi tab, đổi khẩu phần và tick checklist dùng bản đã tải.
- [ ] Trước mỗi tuần, chuẩn bị tài liệu version 1 gồm mã thứ Hai, 100 công thức và bảy ngày với ba ID món mỗi ngày. Dùng `node scripts/prepare-vegan-week.mjs <catalog.json> <schedule.json>` để kiểm tra và tạo tài liệu. Lưu tài liệu theo khóa R2 vegan/weeks/v1/YYYY-MM-DD.json và tải trực tiếp qua media.quangtu.vn theo CORS hiện có. Mỗi lần tải lấy một tài liệu tuần. Tải trước lúc 18:00 Chủ nhật giờ Việt Nam khi app mở, tải bù lúc mở lại. Kiểm tra bản lưu trước mỗi lượt tải, giữ tuần đã lưu khi bản mới lỗi và không gắn lịch cũ vào ngày hôm nay. HTTP mỗi tuần thành công là 1 GET, R2 1 GET, D1/SQL/rows đều 0. Không đóng gói dữ liệu món trong bộ cài.
- [ ] Kiểm tra 100 ID và sáu nhóm, bộ ba bữa, khẩu phần biên, gom đơn vị và giữ dấu checklist, tìm kiếm và lọc. Kiểm tra mở/đóng dialog, Back, locale, chế độ sáng/tối, mobile/desktop, web mất mạng, native mất mạng và giữ luồng Tu tập cũ.
- [ ] Chạy các gate repo theo AGENTS.md, gồm test core và E2E theo rủi ro. Đọc script rồi chạy npm run build:mobile ở checkout chính, kiểm tra cả hai bộ asset native. Chỉ dùng APK đã có nếu phù hợp. Báo rõ phần chưa kiểm tra được trên thiết bị. Để hoàn tác, gỡ điểm vào và chính sách cache của route theo bản phát hành, giữ khả năng đọc lựa chọn cục bộ đã lưu.

## Bản dữ liệu 12/11/2026

Danh mục gồm 100 công thức có nguồn và ghi chú biên tập. Đã lưu hai lịch tuần 09/11 và 16/11/2026 trong thư mục dữ liệu biên tập. App tải các tài liệu tuần từ R2 qua media.quangtu.vn. Đã kiểm tra bằng Chromium với dữ liệu R2 thật, đồng hồ mô phỏng Chủ nhật 18:00 giờ Việt Nam, sau đó tắt mạng và tải lại sang thứ Hai. Các lịch sau ngày 22/11 cần được chuẩn bị và đưa lên R2 trước giờ tải tuần tương ứng.

## Giai đoạn 2 — Đồng bộ tài khoản và chuỗi ngày

- [ ] Chốt ghi nhận do người dùng xác nhận, điều kiện tính một ngày và cách xử lý ngày thiếu, sửa/xóa bữa, ghi muộn qua ngày và ngày đổi theo giờ Việt Nam.
- [ ] Rà schema/repository hiện có và tính tương thích trước khi dùng migration. Chốt DTO, validation, xác thực và phân quyền theo tài khoản, xóa tài khoản và lỗi. Định nghĩa ngân sách HTTP/D1/SQL/rows từng thao tác trước khi code, đo lại trên môi trường cho phép. Luồng chính ở giai đoạn 1 vẫn hoạt động độc lập.
- [ ] Đối chiếu mẫu outbox hiện có. Chốt idempotency, thứ tự cập nhật, retry, hai thiết bị ghi cùng bữa và ngăn dữ liệu tài khoản cũ ghi muộn khi đăng xuất/đổi tài khoản. Bảo đảm ghi nhận và chuỗi ngày nhất quán khi thao tác song song hoặc lỗi giữa chừng. Kiểm thử hồi quy và chiến lược hoàn tác trước khi bật.
- [x] Người dùng duyệt ảnh giao diện và tên tab Menu món. Dùng ảnh chi tiết công thức để đối chiếu nội dung gia vị. Áp dụng tokens, Back, bàn phím, chữ lớn, vùng chạm 44 px và safe area khi triển khai.



