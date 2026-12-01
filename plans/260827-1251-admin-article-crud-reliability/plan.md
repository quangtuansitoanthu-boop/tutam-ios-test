---
title: Độ tin cậy CRUD bài viết quản trị
status: completed
priority: P1
created: '2026-08-27T12:51:00+07:00'
source: user-request
---

# Độ tin cậy CRUD bài viết quản trị

## Outcome

Khôi phục luồng thêm, sửa, xóa bài viết trong admin; upload được ảnh bìa có tên
tiếng Việt từ máy; không còn lỗi Fetch về header ngoài ISO-8859-1; xác minh trên
runtime local bằng Browser.

## Constraints

- Giữ nguyên API same-origin, CSRF, RBAC, D1/R2 và raw-stream upload hiện tại.
- Không đổi schema hoặc dữ liệu production.
- Dùng lại `ArticleAdminModal` và các catalog loader hiện hữu.
- Chỉ thêm TanStack Svelte Query nếu bằng chứng cho thấy cache/invalidation là
  nguyên nhân hoặc là thay đổi nhỏ, an toàn cho blast radius này.

## Non-goals

- Không tái cấu trúc toàn bộ data layer.
- Không deploy, commit, push hoặc mở PR trong phạm vi yêu cầu hiện tại.
- Không thay đổi quyền CTV/Admin.

## Phases

1. Tái hiện lỗi upload với tên file Unicode và kiểm tra độc lập API tạo bài.
2. Sửa encoding/decoding metadata tên file ở biên browser/server; bổ sung test
   hồi quy cho ảnh bìa và luồng tạo bài đầy đủ.
3. Chạy focused tests, Svelte check, build và các suite ảnh hưởng trực tiếp.
4. Chạy local runtime, dùng Browser kiểm tra create/read/update/delete, upload
   ảnh bìa, console/network và rà quét các lỗi admin liên quan.
5. Rà soát diff, cập nhật tài liệu hợp đồng nhỏ nhất nếu hành vi header thay đổi.

## Acceptance criteria

- File ảnh tên tiếng Việt tạo được request upload và được lưu trong R2 local.
- Tạo bài mới thành công, catalog cập nhật và bài mở được.
- Sửa bài cập nhật đúng dữ liệu; xóa bài loại khỏi catalog theo đúng RBAC.
- Không còn lỗi `Failed to read the 'headers' property from 'RequestInit':
  String contains non ISO-8859-1 code point.` trong console.
- Focused regression tests, `check:sveltekit`, build và các test blast radius đều
  pass; Browser không ghi nhận lỗi console/network ngoài lỗi đã giải thích.

## Risks and rollback

- Encoding tên file phải backward-compatible với client ASCII cũ và không làm
  suy yếu chuẩn hóa object key.
- Vị trí ảnh bìa được lưu trong hậu tố `#pos=` của `anh_url`; migration `0016`
  cập nhật trigger D1 để kiểm tra URL media gốc thay vì cả hậu tố trình bày.
  Rollback migration phải khôi phục ba trigger từ `0010`, nhưng sẽ làm lỗi cập
  nhật vị trí ảnh xuất hiện trở lại.

## Validation

- `npm run test:rewrite:core`: pass toàn bộ check/build và 486 tests.
- E2E `admin-content-managers` + `reader-admin-books`: 22/22 pass.
- E2E `admin-dashboard` + `drive-admin`: 3/3 pass.
- Browser audit `/`, `/tu-tap`, `/phap-thoai`, `/huong-dan` và guest `/admin`:
  không có console warning/error hoặc alert UI.
- Browser CRUD trên D1 tạm xác nhận upload ảnh bìa/PDF, create/update/delete cho
  Sách, Tu tập và Pháp thoại; vị trí `center 25%` lưu và mở lại đúng.
- Payload production có `anh_url` kèm `#pos=46%25%2098%25` tái hiện đúng lỗi
  trigger cũ. `wrangler d1 migrations list --remote` xác nhận migration `0016`
  chưa được áp dụng production tại thời điểm kiểm tra.
- `npm run test:rewrite:core`: pass 490 tests; E2E CRUD/admin 5/5 pass. Bộ 22
  E2E liên quan đạt 21/22 ở lần chạy đầu do timing cuộn PDF, ca đó pass khi chạy
  lại riêng và không liên quan CRUD/media.
- TanStack Svelte Query không thuộc bản sửa lỗi header ban đầu vì lỗi nằm trước
  network, không phải cache/invalidation. Lớp server-state sau đó được tích hợp
  theo kế hoạch riêng `260827-1459-svelte-query-server-state`.
- Code-review sweep mở rộng cùng encoding cho ảnh bìa Pháp thoại và ảnh trong
  phẩm; đồng thời sửa prefix chèn ảnh bài viết từ `images` không hợp lệ thành
  `content` theo media contract.
