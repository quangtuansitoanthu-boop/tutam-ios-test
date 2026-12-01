# Phase 2 — Backend quét Drive và phát audio

## Files dự kiến

- `migrations/0007-google-drive-talk-sources.sql`
- `src/worker/api/google-drive-talk-scan.js`
- `src/worker/api/google-drive-audio.js`
- `src/worker/integrations/google-drive.js`
- `src/worker/router.js`
- `src/worker/auth/rbac.js`
- `wrangler.jsonc`
- `tests/worker/google-drive-talk-scan.test.js`
- `tests/worker/google-drive-audio.test.js`

## Data model

- `phap_thoai_drive_sources`: unique `drive_folder_id`, unique `album_id`, folder name, fingerprint, last scan time.
- `phap_thoai_drive_files`: catalog allowlist file ID, album/folder ID, name, byte size, modified time, stable sort order.
- Không thay shape công khai hiện tại của `phap_thoai`; `tracks[].url` dùng URL same-origin `/api/audio/drive/:fileId`.

## Scan contract

- `POST /api/admin/talks/drive-scan` body `{ "dryRun": true|false }`.
- Root folder lấy từ server config; client không được gửi folder ID tùy ý.
- Admin-only + Origin/Fetch Metadata/CSRF hiện có.
- Kết quả theo folder: `created`, `updated`, `skipped`, `error`, kèm counts; lỗi một folder không làm rollback folder đã thành công.
- Pagination đầy đủ; bỏ trashed, shortcut không hợp lệ, file ngoài MP3; folder rỗng báo skipped/error rõ ràng; tối đa 500 track.
- Folder mới: album ID server-generated, title = folder name, private, Pháp ngữ.
- Folder đã biết: đồng bộ title + MP3; giữ album ID, cover, visibility, topic và mô tả quản trị. Giữ thứ tự tương đối file ID cũ, append file mới theo natural sort.

## Drive auth/audio

- Parse Service Account từ Worker secret, ký JWT RS256 bằng WebCrypto, scope readonly, cache access token ngắn hạn trong isolate.
- Audio endpoint chỉ phục vụ file ID có trong catalog D1 và còn thuộc root đã quét.
- Forward `Range`, hỗ trợ `GET`/`HEAD`, giữ `Content-Type`, `Content-Length`, `Content-Range`, `Accept-Ranges`, `ETag`; stream body, không buffer toàn bộ MP3.
- Timeout, response mapping và log chỉ chứa request ID/file ID rút gọn; không log token/private key.

## Existing 23 albums

- Seed source/file tables bằng ánh xạ folder ID đã baseline với album ID hiện tại.
- Dry-run trước; apply chỉ đổi track URLs sau khi audio gateway Range smoke pass.
- Archive URLs được giữ trong artifact rollback để có thể phục hồi batch.
