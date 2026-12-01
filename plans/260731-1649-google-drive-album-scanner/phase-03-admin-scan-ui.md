# Phase 3 — Nút Quét Google Drive cho admin

## Files dự kiến

- `phap-thoai.html`
- `src/scripts/cloudflare-api-client.js`
- Có thể tách module mới nếu phần inline vượt ranh giới dễ bảo trì.
- `tests/build/google-drive-scan-ui.test.js`

## Behavior

1. Thay công cụ Archive.org hiện tại bằng khu vực quản trị rõ ràng; giữ import Archive nếu vẫn cần nhưng tách khỏi scan Drive.
2. Chỉ hiển thị `Quét Google Drive` cho role admin sau khi nhận session cookie/runtime event; CTV không thấy nút.
3. Bấm lần đầu gọi dry-run và hiển thị danh sách folder sẽ create/update/skip/error.
4. Admin xác nhận mới gọi apply; khóa nút trong lúc chạy, không double-submit.
5. Hiển thị kết quả theo folder và reload album list khi apply thành công.
6. Album mới vẫn private; UI nhắc admin kiểm tra rồi chuyển public bằng modal hiện có.

## Tests

- Direct-open với cookie admin vẫn hiện nút sau hydrate.
- Guest/user/CTV không thấy nút; server vẫn là nguồn phân quyền cuối cùng.
- Loading, empty result, partial error, retry và apply success.
- Không dùng innerHTML với dữ liệu Drive chưa escape.
