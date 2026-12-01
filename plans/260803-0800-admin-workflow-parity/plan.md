# Khôi phục luồng quản trị giống bản gốc

## Trạng thái

- Hoàn tất triển khai, kiểm thử và deploy SvelteKit staging ngày 03/08/2026.
- Staging: `https://staging.quangtu.vn` — Worker version `d7ab9f9d-4d03-4fbd-aada-e9483e2d57ff`.
- Production `quangtu.vn` không thay đổi.
- Modal PDF đã được đối chiếu lại với legacy: đúng mật độ trường, vùng file hiện tại, URL thủ công, upload ảnh, cột nội dung trống và divider kéo/điều khiển bàn phím.
- PWA tự kích hoạt service worker đang chờ nếu worker đó đã trùng build client hiện tại, nên không hiện lại banner “Có phiên bản mới!” cho phiên bản người dùng đang chạy.
- Nút “Soạn” mở trình soạn phẩm toàn màn hình theo legacy: header quay lại/lưu, thanh công cụ định dạng đầy đủ, Bookerly 14px, chèn ảnh, xem trước định dạng và lưu D1.

## Phạm vi

1. Trang chính: Thêm/Sửa bài viết bằng modal toàn màn hình; Admin được xóa, CTV chỉ sửa.
2. Pháp Thoại: đồng bộ role sau đăng nhập, quét Google Drive, nút sửa từng album và modal chỉnh sửa album.
3. Tu Tập: Admin/CTV sửa nội dung Kinh Phật/Nghi thức bằng cùng modal bài viết.
4. Kiểm thử RBAC, đóng/mở modal, lưu dữ liệu và deep-link dự phòng.

## Tiêu chí chấp nhận

- Không điều hướng khỏi trang khi bấm Sửa.
- Modal giữ đúng bố cục, lớp phủ, cuộn nội dung và hành động cố định như legacy.
- Mọi thao tác ghi dùng CSRF và API Cloudflare hiện tại.
- Quét Drive chỉ dành cho Admin; sửa album dành cho Admin/CTV; xóa chỉ dành cho Admin.
- Component tests, Svelte check, build và E2E quản trị đều xanh trước khi deploy staging.
- Trình sửa mục lục trong modal bài viết đã khớp luồng bản cũ: sửa tiêu đề/tóm tắt, đổi thứ tự, soạn nội dung toàn màn hình, thêm/xóa phẩm; nút lưu bài viết chờ lưu mục lục hoàn tất.
- Trình soạn phẩm giữ cú pháp định dạng thô hiện hữu và hỗ trợ đậm/nghiêng/gạch chân, màu chữ, font/cỡ chữ, căn lề, biểu tượng nhanh, viết hoa và ảnh nội dung.

## Rủi ro / hoàn tác

- Không thay đổi schema D1 hoặc production bindings.
- Có thể hoàn tác riêng các component/modal mà không ảnh hưởng API hiện tại.
