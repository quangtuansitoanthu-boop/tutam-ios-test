---
type: brainstorm
date: 2026-07-30
status: approved
topic: supabase-vercel-to-cloudflare
---

# Brainstorm: Chuyển Supabase và Vercel sang Cloudflare

## Summary

Chuyển toàn bộ runtime của Tu tập cùng Quang Từ sang một Cloudflare Worker dùng Static Assets, D1 và R2. Không dùng Cloudflare Pages, Vercel hoặc Supabase live. Hai backup cục bộ là nguồn dữ liệu duy nhất.

Quyết định được người dùng duyệt ngày 2026-07-30 với từ khóa `Duyệt Worker`.

## Vấn Đề Gốc

Ứng dụng ngừng hoạt động do Supabase chạm giới hạn. Mục tiêu thật không chỉ đổi nhà cung cấp mà là:

- khôi phục ứng dụng trên hạ tầng không phụ thuộc Supabase/Vercel;
- bảo toàn 100% dữ liệu có trong backup;
- giữ nguyên UI, URL, PWA và tính năng hiện tại;
- thay mô hình browser gọi database trực tiếp bằng API có kiểm soát;
- có quy trình kiểm chứng và rollback rõ ràng.

## Yêu Cầu Đã Chốt

### Đầu ra

- Worker phục vụ static assets và `/api/*`.
- D1 lưu dữ liệu ứng dụng, users, identities, roles và sessions mới.
- R2 bucket `quangtu` lưu toàn bộ media.
- `quangtu.vn` là domain chính.
- `media.quangtu.vn` phục vụ object công khai từ R2.
- Kế hoạch migration dựa hoàn toàn trên:
  - `supabase/database.backup.sql`;
  - `supabase/storage/`.

### Tiêu chí chấp nhận

- Đủ 569 hàng thuộc 8 bảng ứng dụng.
- Giữ 86 users/identities và UUID cũ.
- Giữ 84 hàng `user_sync_data`.
- Giữ 2 tài khoản admin/CTV, username và mật khẩu nhập không đổi.
- Đủ 103 object, 226.096.964 byte.
- Row count, canonical row hash, foreign keys và JSON hợp lệ.
- Object key, byte size, MIME và SHA-256 khớp nguồn.
- UI, PWA, bài viết, chương, bình luận, lượt xem, PDF, pháp thoại, offline audio, bookmark, nhật ký và player sync hoạt động như hiện tại.
- Không có browser credential cho D1/R2 và không còn client-side role trust.

### Ngoài phạm vi

- Không gọi, sửa, mở limit hoặc lấy delta từ Supabase live.
- Không giữ Vercel.
- Không redesign UI.
- Không thay Archive.org, Google Fonts, PDF.js hoặc JSZip.
- Không port máy móc Supabase platform internals như refresh tokens, sessions, realtime migrations, storage metadata, extensions, RLS hoặc PostgREST.

### Ràng buộc

- Backup cục bộ là snapshot chuẩn duy nhất.
- Chấp nhận maintenance/write freeze.
- Người dùng Google đăng nhập lại một lần sau cutover.
- Giữ UUID/identity và dữ liệu người dùng; session Supabase cũ không được tái sử dụng.
- Hai mật khẩu legacy được chuyển thành salted password hash trong migration, không log hoặc đưa vào client.

## Bằng Chứng Khảo Sát

- Ứng dụng là PWA HTML/CSS/JavaScript thuần, không có build system.
- Trình duyệt hiện gọi trực tiếp Supabase REST, Auth và Storage.
- Dump PostgreSQL: 5.168.446 byte, 42 bảng platform/app.
- Phần ứng dụng: 8 bảng, 569 hàng.
- Auth: 86 users, 86 identities; dữ liệu sync nằm trong `user_sync_data`.
- Storage: 103 object, 226.096.964 byte, gồm `covers/`, `content/`, `pdfs/`.
- PDF lớn nhất 46.969.314 byte.
- Dòng dữ liệu public lớn nhất trong dump khoảng 463 KB, dưới giới hạn D1 2 MB mỗi row.
- Không có static asset ứng dụng hiện tại vượt giới hạn 25 MiB.
- RLS/policies hiện tại cho phép anonymous đọc hoặc sửa nhiều dữ liệu nhạy cảm; không được tái tạo mô hình này.

## Problem-First Inversion

### 1. Tín hiệu ban đầu

Supabase limit làm app sập.

### 2. Vấn đề bề mặt

Cần thay Supabase bằng R2/D1 và thay Vercel bằng Cloudflare.

### 3. Vấn đề hệ thống

Runtime, auth, database và storage đang ghép chặt với Supabase SDK/PostgREST trong browser.

### 4. Giả định bị loại

- Chỉ import PostgreSQL SQL vào D1: sai, vì D1 dùng SQLite semantics.
- Chỉ đổi URL storage: sai, vì role/auth/RLS/PostgREST cũng phải thay.
- Giữ session Supabase: không khả thi và không an toàn.
- Dùng Pages mặc định tốt hơn Worker: không đúng với ứng dụng cần API/auth/bindings/observability.

### 5. Bất biến cần giữ

- UI và hành vi người dùng.
- ID/UUID và quan hệ dữ liệu.
- Object bytes và key.
- URL công khai tương thích sau rewrite.
- Quyền admin/CTV/user.
- Archive.org URL để không phá offline audio keys.

### 6. Thay đổi nội bộ được phép

- API same-origin thay PostgREST.
- Server-side RBAC thay client-side trust.
- D1 SQLite schema thay PostgreSQL schema.
- Session cookie mới thay Supabase tokens.
- Password hash thay lookup plaintext.

### 7. Cách đo thành công

Đối chiếu deterministic dữ liệu, media và hành vi; không dựa vào kiểm tra thủ công đơn lẻ.

### 8. Kết luận vấn đề

Cần một full-stack edge application có migration pipeline kiểm chứng được, không chỉ một static hosting replacement.

## Các Phương Án Đã Đánh Giá

### Phương án 1: Pages và Pages Functions

Ưu:

- static hosting và preview quen thuộc;
- hỗ trợ D1/R2 bindings.

Nhược:

- Functions vẫn chạy trên Workers;
- Pages hỗ trợ ít bindings/vận hành hơn;
- tách routing frontend và backend không mang lại lợi ích cho repo này.

Kết luận: không chọn.

### Phương án 2: Worker và Static Assets

Ưu:

- một deployment cho UI và API;
- same-origin auth/API, không cần CORS cho API;
- D1/R2 bindings trực tiếp;
- hỗ trợ logs, version rollback, rate limiting và Cron nếu cần;
- static asset requests có cost model tương tự Pages.

Nhược:

- phải định nghĩa router và serving behavior rõ ràng;
- cần build/copy step nhỏ để không deploy backup, docs hoặc file nội bộ.

Kết luận: chọn.

### Phương án 3: Pages frontend và API Worker riêng

Ưu:

- frontend/backend rollback độc lập;
- boundary rõ khi hệ thống lớn.

Nhược:

- hai deployment và hai failure domain;
- CORS/cookie/domain phức tạp;
- không cần thiết với quy mô hiện tại.

Kết luận: loại theo KISS/YAGNI.

## Kiến Trúc Được Duyệt

```mermaid
flowchart TD
    Browser["Browser / PWA"] --> Domain["quangtu.vn"]
    Domain --> Worker["Worker quangtu-app"]
    Worker --> Assets["Static Assets"]
    Worker --> API["API /api/*"]
    API --> D1["D1 quangtu-db"]
    API --> R2["R2 binding quangtu"]
    API --> Google["Google OAuth"]
    Browser --> Media["media.quangtu.vn"]
    Media --> R2
```

### Worker

- Phục vụ HTML/CSS/JS/audio từ một output directory riêng.
- Chạy trước cho `/api/*`, auth callbacks và upload.
- Giữ clean URLs và redirect legacy.
- Service worker phải bypass `/api/*` và auth responses.

### D1

- Port 8 bảng app sang SQLite-compatible schema.
- UUID/JSON/timestamps lưu dưới dạng `TEXT`; boolean dùng `INTEGER`.
- Giữ primary keys, unique keys, indexes và cascade foreign keys.
- Thêm users, identities, legacy credentials, roles và sessions.
- Import bằng prepared statements/bound parameters; không dùng raw PostgreSQL SQL.

### R2

- Tái sử dụng bucket `quangtu`.
- Giữ key `covers/*`, `content/*`, `pdfs/*`.
- `media.quangtu.vn` là production public domain; tắt `r2.dev`.
- Chỉ Worker có quyền upload/delete.
- Không lưu database backup hoặc secret trong public bucket.

### Authentication

- Google OAuth Authorization Code với state, nonce và PKCE.
- Map Google provider identity sang UUID cũ.
- Session mới bằng opaque token hoặc signed token trong cookie `HttpOnly`, `Secure`, `SameSite=Lax`.
- RBAC bắt buộc ở mọi endpoint mutation/private read.
- Legacy password được hash offline; mật khẩu người dùng nhập giữ nguyên.

### API

- Explicit domain endpoints thay generic PostgREST proxy.
- Public reads chỉ trả dữ liệu public.
- Private pháp thoại lọc trên server.
- View counter dùng atomic update.
- Sync data ràng buộc theo authenticated user UUID.
- Comment public được validate và rate limit.
- Upload kiểm tra role, MIME, size và object prefix.

## Chiến Lược Migration

1. Parse PostgreSQL `COPY` từ backup mà không log dữ liệu nhạy cảm.
2. Chuyển 8 bảng app và auth identities cần thiết sang model D1.
3. Hash legacy passwords offline.
4. Copy 103 object lên R2, giữ key và metadata.
5. Rewrite Supabase absolute URLs sang `media.quangtu.vn`.
6. Kiểm chứng dữ liệu và object deterministic.
7. Deploy staging Worker/D1.
8. Chạy functional, auth, PWA và security tests.
9. Vì Supabase live không dùng được, không chạy final delta sync.
10. Cutover `quangtu.vn` chỉ sau khi staging đạt mọi acceptance gate.

## Bảo Toàn Và Kiểm Chứng

### Database

- count từng bảng;
- canonical hash từng row sau normalize type;
- `PRAGMA foreign_key_check`;
- JSON parse/check;
- unique/cascade tests;
- UUID/identity mapping report;
- kiểm tra URL rewrite theo mapping.

### Storage

- count = 103;
- total bytes = 226.096.964;
- key set giống nguồn;
- SHA-256 từng object;
- MIME và cache metadata;
- HTTP GET kiểm tra từ custom domain.

### Chức năng

- guest/public access;
- Google login và logout;
- admin/CTV login;
- role matrix;
- article/chapter CRUD;
- comment/view count;
- PDF upload/read/download;
- pháp thoại, private visibility, Archive.org;
- user sync và player sync;
- PWA install, update, offline cache.

## Rollback

- Worker version rollback cho code/config.
- D1 Time Travel cho lỗi dữ liệu sau deploy.
- Backup gốc và manifest checksum là source-of-truth dài hạn.
- Không có live Supabase fallback; do đó cutover chỉ thực hiện sau full staging verification.
- Nếu production phát sinh dữ liệu mới, rollback phải giữ/export D1 delta, không được thay database mù quáng.

## Rủi Ro

| Rủi ro | Ảnh hưởng | Giảm thiểu |
|---|---|---|
| Backup cũ hơn trạng thái Supabase cuối | Không thể đạt latest-state parity | Người dùng chấp nhận backup là nguồn duy nhất; ghi rõ snapshot boundary |
| Google OAuth secret/config không có trong dump | Login chưa hoạt động | Chuẩn bị OAuth client/callback trước cutover |
| URL Supabase nằm trong HTML/JSON | Media lỗi sau cutover | Deep URL scan và mapping verification |
| D1 SQL statement 100 KB | Raw import thất bại | Prepared statements/bound parameters |
| Worker request 100 MB | Upload lớn hơn limit thất bại | Hiện PDF lớn nhất 46,97 MB; validate size, bổ sung multipart/presigned nếu tương lai vượt |
| Public R2 bucket lộ backup | Rò rỉ dữ liệu | Chỉ chứa public media; backup không đặt trong bucket này |
| Session Supabase không migrate | Người dùng phải đăng nhập lại | Thông báo one-time re-login; UUID/data không đổi |
| Current dirty worktree | Migration thay đổi chồng lên tổ chức repo | Chốt/commit cấu trúc dự án trước khi implementation |

## Success Metrics

- 100% row/object acceptance checks pass.
- Không có foreign-key hoặc JSON error.
- Không có Supabase/Vercel runtime request.
- Không có secret/role trust trong client.
- UI regression tests pass trên desktop/mobile.
- Google và legacy login pass.
- Production domain, redirects, PWA và media hoạt động.
- Có rollback artifact và runbook được kiểm thử.

## Tài Liệu Tham Khảo

- https://developers.cloudflare.com/workers/static-assets/
- https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/d1/platform/limits/
- https://developers.cloudflare.com/d1/best-practices/import-export-data/
- https://developers.cloudflare.com/d1/reference/time-travel/
- https://developers.cloudflare.com/r2/buckets/public-buckets/
- https://developers.cloudflare.com/r2/pricing/

## Recommendations

1. Dùng Worker Static Assets, không Pages.
2. Tách migration thành converter, verifier và cutover runbook.
3. Chỉ tạo production resources sau khi local migration tests pass.
4. Dùng staging D1/Worker trước production.
5. Red-team kế hoạch vì có auth, credentials và data integrity.
6. Commit riêng việc tổ chức repo trước khi bắt đầu migration implementation.

## Next Steps

1. Tạo kế hoạch triển khai chi tiết bằng `ck:plan`.
2. Red-team plan cho auth, migration integrity và rollback.
3. Sau khi plan được duyệt mới khởi tạo Cloudflare resources.

## Unresolved Questions

- Cần quyền cấu hình Google Cloud OAuth client hoặc một client mới trước cutover; không gửi secret trong chat.
- Snapshot backup được người dùng chấp nhận là nguồn duy nhất; không thể xác minh dữ liệu phát sinh sau snapshot vì Supabase live bị skip.
