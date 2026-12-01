---
title: Trình soạn thảo bài viết kiểu WYSIWYG
status: completed
priority: P1
created: '2026-08-28T09:38:00+07:00'
source: user-request
---

# Trình soạn thảo bài viết kiểu WYSIWYG

## Outcome

Trình soạn thảo bài viết hiển thị và chỉnh định dạng trực tiếp trên vùng bôi
chọn, giữ selection khi dùng toolbar, và giữ nguyên định dạng sau khi lưu/mở lại.

## Constraints

- Giữ nguyên API, D1 schema và hợp đồng `content: string`.
- Nội dung cũ dạng text/markdown-token tiếp tục đọc và sửa được.
- HTML lưu mới phải qua allowlist sanitizer hiện có; không nới quyền script,
  event handler hoặc URL nguy hiểm.
- Áp dụng cho editor bài viết dùng chung ở Trang chủ, Tu tập và Sách.

## Non-goals

- Không thay editor chương/phẩm độc lập trong `ChapterComposer`.
- Không đổi quy trình CRUD, upload media, phân quyền hoặc xuất bản.
- Không deploy, commit, push hay mở PR nếu người dùng chưa yêu cầu.

## Phases

1. Ghi test tái hiện selection/toolbar và hợp đồng sanitizer rich text.
2. Thay textarea bằng vùng WYSIWYG; bổ sung trạng thái toolbar, phím tắt,
   undo/redo, danh sách, liên kết, xóa định dạng, căn lề và chèn ảnh đúng vị trí.
3. Cho phép đúng các thuộc tính style rich text an toàn trong sanitizer dùng
   chung browser/server/worker và giữ tương thích nội dung cũ.
4. Chạy focused unit/component/E2E, Svelte check, build và rà diff/blast radius.

## Acceptance criteria

- Bold/italic/underline, màu, font, cỡ chữ, căn lề và viết hoa tác động đúng
  vùng chọn; toolbar không làm mất selection.
- Undo/redo, heading/đoạn, danh sách, liên kết, xóa định dạng, icon, đoạn mới
  và ảnh chèn được tại caret/selection.
- Toolbar phản ánh trạng thái định dạng tại caret; Ctrl/Cmd+B/I/U hoạt động.
- Nội dung lưu rồi mở lại giữ định dạng; nội dung cũ vẫn hiển thị đúng.
- Sanitizer loại script/event/style không được phép và URL nguy hiểm.
- Focused tests, `check:sveltekit`, build và test blast radius pass.

## Risks and rollback

- Rủi ro chính là selection bị mất khi toolbar nhận focus và style sanitizer
  quá rộng. Test browser xác minh selection; sanitizer chỉ nhận allowlist giá
  trị cụ thể.
- Rollback: khôi phục editor textarea và bỏ allowlist style mới; API/DB không
  cần rollback vì schema không đổi.

## Validation

- Red-green sanitizer test: trước sửa thất bại vì toàn bộ `style` bị loại; sau
  sửa pass với allowlist và tiếp tục loại CSS/URL nguy hiểm.
- `npm run test:rewrite:core`: pass build và 496 tests, Svelte check 0 lỗi/0
  cảnh báo.
- Playwright `admin-content-managers` desktop: 6/6 pass, gồm toàn toolbar,
  selection, upload/insert, preview và CRUD lưu/mở lại.
- Playwright `reader-admin-books` desktop: 17/17 pass cho reader, modal, sách,
  chapter, session và download trong blast radius.
- `git diff --check`: pass; API, schema, RBAC và media contract không đổi.
- Không có evergreen docs nào đang sở hữu hướng dẫn trình soạn thảo; thay đổi
  được ghi tại plan và journal, không tạo thêm tài liệu trùng lặp.
