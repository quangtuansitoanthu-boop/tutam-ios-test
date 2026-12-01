# Phase 1 — Credential, baseline và đổi tên Drive

## Files/artifacts

- `.migration-work/secrets/google-drive-service-account.json` (local, ignored)
- `.migration-work/drive-album-scan/rename-manifest.json` (local, ignored)
- `scripts/drive/verify-google-drive-service-account.mjs`
- `scripts/drive/build-drive-folder-rename-manifest.mjs`
- `scripts/drive/apply-drive-folder-renames.mjs`

## Steps

1. Kiểm tra Service Account có thể list folder gốc và đọc metadata MP3 nhưng không có quyền ghi.
2. Chụp baseline 23 folder/721 MP3/9.190.714.915 byte cùng Drive folder/file ID.
3. Đọc production D1 và ánh xạ `archive_id -> album id/title/author` trước khi đổi tên.
4. Tạo rename manifest hai chiều; chuẩn Unicode, viết hoa nhất quán, dấu phân cách ` - `, không suy đoán tác giả khi dữ liệu không chắc chắn.
5. Dry-run phát hiện tên trùng, folder thiếu, file count/byte lệch.
6. Đổi tên bằng Drive folder ID qua remote quản trị hiện có; không move/copy file.
7. Xác minh sau đổi tên vẫn đúng 23 folder, 721 MP3, tổng byte và file IDs.

## Validation/rollback

- Không đổi tên nếu baseline lệch.
- Rollback dùng `new_name -> old_name` theo folder ID từ cùng manifest.
- Không ghi D1 trong phase này.
