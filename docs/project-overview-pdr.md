# Project Overview PDR

## Mục Tiêu

`Tu tập cùng Quang Từ` là một PWA tiếng Việt cho nội dung Phật giáo, chạy bằng
SvelteKit production `quangtu-web` và cron worker `quangtu-jobs`.

Mục tiêu sản phẩm vẫn giữ nguyên:

- chia sẻ nội dung về nhân quả, luân hồi, hành thiện
- đọc bài, kinh và pháp thoại
- hỗ trợ tu tập hằng ngày và ghi nhận tiến trình
- đồng bộ trạng thái cần thiết giữa thiết bị và cloud khi người dùng đăng nhập
- giữ contract same-origin API, auth, media và PWA trong lúc đổi kiến trúc

## Nhóm Người Dùng

| Nhóm | Nhu cầu chính |
|---|---|
| Người đọc | Tìm, đọc, bookmark, bình luận, mở PDF/EPUB, nghe TTS trong bài viết |
| Người tu tập | Đếm công phu tự động theo bằng chứng, rosary, auto-scroll, wake lock, chế độ đọc |
| Người nghe pháp thoại | Tìm album, nghe offline, resume, đặt timer |
| Admin | Quản lý nội dung; sở hữu dashboard/analytics/community, members/settings và các thao tác hệ thống theo quyền |
| CTV | Quản lý nội dung được cấp quyền; landing chuẩn là `/admin/books`, không truy cập các trang tổng quan hoặc hệ thống admin-only |

## Evidence Route

- Runtime và ownership hiện hành: `docs/system-architecture.md` và các Wrangler configs.
- Product/API constraints: tài liệu này và `docs/api-contract.md`.
- Release commands và verification: `package.json`, GitHub Actions và `docs/deployment-guide.md`.
- Stateful status, rollout evidence và completion records: `docs/project-roadmap.md`, `plans/reports/` và `docs/journals/`.

## Phạm Vi Sản Phẩm

### Người dùng có thể làm

- duyệt thư viện bài viết theo danh mục và từ khóa
- mở bài trong modal đọc với bookmark và bình luận
- xem PDF/EPUB qua viewer riêng
- đăng nhập bằng Google hoặc Facebook OAuth; liên kết identity phải do người dùng xác nhận, không tự nối tài khoản theo email
- lưu bookmark, theme, cỡ chữ, tiến độ đọc, trích dẫn và lịch sử công phu được ghi nhận tự động
- nghe pháp thoại, resume vị trí, giữ thư viện yêu thích/nghe sau, tải file chính thức sau khi đăng nhập và nghe offline trong phạm vi thiết bị
- theo dõi tiến trình tu tập private; chỉ xuất hiện trong presence/leaderboard public sau explicit opt-in
- tham gia chiến dịch tu tập đang hoạt động
- xem presence gần thời gian thực qua heartbeat
- xem ba trang quản trị `/admin`, `/admin/analytics`, `/admin/community` khi có quyền admin; CTV chỉ vào được content-manager routes và được chuyển đến `/admin/books`
- quản lý members và settings qua `/admin/members` và `/admin/settings` khi là admin; đổi role sẽ revoke toàn bộ session đang hoạt động
- dùng same-origin API thay vì gọi Supabase trực tiếp

### Chức năng cần giữ

| ID | Yêu cầu |
|---|---|
| FR-01 | Trang chính hiển thị thư viện bài viết và bộ lọc/tìm kiếm |
| FR-02 | Trang đọc hỗ trợ bookmark, bình luận, PDF, EPUB và TTS |
| FR-03 | Trang tu tập hỗ trợ đọc kinh, auto-scroll, wake lock, rosary, nhật ký |
| FR-04 | Trang pháp thoại hỗ trợ catalog, player, resume, tải MP3/ZIP, offline audio |
| FR-05 | Guest xem đầy đủ danh mục công khai; mở sách/bài tu tập/album và đọc/nghe/thiền/niệm chuỗi trên website yêu cầu đăng nhập. Tải file chính thức yêu cầu `user/ctv/admin`; API đọc public và URL PDF/MP3 trực tiếp giữ nguyên quyền truy cập |
| FR-06 | Presence heartbeat trả active visitor count và tôn trọng `PRESENCE_ENABLED` |
| FR-07 | Theme và nhiều thiết lập đọc được lưu trong browser storage |
| FR-08 | Đồng bộ dữ liệu user/player đi qua same-origin API và session server-side; session được hydrate từ SSR và reuse qua navigation, không fetch lại ở lượt chuyển trang thường |
| FR-09 | Web runtime phải chạy sealed-only khi migration flag yêu cầu |
| FR-10 | Build/test local phải tái lập được state hiện tại mà không cần Vercel hoặc Supabase live |
| FR-11 | Admin shell hiển thị đúng ba trang tổng quan: `/admin` là dashboard gọn, `/admin/analytics` là phân tích truy cập, `/admin/community` là hoạt động cộng đồng và sở hữu bảng online visitors chi tiết; dữ liệu phải được ẩn danh và CTV bị chặn khỏi cả ba trang admin-only này |
| FR-12 | Admin-only system pages `/admin/members` và `/admin/settings` phải khả dụng cho admin, giữ riêng khỏi CTV; danh sách thành viên hỗ trợ sửa/xoá, phân trang 10 dòng, reset trang khi lọc và giữ protections self-delete/self-role downgrade/last-admin |
| FR-13 | Bài viết dùng một rich-text editor chung cho public/admin authoring; selection, keyboard formatting, safe paste/link/image, preview và storage sanitization phải nhất quán |
| FR-14 | Reading progress và annotations là dữ liệu owner-scoped có conflict boundary riêng; PDF offline là device/principal-scoped, resolver kiểm tra principal hiện tại và không đồng bộ blob lên cloud |
| FR-15 | Audio player/library tồn tại qua navigation; favorites và listen-later hội tụ qua cloud khi đăng nhập, còn audio offline vẫn thuộc thiết bị |
| FR-16 | Automatic practice chỉ ghi nhận contribution từ session được server chấp nhận và phải có kill switch độc lập |
| FR-17 | Practice profile mặc định private; public leaderboard tối đa top 10 chỉ dùng accepted activity của người đã opt in, presence public có opt-in riêng và campaign membership luôn explicit |
| FR-18 | Facebook Login tách khỏi Facebook import. Import chỉ dùng Graph API chính thức, cần `user_posts` qua Advanced Access/App Review, giữ token mã hóa phía server và mặc định tắt cho tới khi operator bật rõ ràng; scraping không thuộc sản phẩm |
| FR-19 | `PRACTICE_COMMUNITY_ENABLED` độc lập tắt leaderboard, campaigns và practice presence công khai trong khi tiến độ riêng tư vẫn đọc/xóa được |

## Yêu Cầu Phi Chức Năng

| Nhóm | Mức hiện tại |
|---|---|
| Nền tảng | SvelteKit Worker live trên Cloudflare và jobs Worker tách riêng |
| Hiệu năng | Có cache local, service worker, Worker Static Assets và R2 media; session shell reuse giảm fetch trên navigation thường |
| Offline | PDF/audio downloads được giữ theo device/principal trong browser storage; API vẫn cần same-origin Worker cho auth và sync |
| Bảo trì | SvelteKit tách rõ shell, route, jobs và contracts |
| Khả dụng | Responsive desktop/mobile, bottom nav trên mobile |
| Bảo mật | Unsafe request qua server-side auth/CSRF/RBAC; source snapshot phải immutable |

## Kiến Trúc Delivery

| Surface | Runtime | Ghi chú |
|---|---|---|
| Live production | `quangtu-web` | SvelteKit + `adapter-cloudflare`, route tree trong `src/routes/` |
| Production jobs | `quangtu-jobs` | Cron cleanup worker, tách lifecycle khỏi web worker |

## Ràng Buộc

- Không còn Vercel trong target.
- Không cho phép runtime gọi Supabase trực tiếp.
- `supabase/` và `supabase/storage/` không phải input runtime/build hiện tại; migration nguồn lịch sử được giữ protected off-repo.
- `service-worker.js` chỉ có giá trị trên HTTP/HTTPS.
- `MIGRATION_SEAL_REQUIRED=true` vẫn là gate ở SvelteKit production.
- `POST /api/downloads/access` là capability gate, không phải DRM.
- Facebook import không được bật nếu chưa có provider approval, secret mã hóa token và backup D1 đã verify; Facebook Login không phụ thuộc vào việc bật import.

## Tiêu Chí Chấp Nhận

| Mục | Chấp nhận khi |
|---|---|
| Đọc bài | Người dùng mở danh sách, chọn bài, xem nội dung, bookmark, comment được; PDF dark mode có nền giấy đen dễ đọc |
| Tu tập | Người dùng mở chế độ tu tập, đổi font/bg/cỡ chữ; activity đủ điều kiện được ghi nhận tự động, auto-scroll và wake lock hoạt động |
| Typography | Giao diện public/admin dùng Be Vietnam Pro qua token chung; các vùng đọc dùng Bookerly riêng, form controls kế thừa, code/JSON giữ monospace |
| Pháp thoại | Người dùng lọc album, phát nhạc, đổi tốc độ, resume, đặt timer được |
| Thư viện audio | Yêu thích/nghe sau giữ đúng theo principal và hội tụ qua player sync; offline media không rời thiết bị |
| Đọc dài | Progress/trích dẫn tách theo owner; PDF offline hoàn chỉnh có thể mở lại và bản lỗi/thiếu không được dùng |
| Cộng đồng tu tập | Dashboard cá nhân private; leaderboard/presence chỉ công khai sau opt-in; accepted session chỉ đóng góp một lần cho campaign đã tham gia |
| Facebook | Google/Facebook login độc lập với connector; import vẫn tắt khi thiếu flag, permission review hoặc cấu hình bảo mật |
| Tải file | `user/ctv/admin` tải file chính thức được; guest xem danh mục nhưng cần đăng nhập để sử dụng nội dung trên website. API đọc public và URL media trực tiếp vẫn truy cập được |
| Presence | Heartbeat online trả active visitor count và dừng khi `PRESENCE_ENABLED=false` |
| Đồng bộ | Dữ liệu local sync qua same-origin API; playback ghi hai chiều với các representation tương thích trong D1 |
| Admin sách | Tạo/sửa ghi đúng D1; raw upload được digest; xoá D1 rồi queue tự retry tombstone cover/PDF với shared-reference guard |
| PWA | App cài được dưới dạng standalone và có update banner khi SW mới xuất hiện |
| Production | SvelteKit web + jobs deploy được, verify được, và giữ parity với accepted baseline; navigation/session reuse không tạo fetch session lặp |

## Ghi Nhận Giới Hạn

- Repository không còn legacy rollback runtime; production recovery dùng Cloudflare version history và D1/R2 backups.
- Một số comment có thể chứa phone/email và được che tại contract boundary.
- Giấy phép audio/assets chưa xác minh đầy đủ.

## Hướng Dẫn Cho Roadmap

- monitor SvelteKit production và dedicated jobs Worker
- giữ docs và test suite đi cùng mỗi thay đổi kiến trúc
- giữ `quangtu-jobs` là cleanup owner duy nhất
- admin overview chỉ được hiển thị số liệu aggregate; không lộ raw IP, referrer, session token hay note riêng tư
