---
title: "Quét Google Drive và đồng bộ album Pháp thoại"
status: completed
priority: P1
effort: large
branch: main
created: "2026-07-31T16:49:00+07:00"
tags: [google-drive, phap-thoai, admin, cloudflare-worker, d1]
---

# Quét Google Drive và đồng bộ album Pháp thoại

## Mục tiêu

Chuẩn hóa 23 thư mục hiện tại thành `TÊN BÀI GIẢNG - TÊN TÁC GIẢ`, sau đó cho admin quét thư mục Drive cố định để tạo hoặc cập nhật album Pháp thoại mà không tạo bản trùng và không đổi ID album hiện có.

## Quyết định đã chốt

- Một thư mục Drive trực tiếp dưới `quangtu-audio` tương ứng một album.
- Tên album bằng đúng tên thư mục; MP3 được sắp xếp tự nhiên.
- Album mới có `chu_de = Pháp ngữ`, `visibility = private`.
- Quét lại cập nhật tên thư mục và danh sách MP3 khi thay đổi.
- Giữ ảnh bìa, visibility, chủ đề và metadata quản trị không thuộc Drive.
- Giữ ID của 23 album hiện tại để bảo toàn lịch sử nghe/offline.
- Chỉ admin được quét; CTV vẫn dùng CRUD hiện tại nhưng không được gọi scan.
- Worker đọc một folder ID cố định bằng Service Account chỉ có quyền Viewer.

## Phases

| Phase | Nội dung | Trạng thái |
|---|---|---|
| 1 | [Credential, baseline, ánh xạ và đổi tên](./phase-01-credential-baseline-and-folder-renames.md) | Completed |
| 2 | [D1, Drive API, scan và audio gateway](./phase-02-drive-scan-backend-and-audio-gateway.md) | Completed |
| 3 | [Nút Quét và UX admin](./phase-03-admin-scan-ui.md) | Completed |
| 4 | [Kiểm thử, deploy và nghiệm thu production](./phase-04-test-deploy-and-production-verification.md) | Completed |

## Điều kiện bắt đầu

- Có `.migration-work/secrets/google-drive-service-account.json` hợp lệ.
- Google Drive API đã bật.
- Folder `1F-14nA9PVLmh20gIVW-zHfa-hXbWko-y` đã share Viewer cho `client_email` của Service Account.
- Trước đổi tên phải xuất manifest gồm Drive folder ID, tên cũ, tên mới, album ID và tổng file/byte.

## Acceptance criteria

- 23 folder hiện tại đổi tên đúng chuẩn nhưng giữ nguyên Drive folder ID.
- 23 album D1 giữ nguyên `id`, visibility, cover và lịch sử nghe.
- `POST /api/admin/talks/drive-scan` chỉ admin gọi được, hỗ trợ dry-run và apply.
- Quét lặp lại không thay đổi dữ liệu trả `skipped`; không tạo album trùng.
- Folder mới tạo album private/Pháp ngữ; folder đã biết được cập nhật khi tên hoặc MP3 thay đổi.
- Chỉ MP3 trực tiếp trong folder được nhận; natural sort lần đầu, file cũ giữ tương quan thứ tự khi đồng bộ để giảm lệch tiến độ nghe.
- Audio Drive hỗ trợ GET/HEAD và Range qua URL cùng origin; file ID ngoài catalog bị từ chối.
- Guest/user không thấy album private; CTV không gọi được scan; admin thấy nút sau khi cookie session hydrate.
- Build, Worker tests, UI contract tests và production smoke đều pass.

## Ngoài phạm vi vòng này

- Tự động sao chép toàn bộ Drive sang R2. R2 fallback vẫn là phase vận hành riêng vì bucket chưa có bản audio và ingestion file lớn không dùng được API media 50 MB hiện tại.
- Quét thư mục lồng nhiều cấp hoặc định dạng ngoài MP3.
- Tự động xóa album D1 khi folder Drive bị xóa.

## Rủi ro và rollback

- Đổi tên Drive dùng manifest hai chiều; rollback theo Drive folder ID, không theo tên.
- Apply scan chạy transaction D1 theo từng folder; folder lỗi không làm hỏng folder khác.
- Không thay ID album. Trước cutover giữ nguyên Archive URLs; chỉ đổi sang Drive sau khi Range/playback smoke pass.
- Service Account JSON không vào Git; production dùng Worker secret.

## Kết quả production

- 23 folder đổi tên, giữ nguyên Drive folder ID; baseline 721 MP3 / 9.190.714.915 byte.
- 23 album D1 giữ nguyên ID và 20 public / 3 private.
- 721 track đã chuyển sang `/api/audio/drive/:fileId`; Range smoke trả 206.
- Apply đầu tiên: 23 updated, 0 error. Dry-run kế tiếp: 23 skipped, 0 error.
- R2 audio fallback vẫn ngoài phạm vi theo quyết định ban đầu.

## Unresolved questions

- Không còn.
