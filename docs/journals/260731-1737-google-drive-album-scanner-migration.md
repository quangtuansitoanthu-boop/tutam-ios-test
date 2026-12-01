---
date: 2026-07-31 17:37
session: google-drive-album-scanner-migration
---

# Journal: 2026-07-31 — Google Drive album scanner migration

## Context

Pháp thoại đã được cắt sang Google Drive scan admin-only. Baseline là 23 folders, 721 MP3, 9,190,714,915 bytes. Mục tiêu là giữ nguyên album ID, không tạo trùng, và cho track đi qua same-origin Drive gateway thay vì đường cũ.

## What Happened

- Thêm seed guard cho 23 album legacy để mapping Drive folder ID vào đúng D1 row trước khi scan apply.
- Dùng Service Account secret trong Worker để đọc Drive; secret không vào Git, chỉ giữ ở runtime.
- Thêm `/api/admin/talks/drive-scan` và `/api/audio/drive/:fileId`, đồng thời chặn role không phải admin với scan.
- Chuyển track URL sang gateway same-origin, giữ quyền private server-side.
- Build PWA phải phát hành physical `cloudflare-api-client-v36.js` vì legacy cache từng ignoreSearch; nếu không đổi alias vật lý thì client cũ sẽ tự bám bản sai.
- Chốt rollback bằng full D1 export trước cutover. Đó là lựa chọn ít vui nhất nhưng đúng: khi mapping lệch thì restore cả database còn rẻ hơn sửa tay từng album.
- R2 audio fallback bị cố ý để ngoài phạm vi. Không có mirror, nên đừng tự kể chuyện fallback không tồn tại.

## Reflection

Đợt này mệt vì có quá nhiều thứ có thể lệch cùng lúc: seed guard, cache alias, Drive auth, and route-level RBAC. Cái đau là không phải logic nào quá phức tạp, mà là một assumption sai ở bất kỳ chỗ nào cũng đủ làm album trùng hoặc làm playback chết ngầm. Production evidence mới cứu được: build/check pass, focused scanner/audio/security tests pass, full Worker pass, PWA build pass, Range smoke trả `206`, playback lên `readyState=4`, and production verifier/OAuth-start đều pass.

## Decisions

| Decision | Why |
|---|---|
| Seed 23 legacy albums first | Prevent duplicate albums on rescan |
| Keep Service Account as Worker secret | Avoid leaking Drive credentials |
| Use physical v36 API alias | Legacy ignoreSearch cache needed a hard pathname change |
| Keep R2 fallback out of scope | No audio mirror existed, so documenting a fallback would be inaccurate |
| Keep full D1 export rollback | Fastest safe recovery path if mapping or playback regressed |

## Next

- Monitor rescan idempotency after production traffic.
- Keep Drive gateway coverage for public/private tracks in the regression suite.
- Do not widen scope to R2 audio mirroring until ingestion and storage are actually planned.

## Unresolved Questions

- None.
