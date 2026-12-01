# Điều chỉnh lịch cá nhân và thứ tự Tu tập

- Thẻ lịch trên trang chủ: tiêu đề và loại ngày lễ ở đầu; ngày tháng chiếm toàn chiều ngang, ghi chú bên dưới; nút xóa SVG nhẹ hơn, vùng chạm 44 px.
- Xác nhận xóa dùng chung tại trang chủ, hộp quản lý ngày lễ và Cài đặt. Chỉ thực hiện hàm xóa sau khi bấm “Xóa lịch”. Mặc định focus “Giữ lại”; Escape và Back Android hủy qua modal stack hiện có. Hủy trả focus về nút đã mở hộp thoại.
- Sửa vị trí hộp xác nhận: khai báo `position: fixed; inset: 0; margin: auto` rõ ràng, không phụ thuộc margin mặc định đã bị reset. Giới hạn chiều cao có tính safe area. Kiểm tra tọa độ tâm ngang/dọc (sai lệch dưới 2 px) tại cả ba vị trí trên màn hình 360 và 390 px.
- Trong Cài đặt, thẻ quản lý ngày lễ dùng nền kem, ô nhập trắng, lựa chọn vàng ấm; giữ các trường và chức năng. Tên loại ngày lễ và chu kỳ có đủ chiều ngang trên màn hình 360 px. Có giao diện tối tương ứng.
- Khung nhắc ngày âm lịch nằm đầu nội dung hub Tu tập, trước tiêu đề và danh sách chế độ; chỉ render một lần.

## Kiểm tra

- `npm run check`: 0 lỗi, 112 cảnh báo CSS có sẵn.
- 12 unit test về modal, nút Back và lịch cá nhân: đạt.
- 26 kiểm tra Playwright về giao diện và vị trí nút điều khiển: đạt.
- `verify-anniversary.mjs`: kiểm tra 360 và 390 px, ảnh hai giao diện sáng/tối; cả ba đường mở xác nhận; hủy giữ nguyên dữ liệu, xác nhận xóa cập nhật bộ nhớ, khung nhắc ngày đứng trước hero, không tràn ngang.
- Mọi API trong kiểm tra trình duyệt đều bị chặn, không ghi dữ liệu thật. Mở/hủy xóa phát sinh 0 POST lịch cá nhân; xác nhận xóa phát sinh đúng 1 POST hiện có. Không thêm truy vấn D1 hay thay đổi backend.
- Android assets: 587 tài nguyên đã kiểm tra SHA-256. Gradle assembleDebug thành công; cài cập nhật trên emulator, giữ dữ liệu.
- APK: `output/android/tu-tap-ui-20261022.apk`.
- SHA-256: `73AE14DDB6850F2B1A44CA959BF39E20E169C43B82DBDF0265D2CA4A1CE5CC3C`.

Các phát hiện backend và đồng bộ trong `functional-audit.md` vẫn là hạng mục riêng; thay đổi này tập trung vào các yêu cầu giao diện và xác nhận xóa mới nhất.
