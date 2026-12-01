# Trạng thái trình soạn thảo bài viết

- Trạng thái: hoàn tất local, chưa commit/push/deploy.
- Kết quả: textarea ký hiệu được thay bằng WYSIWYG giữ selection và lưu HTML
  đã sanitize; nội dung token/HTML cũ tiếp tục mở được.
- Phạm vi: editor bài viết dùng chung ở Trang chủ, Tu tập và Sách; không đổi
  editor chương/phẩm, API, D1, RBAC hoặc media.
- Kiểm chứng: 496 core tests, 6 admin E2E và 17 reader/books E2E pass; build và
  Svelte check pass.
- Review: không còn finding Critical/Important; allowlist style chỉ nhận màu,
  cỡ chữ, font đã biết và căn lề.

## Câu hỏi chưa giải quyết

- Không có.
