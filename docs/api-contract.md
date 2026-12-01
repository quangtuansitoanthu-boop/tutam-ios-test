# Cloudflare Worker API Contract

## Tham gia tu tập (migration 0044)

- `GET /api/admin/practice-participation`: chỉ admin, metadata gần nhất theo tài khoản + mục. `module=all|precepts|<module>`, `period=7|30|all`, `account=<email đầy đủ hoặc account ID>`, `cursor=<JSON tuple từ next>`. Trả `{rows,next}`, tối đa 20 dòng, không tổng đếm. `owner=<account ID>` trả tối đa 15 mục. Thiếu mục nghĩa là chưa có dữ liệu đồng bộ, không chứng minh chưa tham gia hoặc đang thực hành tức thời.
- `POST /api/practice/participation`: session + Origin/CSRF và rate limiter hiện có; `{ownerId,items:[{module,event,at}]}`. Chỉ nhận metadata mới của `five,ten,eight,purity,reflection,routine`, tối đa 15 marker; không ghi chú/câu trả lời/nội dung. Owner phải trùng principal; ISO trong 366 ngày, không quá 60 giây tương lai. UPSERT đơn điệu, replay không ghi đè hoạt động mới hơn.
- Các phiên còn lại được chiếu từ `practice_sessions` qua trigger vào `practice_participation_latest`, phân loại kinh/chú/nghi thức theo danh mục hiện có. Không đổi contract app cũ. Thiếu schema trả 503 riêng tính năng này, không đổi global migration gate. Backend cũ trả 404/HTML: client giữ hàng đợi có scope tài khoản, chờ lifecycle thử lại, không polling. Không hồi tố state cục bộ ẩn danh.
- List cache miss: 1 HTTP/1 SQL nghiệp vụ; tìm email thêm 1 SQL tra index; detail 1 HTTP/1 SQL. Cache hit và sửa bộ lọc trước Áp dụng: 0 HTTP/SQL. Trang lấy tối đa 21 dòng để trả 20; đây không phải rows_read thực. Không COUNT/N+1. Session write giữ HTTP và lượt giao tiếp D1 cũ, thêm UPSERT nội bộ trigger và index writes. Client gộp 750ms/1 POST, tối đa 15 UPSERT/batch. Auth/middleware giữ nguyên, chưa tính vào SQL nghiệp vụ.

## Phạm vi

API same-origin nằm dưới `/api` và được xử lý qua SvelteKit route bridge. API không
phải PostgREST proxy tổng quát: chỉ các bảng, cột, bộ lọc và hành động được liệt kê
dưới đây được phép.

Mọi JSON response có `Content-Type: application/json`, `Cache-Control: no-store` và
`X-Request-Id`. Lỗi có dạng:

```json
{
  "error": {
    "code": "machine_readable_code",
    "message": "Thông báo tiếng Việt"
  },
  "requestId": "opaque-request-id"
}
```

## Session và CSRF

- Same-origin API production đi qua SvelteKit route bridge `src/routes/api/[...path]/+server.ts`.
- Cookie: `__Host-quangtu_session`, `HttpOnly; Secure; SameSite=Lax; Path=/`, không
  đặt thuộc tính domain.
- `GET /api/session` trả session tin cậy `{ authenticated, user?, csrfToken?, expiresAt? }`.
- `GET /api/auth/session` trả shape tương thích frontend `{ session }`.
- Session ban đầu được hydrate từ `locals.session` ở SSR; browser chỉ gọi `GET /api/session` khi cần refresh sau login/logout, hết hạn, hoặc sau `401` từ API bảo vệ. Navigation bình thường không fetch session.
- Mutation đã đăng nhập phải gửi chính xác `Origin`, `Sec-Fetch-Site: same-origin`
  (khi browser cung cấp) và `X-CSRF-Token` lấy từ session payload tin cậy: SSR hydration
  ban đầu hoặc `GET /api/session` khi refresh.
- Lượt xem/lượt phát công khai phải cùng origin; khách dùng `X-CSRF-Token: public`, người đã đăng nhập dùng CSRF của session. Bình luận mới và trả lời yêu cầu đăng nhập.
- `POST /api/downloads/access` và `POST /api/presence` đều phải cùng origin;
  presence dùng `X-CSRF-Token: public` khi chưa có session.
- Logout chỉ hỗ trợ `POST /api/auth/logout`.
- Cookie trùng tên bị xem là không hợp lệ.

### Facebook iOS qua trình duyệt hệ thống

- `GET /api/auth/facebook/native?challenge=<SHA256-base64url(verifier)>` mở OAuth authorization-code trong trình duyệt hệ thống iOS. Challenge đúng 43 ký tự base64url; áp dụng cùng rate/global admission owner của Facebook OAuth. Cookie giao dịch HttpOnly vẫn được tạo trong trình duyệt; callback HTTPS hiện có giữ kiểm tra state và cookie. Không đổi `/api/auth/facebook` hoặc `/api/auth/native-verify` của client cũ.
- Callback native thành công chỉ trả `vn.quangtu.tutam://auth/facebook?code=<opaque-handoff>`, không chứa Facebook token/session cookie. Handoff lưu hash và binding mã hóa trong `oauth_states` hiện có, hạn 60 giây; không tạo session Safari cho nhánh này. Không có schema/index mới.
- Khi người dùng từ chối quyền (`access_denied`), callback iOS mới trả `vn.quangtu.tutam://auth/facebook?error=cancelled` chỉ sau khi xác minh state Facebook login/authorize, cookie giao dịch và actor binding, rồi consume một lần. Không tạo handoff/session, không gọi Graph. Native bridge trả `CANCELLED`, giải phóng luồng để thử lại. Web/connector và callback không hợp lệ giữ lỗi cũ; app cũ chưa hiểu tín hiệu này từ chối an toàn, không đăng nhập giả.
- Ngân sách nhánh từ chối hợp lệ, riêng owner: 0 → 3 SQL/3 lượt D1 (2 đọc state theo khóa và 1 update consume có điều kiện); có assertion D1 local. Rows đọc/ghi thực chưa đo; tối đa 1 state được update. HTTP callback vẫn 1, không redeem; middleware hiện có giữ nguyên. Callback hết hạn/không hợp lệ không tạo phiên hoặc consume giao dịch khác.
- Nhánh `access_denied` của web hoặc state không hợp lệ cũng cần 1 SQL/D1 đọc state để phân biệt luồng, tăng từ 0; không ghi dữ liệu. Lỗi provider khác giữ 0 SQL ở owner. Các số này không bao gồm middleware và không phải tổng hóa đơn request.
- `POST /api/auth/facebook/native/redeem` nhận JSON `{code, verifier}`, yêu cầu origin được phép và `X-CSRF-Token: login`; có IP rate limit. Kiểm tra verifier trước khi consume, tiêu thụ một lần với điều kiện chưa hết hạn, kiểm tra identity/account active rồi mới cấp cookie HttpOnly và DTO cùng contract native-verify. Không cache/retry mutation tự động. Mất process thì bỏ giao dịch và đăng nhập lại; không lưu verifier/token bền vững để phục hồi ngầm.
- Ngân sách phần owner, chưa tính middleware session/migration seal và rate limiter: start 1 SQL/D1; callback tài khoản cũ 6 SQL/D1 (load + load/consume + identity read/update + handoff insert), tài khoản mới thêm tối đa 3 SQL/2 lượt D1 so với tài khoản cũ. Redeem thành công 5 SQL/5 lượt D1 đã có assertion trên D1 local: 2 state reads, 1 atomic consume, 1 account/identity join, 1 session insert. Rows thực và payload byte chưa đo; key lookup được giới hạn bởi PK/identity index, không coi rows trả về là rows quét. Browser start/callback/redeem là 3 lượt HTTP tới backend, ngoài các chuyển hướng OAuth/3 Graph requests hiện có. Mở dialog/theme/tab tăng 0; không polling, callback lỗi/hủy không redeem; mỗi lần thử lại là giao dịch mới, không cache kết quả auth.
- Cần backend tương thích trước khi dùng client iOS mới. Backend cũ không có endpoint sẽ bị từ chối an toàn, không giả lập đăng nhập local hoặc tự chuyển sang SDK cũ. Chưa deploy chỉ vì source được cập nhật.
- Lưu ý ngân sách HTTP: nếu native đang trỏ Worker alias còn `APP_ORIGIN` là domain chính, bước start có thêm 1 redirect HTTP canonical trước khi tạo state (không thêm SQL ở nhánh redirect). Sửa avatar không thêm API/SQL; trình duyệt có thể tải 1 ảnh từ URL mới được hiển thị lại, đây là HTTP media riêng, không phải D1.

| Hành động | HTTP API trước → sau | SQL/lượt D1 trước → sau (auth owner) | Rows đọc/ghi | Cache/invalidation | Bằng chứng |
|---|---|---|---|---|---|
| iOS đăng nhập, identity đã có | 1 native-verify → 3 start/callback/redeem; có thể thêm 1 canonical redirect | 4/4 → 12/12; ước tính từ source, redeem 5/5 đã đo | Chưa đo rows thực; PK/identity lookups, update giới hạn user/state | Không cache auth; state 10 phút, handoff 60 giây; root session owner áp dụng kết quả | OAuth D1 regression và assertion redeem SQL; EXPLAIN local dùng PK hai bảng |
| iOS identity mới | Cùng số endpoint, không fetch từng item | Phần callback thêm tối đa 3 SQL/2 lượt D1 so với identity đã có | Chưa đo; thêm user/identity, không auto-link email | Không cache credentials | Test OAuth/provisioning cũ và handoff mới |
| Android/web đăng nhập | Giữ nguyên endpoint/luồng | Không tăng SQL của luồng cũ | Không đổi | Giữ cache/session owner | Core auth/transport và E2E cũ |
| Refresh avatar khi URL/principal đổi | 0 API thêm; có thể tải 1 ảnh media | 0 SQL thêm | 0 rows D1 thêm | Browser image cache; không polling | Component RED/GREEN và E2E avatar |

Các số owner không phải tổng hóa đơn một request: middleware load session/migration seal, rate limiter và global admission giữ nguyên owner nhưng số lần chạy tăng theo endpoint mới; tổng SQL/rows xuyên middleware chưa đo đầy đủ. Không công bố tổng chi phí bằng 12 SQL hoặc 0 rows. Provider server calls chuyển từ JWKS Limited Login sang 3 Graph calls của OAuth code flow; trang/asset Facebook trong trình duyệt do Meta quyết định, chưa đo. Không truy vấn production chỉ để đo trong nhiệm vụ local.

Role (quyền API; gate sử dụng giao diện được mô tả bên dưới):

| Năng lực | guest | user | ctv | admin |
|---|---:|---:|---:|---:|
| Đọc nội dung công khai, ghi lượt xem/lượt phát | ✓ | ✓ | ✓ | ✓ |
| Gửi bình luận và trả lời qua resource API |  | ✓ | ✓ | ✓ |
| Sync dữ liệu của chính mình |  | ✓ | ✓ | ✓ |
| Khóa tải xuống chính thức |  | ✓ | ✓ | ✓ |
| Sửa bài/chương/pháp thoại, upload media |  |  | ✓ | ✓ |
| Đọc pháp thoại private |  |  | ✓ | ✓ |
| Quét thư mục Google Drive thành album |  |  |  | ✓ |
| Xóa nội dung/media, xem contact bình luận |  |  |  | ✓ |

Role và owner luôn lấy từ session phía server. `id` owner trong body bị bỏ qua.

## Auth

| Method | Route | Kết quả |
|---|---|---|
| `GET` | `/api/session` | Session công khai và CSRF token |
| `GET` | `/api/auth/session` | Shape tương thích frontend `{ session }` |
| `GET` | `/api/auth/google?returnTo=/...` | Redirect OAuth Google PKCE |
| `POST` | `/api/auth/google/start` | Body `{ returnTo }`; trả `{ url }` |
| `GET` | `/api/auth/google/callback` | Xác minh state/nonce/audience/signature, tạo session |
| `GET` | `/api/auth/facebook?returnTo=/...` | Redirect OAuth Facebook |
| `POST` | `/api/auth/facebook/start` | Bắt đầu đăng nhập Facebook cùng origin |
| `POST` | `/api/auth/facebook/link/start` | Liên kết Facebook rõ ràng với session hiện tại |
| `GET` | `/api/auth/facebook/callback` | Hoàn tất login, link hoặc connector theo state đã bind |
| `POST` | `/api/auth/logout` | Thu hồi session và xóa cookie |
| `POST` | `/api/downloads/access` | Khóa tải xuống chính thức; body rỗng; `user/ctv/admin` được phép |
| `POST` | `/api/presence` | Heartbeat online presence; body `{ visitorId, currentPath?, sessionId?, pageviewId?, source? }`; public write same-origin |

Google và Facebook là hai provider đăng nhập. Identity mới được provision thành role
`user` và ánh xạ theo subject của provider; API không tự liên kết theo email. Khi email
Facebook trùng tài khoản hiện hữu, người dùng phải đăng nhập rồi dùng link flow rõ ràng.
Luồng username/password quản trị legacy vẫn bị loại bỏ, còn authorization tiếp tục do
role/capability server-side quyết định. Entry point và contract thực thi thuộc
`src/lib/server/http/api-handler.ts`, `src/lib/server/auth/google-oauth.ts`,
`src/lib/server/auth/facebook-oauth.ts` và auth suites trong `tests/auth/`.

`/api/downloads/access` trả `{ allowed: true, role }` khi session có capability
`downloads:use`. Website vẫn hiển thị đầy đủ danh mục công khai cho khách, nhưng
mở sách/bài đọc, mở album/phát pháp thoại và bắt đầu tu tập yêu cầu đăng nhập qua
hộp đăng nhập dùng chung. Đây là gate sử dụng trên giao diện, không phải bảo vệ
nội dung file: API đọc public và URL PDF/MP3 trực tiếp giữ nguyên quyền truy cập.
Đăng xuất đóng nội dung đang đọc và album đang mở, xóa tham số album khỏi URL,
và dừng phiên nghe/tu tập qua cleanup theo tài khoản.

`/api/presence` nhận `visitorId` dạng `^[A-Za-z0-9_-]{20,100}$`; `currentPath`,
`sessionId`, `pageviewId` và `source` là tùy chọn. Path/source được normalize;
session/pageview chỉ được ghi analytics sau khi hash khi cùng đạt pattern định danh.
API trả `{ enabled, activeCount, heartbeatIntervalSeconds, activeWindowSeconds }`.
`PRESENCE_ENABLED=false` làm API trả `enabled=false` mà không ghi D1.

### Native provider verification

`POST /api/auth/native-verify` nhận token Google/Facebook/Apple qua HTTPS native.
Server xác minh token với provider, identity và trạng thái tài khoản trước khi
phát cookie HttpOnly cùng CSRF token. Profile và role do app gửi không phải bằng
chứng đăng nhập. Web OAuth giữ nguyên GOOGLE_CLIENT_ID; native Google dùng thêm
allowlist GOOGLE_NATIVE_CLIENT_IDS (các client ID ngăn bằng dấu phẩy) do server
quản lý. Token của app ngoài allowlist vẫn bị từ chối. Biến này là client ID công
khai, không phải client secret; không thay GOOGLE_CLIENT_ID của website.

Lỗi native trả message, code và requestId an toàn. Các mã Google audience và
Facebook token/app/identity phân biệt lỗi cấu hình với phiên hết hạn hoặc bị
thu hồi; không trả token, email hay lỗi thô từ provider. Facebook SDK được logout
trước luồng đăng nhập tương tác để tránh gửi lại credential đã bị từ chối.
Mọi thay đổi verifier/allowlist phải được deploy lên backend; cài APK mới đơn
thuần không thay cấu hình server đang chạy.

Facebook iOS dùng Limited Login: cùng provider `facebook`, bổ sung `tokenType:
"limited"` và `nonce` ngẫu nhiên 32 byte dạng hex (64 ký tự), chỉ giữ trong bộ nhớ.
SDK iOS băm nonce SHA-256 thành hex; server đối chiếu claim nonce, issuer, audience
FACEBOOK_APP_ID, thời hạn và chữ ký RS256 bằng JWKS cố định của Meta (tối đa 64 KiB).
Không gọi Graph `/me` bằng JWT này. Subject vẫn đi qua owner Facebook identity
hiện có, giữ role/status, không tự liên kết email trùng. Android/app cũ thiếu
tokenType tiếp tục dùng access token và debug_token như trước. Backend tương thích
phải được phát hành trước client iOS; chưa deploy thì Limited Login chưa khả dụng.
Mỗi lần đăng nhập vẫn 1 request native-verify; iOS thêm 1 HTTP JWKS ở server,
không thêm SQL so với luồng provision Facebook thành công tương ứng.

## Resource API

Bình luận và trả lời dùng tài khoản ổn định thay vì suy đoán danh tính qua email.
Nhãn vai trò phản ánh quyền hiện tại; bình luận cũ không tự nhận nhãn quyền cao.
Owner: [`views-and-comments.js`](../src/worker/api/views-and-comments.js).
`parent_id` là ID bình luận trong cùng bài; trả lời tiếp được gom dưới gốc.
POST không trả email; GET công khai không có thông tin liên hệ.

Lượt phát album là tổng các lần phát bài, không phải số người nghe duy nhất hay
công phu. Bài bắt đầu phát được cộng một lượt; sau khi kết thúc, phát lại được cộng
ngay. Pause/resume, buffering, seek và chọn lại bài chưa kết thúc trong cùng phiên
player giữ nguyên lượt; không còn giới hạn 30 phút cho cả album. Trạng thái chu kỳ
thuộc vòng đời player trên thiết bị, không phải lịch sử nghe vĩnh viễn theo tài khoản.
Owner: [`album-plays.ts`](../src/lib/browser/album-plays.ts).

App lưu tổng lượt phát công khai trên thiết bị và dùng lại trong 72 giờ kể từ lần
tải tổng thành công. Lần đầu hoặc khi hết hạn, app tải lại khi có mạng; chỉ thay
bản lưu và mốc thời gian sau khi nhận dữ liệu hợp lệ từ server. Lỗi mạng hoặc dữ
liệu offline dự phòng giữ nguyên bản cũ. Phản hồi POST ghi nhận lượt nghe vẫn được
áp dụng ngay tại máy nhưng không gia hạn mốc tải tổng; không có polling nền.

POST dùng JSON `{ playbackId, trackUrl }`: UUID v4 mới cho mỗi chu kỳ phát; URL phải
thuộc album công khai. Gửi lại cùng UUID chỉ được tính một lần trong thời gian giữ
biên nhận 24 giờ; request lỗi dùng lại UUID, không tự sinh lượt mới. Server owner:
[`album-plays.ts`](../src/lib/server/services/album-plays.ts). Client cũ không gửi
JSON này phải tải lại trang; request thiếu/sai dữ liệu bị từ chối nhưng không chặn
âm thanh. Tổng đã ghi nhận được giữ nguyên, không tái dựng lịch sử hoặc reset số.
Offline không gửi bù lượt phát. Đây là analytics phía client có rate limit, không
phải bằng chứng chống gian lận về thời lượng đã nghe.

| Method | Route | Quyền |
|---|---|---|
| `GET`, `POST` | `/api/articles` | public read; CTV write |
| `GET`, `PATCH`, `DELETE` | `/api/articles/:id` | public read; CTV patch; admin delete |
| `GET` | `/api/articles/:id/chapters` | public read; writes đi qua allowlisted data adapter |
| `POST` | `/api/articles/:id/views` | public same-origin |
| `GET`, `POST` | `/api/articles/:id/comments` | public read; authenticated write; contact chỉ admin thấy |
| `GET` | `/api/album-plays` | public album totals, không có thông tin người nghe |
| `POST` | `/api/talks/:id/plays` | public same-origin; bài thuộc album công khai; idempotent theo playbackId |
| `GET`, `POST` | `/api/talks` | public read; CTV write |
| `GET`, `PATCH`, `DELETE` | `/api/talks/:id` | visibility server-side; admin delete |
| `GET` | `/api/talks/:id/download-size` | metadata dung lượng Drive theo album; public hoặc CTV/admin theo visibility; scope root Drive; `no-store` |
| `GET` | `/api/admin/dashboard` | admin-only summary dashboard, date filter qua `range` |
| `GET` | `/api/admin/analytics` | admin-only analytics overview, date filter qua `range` |
| `GET` | `/api/admin/community` | admin-only community overview, `period=week|month|year` |
| `GET` | `/api/admin/members` | admin-only provider-neutral member inventory; `members:manage` |
| `PATCH`, `DELETE` | `/api/admin/members/:id` | admin-only member update/delete; email immutable; role changes revoke active sessions |
| `PATCH`, `DELETE` | `/api/admin/members/google/:id` | legacy-compatible alias for `/api/admin/members/:id` |
| `POST` | `/api/admin/talks/drive-scan` | admin; body duy nhất `{ "dryRun": boolean }` |
| `GET`, `HEAD` | `/api/audio/drive/:fileId` | file phải có trong catalog; private cần CTV/admin |
| `POST` | `/api/downloads/access` | user/ctv/admin; `guest` nhận 401 |
| `POST` | `/api/presence` | public same-origin heartbeat, rate limit theo IP |
| `GET`, `PUT` | `/api/sync` | authenticated app owner |
| `GET`, `PUT` | `/api/player-sync` | authenticated owner |

### Hoạt động đọc và tu tập

| Method | Route | Boundary |
|---|---|---|
| `GET`, `PUT`, `DELETE` | `/api/reading/progress` | owner-scoped progress; mutations cần CSRF |
| `GET` | `/api/reading/progress/:kind/:id` | một progress record của owner |
| `GET`, `POST` | `/api/reading/annotations` | owner-scoped annotation collection |
| `GET`, `PATCH`, `DELETE` | `/api/reading/annotations/:id` | owner-scoped annotation lookup/mutation |
| `GET`, `POST` | `/api/practice/sessions` | owner-scoped automatic-session records |
| `POST` | `/api/practice/completed-logs` | CSRF-protected completed tool logs; maximum 20 per request; only existing campaign members receive contributions |
| `POST` | `/api/practice/sessions/:clientSessionId/complete` | hoàn tất và verify session đã bắt đầu |
| `GET` | `/api/practice/summary` | tổng hợp private của owner |
| `GET`, `PUT` | `/api/practice/copying` | bắt buộc app user; GET `?latest=1` khi vào công cụ hoặc GET danh sách/bản cụ thể khi chủ động xem; PUT chỉ khi bấm Lưu hoặc Lưu và rời, mutation giữ origin/CSRF |
| `GET`, `PATCH` | `/api/practice/progress` | dashboard/profile private và các opt-in |
| `GET` | `/api/practice/leaderboard` | public projection chỉ từ activity đã accepted và explicit opt-in; tối đa top 10 |
| `GET`, `POST` | `/api/practice/campaigns` | active campaign public; draft/create admin-only |
| `POST`, `DELETE` | `/api/practice/campaigns/:id/join`, `/api/practice/campaigns/:id/membership` | membership của owner |
| `PATCH`, `DELETE` | `/api/practice/campaigns/:id` | admin-only campaign management |
| `GET` | `/api/practice/campaigns/:id/members` | admin-only membership detail |

Chép kinh: `GET ?latest=1` trả `{ copy: null }` hoặc `{ copy: { sutraId, chapter,
runId, sourceVersion, texts, revision, savedAt, completedBlocks, complete } }` của
app user hiện tại, bằng một truy vấn có chỉ mục theo `user_id, saved_at DESC,
run_id DESC`, `LIMIT 1`. Các GET chép kinh dùng `Cache-Control: no-store`.
GET cũ với `sutra/chapter/run/cursor` và PUT giữ nguyên body/status. Client chỉ
đọc latest một lần mỗi lượt vào route/principal, hạn chờ 4 giây; nháp tự lưu
local không phát sinh PUT. Nháp khác bản máy chủ được giữ riêng trước khi mở
bản đã lưu; chưa có ACK thì không báo lưu máy chủ thành công.

Bằng chứng phiên thiền có thể bổ sung `backgroundActiveSeconds` (số nguyên không âm).
`activeSeconds` vẫn là thời gian active ở foreground, `hiddenSeconds` vẫn là toàn bộ
thời gian ẩn; trường mới phải không vượt `hiddenSeconds`. Server xác minh tổng
`activeSeconds + backgroundActiveSeconds` theo thời gian nhận thực tế và ngưỡng
phiên thiền, đồng thời giữ kiểm tra `activeSeconds + hiddenSeconds <= clientElapsedSeconds + 2`.
App cũ thiếu trường mới được xử lý là 0. Không đổi endpoint, schema hoặc idempotency.
Khi phát hành, cập nhật backend tương thích trước client: backend cũ vẫn xử lý
phần foreground nhưng chưa cộng trường background vào tiến độ được xác minh.

`GET /api/reading/annotations` dùng keyset `cursor` ổn định theo `(updatedAt, id)` và trả
`nextCursor`. Client đọc toàn bộ các trang cho “Trích dẫn của tôi” và reader theo nội dung;
không được xem giới hạn 200 bản ghi mỗi trang là giới hạn dữ liệu của người dùng.

`GET /api/reading/progress/:kind/:id` trả một trong `progress`, `tombstone`, hoặc cả hai
giá trị `null`. Tombstone chỉ chứa identity, revision/epoch và thời điểm xóa của chính owner;
client dùng nó để xóa resume cache cũ và tạo lại tiến độ với revision/epoch nhân quả mới.

`GET /api/reading/annotations/:id` luôn trả cặp `{ annotation, tombstone }`. Bản đang hoạt
động chỉ có `annotation`; bản đã xóa chỉ lộ tombstone tối thiểu `{ id, updatedAt, deletedAt }`
cho đúng owner; ID chưa từng tồn tại hoặc thuộc owner khác trả cả hai giá trị `null`. Client
dùng tín hiệu này để không nhận lại trích dẫn ẩn danh đã bị tài khoản xóa, nhưng vẫn cho phép
nhận một trích dẫn thực sự mới.

Các contract typed này không được đẩy vào legacy aggregate JSON sync vì activity có
cardinality và conflict model riêng. HTTP dispatch thuộc `handleApiRequest` trong
`src/lib/server/http/api-handler.ts`; validation/service/repository owners nằm dưới
`src/lib/domain/reading/`, `src/lib/domain/practice/` và các module cùng tên trong
`src/lib/server/services/` + `src/lib/server/repositories/`. Migration owners là
`migrations/0017-user-activity-foundations.sql` và
`migrations/0020-practice-community-achievements.sql`; Facebook scan continuation thuộc
`migrations/0021-facebook-import-scan-continuation.sql`. Repository contracts được kiểm
tra trong `tests/api/user-activity-repositories.test.js` và
`tests/api/practice-community-repository.test.js`.
`AUTOMATIC_PRACTICE_ENABLED=false` stops automatic-session start/complete writes
without making private progress or public community reads depend on browser state.
`PRACTICE_COMMUNITY_ENABLED` phải được đặt rõ thành `true` để công khai bảng xếp
hạng, chiến dịch và practice presence. Khi đặt `false` hoặc thiếu biến, các API đọc
công khai trả collection rỗng với `enabled=false`, join/leave trả
`practice_community_disabled`, còn `/api/practice/progress` và các đường xóa dữ liệu
riêng vẫn hoạt động.

### Facebook login và nhập bài

| Method | Route | Boundary |
|---|---|---|
| `POST` | `/api/integrations/facebook/connect/start` | admin-only connector consent; import flag và cấu hình phải sẵn sàng |
| `GET`, `PATCH`, `DELETE` | `/api/admin/facebook` | admin read/settings/disconnect |
| `POST` | `/api/admin/facebook/sync` | admin-triggered sync |
| `POST` | `/api/admin/facebook/imports/:id/:action` | admin moderation/retry action |
| `POST` | `/api/meta/deauthorize`, `/api/meta/data-deletion` | Meta signed callbacks |
| `GET` | `/api/meta/data-deletion/status` | trạng thái theo confirmation code |

Facebook Login chỉ cần provider consent thông thường; connector nhập bài là capability
tách biệt và cần `user_posts`. Permission này phải có Advanced Access/App Review phù
hợp trước khi bật connector. Nếu consent thiếu hoặc app chưa được cấp quyền, server giữ
login hoạt động nhưng không lưu connector token.

Importer chỉ được gọi Facebook Graph API chính thức qua
`src/lib/server/integrations/facebook-graph.ts`; scraping HTML, browser automation và
thu thập cookie Facebook đều nằm ngoài contract. Access token connector chỉ tồn tại
phía server dưới dạng ciphertext do
`src/lib/server/integrations/facebook-token-crypto.ts` sở hữu; browser và API DTO không
được nhận plaintext token. `FACEBOOK_IMPORT_ENABLED` là explicit kill switch và mặc
định `false` trong cả web/jobs Wrangler configs. Không bật flag chỉ để dùng Facebook
Login.

Route/service/repository owners lần lượt là `src/lib/server/http/api-handler.ts`,
`src/lib/server/services/facebook-integration.ts` và
`src/lib/server/repositories/facebook-repository.ts`; jobs entry ở `src/jobs/index.ts`.
Các security/integration invariants được kiểm tra trong
`tests/auth/facebook-auth.test.js`, `tests/server/facebook-integration.test.js` và
`src/jobs/index.test.ts`.

Quét Graph nhiều trang lưu cursor, mốc `since`, watermark tạm và trạng thái lỗi một
cách bền vững sau từng trang. Lần chạy sau tiếp tục đúng cursor; watermark chính chỉ
được nâng khi đã đọc đến trang cuối và không còn lỗi bài viết. Contract này cần
`facebook-import-v1` schema 21 từ migration `0021` trước khi bật web/jobs code mới.

Danh sách pháp thoại của guest/user chỉ có `visibility=public`. `private` là metadata
catalog cho CTV/admin; URL Archive.org hoặc cover vốn công khai không được mô tả như
media bí mật.

Guest/user chỉ đọc bài có `trang_thai=Hoàn thành`. Đọc `tap_noi_dung` luôn kiểm tra
trạng thái của bài cha, kể cả khi gọi trực tiếp legacy `/api/data/tap_noi_dung`;
CTV/admin giữ quyền xem nội dung đang biên tập.

`/api/articles` và `/api/talks` giữ lại các hành vi legacy đã được contract suite xác
nhận: filter `eq.*`, upsert bằng `on_conflict`/`X-Upsert-Key`, và status `200` trên
resource routes khi request hợp lệ. Hai resource collection hỗ trợ đọc phân trang bằng
`limit=1..1000` và `offset=0..1000000`; inventory quản trị lặp các trang 500 bản ghi
đến khi nhận trang cuối, nên số tổng không bị cắt ở giới hạn response mặc định.

### Bảng điều khiển quản trị

`GET /api/admin/dashboard` chỉ dành cho admin (`admin:dashboard`). Response ghép từ
D1 summary tables cho nội dung, tương tác, thành viên, traffic, `visitor_daily_presence`
và `active_visitors`. Endpoint này cần migration
`migrations/0013-admin-dashboard-analytics.sql` vì migration đó thêm các cột analytics
cho `active_visitors` và bảng unique visitor theo ngày.

`GET /api/admin/dashboard` nhận cùng query `range` với analytics, mặc định `28d`.
Khoảng ngày chỉ lọc `traffic.daily` và `traffic.rangeVisitors`; inventory, tổng thành
viên, trạng thái hệ thống và presence realtime giữ nguyên ý nghĩa. `traffic.interval`
cho biết `traffic.daily` đang chứa bucket `day` hay `month`: preset 12 tháng trả đúng
12 bucket tháng, preset `year` trả các tháng từ tháng 1 đến tháng hiện tại, còn các
preset khác đếm visitor duy nhất theo ngày từ `visitor_daily_presence`.
Tên trường `daily` được giữ để tương thích với client hiện tại. Còn
`onlineVisitorCount` trả tổng số slot active, còn `onlineVisitors` chỉ trả tối đa 50
metadata đã được chuẩn hóa: `accountLabel`, `currentPath`, `browserName`, `deviceType`,
`operatingSystem`, `role`, `isOverflow`, và timestamps.
Response không trả IP, hash, raw user-agent, session identifier, hay principal secret.

### Phân tích và cộng đồng quản trị

`GET /api/admin/analytics` và `GET /api/admin/community` cũng chỉ dành cho
`admin:dashboard`. Cả hai route đều được page server của `/admin` chặn ở server-side
trước khi fetch.

`GET /api/admin/analytics` nhận query `range`: `today`, `yesterday`, `7d`, `28d`,
`91d`, `month`, `last-month`, `year` hoặc `365d`; mặc định `28d`. Giá trị `30d`
vẫn được chấp nhận cho bookmark/API cũ nhưng không hiển thị trong menu mới. Giá trị
không hợp lệ được chuẩn hóa về `28d`. Preset `365d` đại diện cho 12 tháng lịch đã
hoàn tất gần nhất và trả đúng 12 bucket theo tháng; preset `year` cũng dùng bucket
tháng, từ tháng 1 đến tháng hiện tại; các preset còn lại trả bucket theo ngày. Response
có dạng `AdminAnalyticsData` với `interval` (`day` hoặc `month`)
và các aggregate: `daily`, `sources`, `topPages`, `devices`, `browsers`, `operatingSystems`,
`countries`, `regions`, `cities` và `metrics`. DTO chỉ chứa tổng hợp, không có raw
IP, referrer, session token, visitor hash hoặc pageview hash.
Mỗi bucket trong `daily` chứa `visitors`, `visits`, `pageviews`, `viewsPerVisit`,
`bounceRate` và `averageDurationSeconds` để sáu tab chỉ số điều khiển cùng một biểu đồ
theo ngày hoặc tháng mà không phải dựng dữ liệu phía trình duyệt.

`GET /api/admin/community` nhận query `period`, chỉ chấp nhận `week`, `month` hoặc
`year`, mặc định `month`. Response có `online` và `ranking`; `online.visitors` là
phiên bản đã sanitize của bảng online visitor từ dashboard và là nguồn cho table chi tiết
trên `/admin/community`. Ranking chỉ dùng `activeDays`, `streak`, `logCount` và
`totalsByType`, không lộ note riêng tư hay guest ranking.

### Quản lý thành viên

`GET /api/admin/members` chỉ dành cho admin với capability `members:manage` và trả
inventory từ `app_users`. `PATCH /api/admin/members/:id` chỉ nhận `name` và `role`;
email gắn với danh tính đăng nhập là bất biến ở cả UI lẫn server. `DELETE` dùng cùng
route và server giữ self-delete protection, self-role downgrade protection, cùng
last-admin protection. Trường `kind` là `member`, `accountType` là `admin` khi role
là `admin` và `member` khi không phải admin, còn `role` là `user|ctv|admin`. Contract
không suy đoán provider cho tài khoản Facebook-only hoặc tài khoản liên kết nhiều
provider. `/api/admin/members/google/:id` vẫn được nhận như alias tương thích cũ.

Online presence cũng dùng `accountType=guest|member|internal`; `member` bao gồm mọi
tài khoản người dùng đã đăng nhập, không phụ thuộc Google/Facebook. Giá trị lưu trữ
`google` trong `analytics_pageviews.account_type` là token tương thích của migration
0014 và chỉ được ánh xạ bên trong repository, không phải nhãn/DTO provider hiện hành.

`migrations/0014-admin-analytics-pageviews.sql` thêm bảng `analytics_pageviews` và
index cho pageview/session/path/last_seen. Presence heartbeat ghi analytics theo kiểu
best-effort: nếu table này chưa có, analytics write bị bỏ qua và
`GET /api/admin/analytics` trả `available=false` cùng empty state thay vì dựng số giả.
Jobs cleanup giữ `active_visitors` ở retention 24 giờ, còn `visitor_daily_presence`
và `analytics_pageviews` giữ retention 400 ngày; backlog phải làm run fail để cảnh báo
monitoring.

### Quét album Google Drive

`POST /api/admin/talks/drive-scan` chỉ đọc folder ID cố định từ cấu hình Worker;
client không được gửi folder tùy ý. Một thư mục con trực tiếp tương ứng một album và
chỉ MP3 trực tiếp trong thư mục được nhận. Response có dạng:

```json
{
  "dryRun": true,
  "counts": { "created": 0, "updated": 0, "skipped": 23, "error": 0 },
  "folders": [
    { "folderId": "...", "folderName": "...", "albumId": "...", "status": "skipped", "trackCount": 20 }
  ]
}
```

Album mới mặc định `chu_de=Pháp ngữ`, `visibility=private`. Rescan giữ nguyên album
ID, ảnh bìa, visibility, chủ đề và metadata quản trị; tên và tracks có nguồn từ Drive
được cập nhật khi fingerprint đổi. Track dùng URL same-origin
`/api/audio/drive/:fileId`; gateway hỗ trợ `Range`, `GET` và `HEAD`, không phục vụ
file ID ngoài catalog, và trả 404 cho guest/user nếu album private.

`POST /api/downloads/access` là gate cho file tải chính thức từ UI. Endpoint không
nhận body, chỉ kiểm tra capability `downloads:use` và same-origin CSRF. Điều này
không thay đổi quyền truy cập API public hoặc URL media trực tiếp; gate đăng nhập
khi đọc/nghe trên website được thực hiện riêng tại các entry point giao diện.

`POST /api/presence` là heartbeat online. Worker gộp một browser theo `visitorId`,
đếm active visitor trong window 120 giây, heartbeat mặc định 60 giây và rate limit
per-IP 30/phút qua `PRESENCE_RATE_LIMITER`. `currentPath`, `sessionId`, `pageviewId`
và `source` là tùy chọn; server chỉ ghi đường dẫn/nguồn đã normalize, identifier đã
hash và metadata trình duyệt đã được phân loại, không ghi IP/hash thô ra response.
Một network được giữ tối đa 20 visitor slot active; lượt vượt ngưỡng
được gộp vào một slot overflow để bảo vệ quota. Batch D1 tái sử dụng slot đã inactive
và throttle các heartbeat thông thường; đổi danh tính hoặc ẩn hoạt động tu tập
không được giữ lại thông tin công khai cũ chỉ vì throttle. Quy tắc timestamp,
throttle và quyền hiện tại thuộc
[`presence-repository.ts`](../src/lib/server/repositories/presence-repository.ts).
Analytics heartbeat write
được thực hiện best-effort ở cùng path này; nếu `analytics_pageviews` chưa được áp
dụng thì write sẽ bị bỏ qua để presence không bị kéo xuống. Cron `purgeExpiredVisitors`
dọn `active_visitors` sau 24 giờ và drain tối đa 10 batch × 500 hàng
`visitor_daily_presence` và `analytics_pageviews` quá 400 ngày. Nếu còn backlog,
jobs trả `hasMore=true` và fail để monitoring cảnh báo; analytics không được âm thầm
lưu vô thời hạn. Số online là giá trị gần đúng và có thể thấp hơn trên NAT lớn.

DTO bình luận công khai chỉ gồm `id`, `bai_viet_id`, `ten`, `noi_dung`, `tao_luc`.
`dien_thoai` và `email` chỉ trả cho admin, không ghi vào log.

## Adapter tương thích dữ liệu

Frontend cũ có thể dùng `/api/data/:table` trong lúc chuyển đổi. Allowlist:

- `baiviet`
- `tap_noi_dung`
- `luot_xem` (GET cho read compatibility; `POST` là đường same-origin public view increment)
- `binh_luan`
- `phap_thoai`
- `user_sync_data`
- `pt_player_sync`

Hỗ trợ `GET`, `POST`, `PATCH`, `DELETE` theo capability ở trên. Query chỉ hỗ trợ:

- `select=*` hoặc danh sách cột allowlist;
- filter `column=eq.value`;
- `order=column.asc|desc`;
- `limit=1..1000`;
- `on_conflict=column[,column]` cho upsert.

Mutation `PATCH`/`DELETE` bắt buộc có filter; delete luôn admin-only. `user_sync_data`
và `pt_player_sync` luôn ghi/đọc owner từ session, bất kể query/body gửi ID gì.
`/api/data/tap_noi_dung` là đường viết allowlisted cho nội dung chapter; resource
`/api/articles/:id/chapters` chỉ đọc.

Khi `AUTOMATIC_PRACTICE_ENABLED=true`, nhật ký mới phải đi qua session tự động:
`POST`/`PATCH /api/data/user_sync_data` từ chối trường `practice_logs` với
`409 legacy_practice_write_disabled`, kể cả upsert hoặc một phần tử trong batch.
Đây là cùng ranh giới retire manual write của `/api/sync`, không phải mở rộng
quyền của adapter. Auth/CSRF vẫn chạy trước guard; lịch sử `GET` và các trường
không phải manual practice giữ tương thích. Khi flag không bật, hành vi legacy
vẫn được giữ. Chủ sở hữu: [compatibility handler](../src/worker/api/data.js) và
[sync service](../src/lib/server/services/sync.ts).

JSON columns được trả thành JSON value. Các reference `covers/`, `content/`, `pdfs/`
được resolve với `MEDIA_PUBLIC_BASE_URL` tại response boundary.

`/api/data/luot_xem` POST same-origin vẫn là compatibility path cho guest surface;
generic table writes không được mở rộng ngoài contract trên.

## Media

### Upload

`POST /api/media` chỉ chấp nhận raw stream body, CTV/admin. Request cần
`Idempotency-Key` và `Content-Length` hợp lệ; `multipart/form-data` trả `415`.

Raw stream dùng:

- `X-Media-Prefix`: `covers`, `content` hoặc `pdfs`;
- `X-File-Name`: tên hiển thị được URI-encode thành ASCII ở client, rồi decode và
  chuẩn hóa tại server; client ASCII cũ vẫn tương thích;
- `X-Content-SHA256`: SHA-256 dạng base64url;
- `Content-Type` phải khớp prefix;
- body từ 1 byte đến 50 MB.

Worker tạo immutable key, ghi `media_operations` ở trạng thái `pending`, upload R2,
sau đó batch D1 thành `media_objects` + `applied`. Khi upload, verification hoặc
bước D1 sau upload lỗi, Worker ghi ledger lỗi và cố rollback R2 ngay; cron
reconciliation dọn phần còn lại nếu rollback không hoàn tất.

### Read và delete

- `GET /api/media/:objectKey`: request mới đến media service chỉ trả object còn
  active; response public đã cache không chứng minh manifest vẫn active. URL
  canonical production được resolve qua `MEDIA_PUBLIC_BASE_URL`
  (`https://media.quangtu.vn`). Custom domain R2 phục vụ object trực tiếp, nên URL
  đã biết có thể còn đọc được trong thời gian giữ tombstone cho đến khi purge.
- `DELETE /api/media/:objectKey`: admin, cần `Idempotency-Key`.

Delete đánh dấu manifest `deleted_at` và operation `tombstoned` trước. R2 object được
giữ ít nhất 30 ngày (`purge_after`) để có thể rollback; endpoint không xóa vật lý ngay.
Trigger D1 bảo đảm một object không thể bị tombstone khi còn bài viết đang tham chiếu,
đồng thời chặn bài viết mới tham chiếu object đã tombstone hoặc không tồn tại.

Tombstone không thu hồi tức thời các byte public đã được phân phối qua cache hoặc
R2 trực tiếp. Khi kiểm chứng delete, phải phân biệt cache hit với request mới đến
[media service](../src/lib/server/services/media.ts): request mới vẫn phải trả
`404` nếu [manifest không còn active](../src/lib/server/repositories/media-repository.ts).
Đây là ranh giới cache của media public, không phải ngoại lệ cho dữ liệu private
hay thay đổi chính sách cache.

Drive credential/listing failures preserve their declared 5xx status and machine-readable
code/message at the API boundary instead of flattening into a generic client error.

## Tương thích dữ liệu playback và thư viện audio

D1 chuẩn hóa playback thành các item `state`, `position` và `recent` theo từng album
trong `player_sync_items`. Trigger
nhập dữ liệu từ cả `user_sync_data` lẫn owner `google_<appUserId>` của
`pt_player_sync`, chọn item mới hơn theo `savedAt`/tombstone và dựng lại cả hai
representation. Migration chụp cả hai bảng trước khi reconcile nên không làm mất
state mới hơn nằm khác bảng; metadata practice/bookmark/listened vẫn được giữ riêng.

Thư viện `favorite` và `listen_later` dùng cùng convergence boundary để tồn tại qua
thiết bị mà không biến audio offline thành dữ liệu cloud. Executable owners là
`src/lib/browser/audio-sync.ts`, `src/lib/server/services/sync.ts` và
`migrations/0018-audio-library-and-speaker.sql`; offline audio vẫn thuộc IndexedDB
owner `src/lib/browser/offline-audio-database.ts`.

## Rate limit mặc định

- Bình luận: 3/phút theo article + IP hash.
- Lượt xem: 30/phút theo article + IP hash.
- Upload: 2/phút theo principal.
- Presence: 30/phút theo IP hash, limiter `PRESENCE_RATE_LIMITER`, stable dù visitorId đổi.

Binding vắng mặt trong unit test local thì limiter fail-open; staging/production phải
có đủ bốn binding. Response vượt ngưỡng là `429 rate_limited`.

## Deployment gate

Trừ khi `MIGRATION_SEAL_REQUIRED=false` được đặt rõ cho môi trường local dùng một lần,
mọi API ngoài health trả `503 migration_unsealed` cho tới khi view
`sealed_migration` có một migration run đã xác minh và seal.

## Sổ quán chiếu cộng đồng — contract hiện tại 21/11/2026

Nguồn: `src/lib/contracts/mindful-community.ts`, `src/lib/contracts/community-moderation.ts`,
services/repositories `mindful-community`, `mindful-moderation`, `admin-community-moderation`.
Schema mới `0046-mindful-review.sql` chỉ được áp dụng/kiểm tra local trong nhiệm vụ này;
chưa migrate hoặc deploy production. Schema nền và các API cũ được giữ tương thích.

| Method | Route | Contract |
|---|---|---|
| GET | `/api/practice/mindful-posts?kind=repentance` | `kind=repentance|good_deed`, `period=today|all`, `mine=1` cần đăng nhập, `after` opaque cursor; `{enabled,items,nextCursor}`, tối đa20bài |
| POST | `/api/practice/mindful-posts` | app user + origin/CSRF + rate admission; `{clientPostId,kind,nickname,content}` → `{post,accountLocked,accountLockReason}`; unique owner/clientPostId, tối đa2bài/ngày Việt Nam, gồm cả bài đã gỡ |
| GET | `/api/practice/mindful-posts/:id/reactions` | `{items,nextCursor}`, tối đa20lời mẫu; nickname/text/templateId/createdAt, không principalID |
| POST | `/api/practice/mindful-posts/:id/reactions` | app user + origin/CSRF; `{templateId,nickname}` → `{postId,reactionCount,viewerReacted:true,templateId}`; retry giữ tương tác đầu, không tăng count |
| DELETE | `/api/practice/mindful-posts/:id` | owner hoặc admin + origin/CSRF; xóa nội dung/biệt danh, đánh dấu removed, tăng review revision; `{removed:true}`; vẫn cho gỡ khi flag tắt |

Public reads giữ gate `PRACTICE_COMMUNITY_ENABLED`: tắt/thiếu trả collection rỗng,
0SQL nghiệp vụ; gửi bài/tương tác trả503`practice_community_disabled`. Nickname/content
là input có giới hạn, hiển thị như văn bản; không lấy tên/email/avatar thật làm DTO công khai.
Template lời nguyện chỉ nhận allowlist khớp loại bài, không nhận lời nguyện tự gõ.
Comment/profile/report cũ không đổi, report chưa mở rộng sang bài quán chiếu.

### Chờ duyệt48giờ, chính sách và dữ liệu riêng

Bài mới hợp lệ nhận `status='hidden'`, `reviewState='pending'`, hạn server
`reviewDueAt=createdAt+48giờ`. Admin duyệt thì công khai ngay; từ đúng hạn48giờ,
bài còn pending với `policy_state='clear'` được coi là công khai ngay trên mọi read,
reaction và inbox dù cron chưa materialize. Từ chối/gỡ trước hạn giữ bài không công khai;
CAS ngăn quyết định cũ ghi đè quyết định admin hoặc cron đã thắng.

Giữ nguyên enum status cũ `published|hidden|removed` và mọi field cũ. Field thêm
`publishedAt` được phép trong DTO public; `reviewState,reviewDueAt,reviewRevision,
reviewReason,policyCode` chỉ thuộc DTO chính chủ/admin. `accountLocked,accountLockReason`
ở cấp receipt POST, không nhét vào `post` public hoặc feed người khác; không trả ownerID,
email, session hay nội dung nhật ký riêng. `mine=1` có thể hiển thị pending/rejected của
chính mình; GET bài từ thông báo vẫn yêu cầu chính chủ và bài đang công khai hiệu lực.

Classifier chỉ xử lý các lời mời/kêu gọi trực tiếp theo quy tắc đã kiểm thử:
`fundraising_solicitation`, `political_mobilization`, `superstition_promotion`.
Không đồng nhất một từ khóa trong lời sám hối, phủ định hoặc trích dẫn cảnh báo với
hành vi mời gọi; đây không phải bảo đảm phân loại ngữ nghĩa100%. Bài được chặn bị gỡ
và xóa body ngay, lưu reason/policy code/content hash trong audit; tài khoản không phải
admin bị suspended và các session đang hoạt động bị thu hồi trong cùng batch nguyên tử.
Không tự khóa admin, kể cả admin cuối cùng; bài vi phạm của admin vẫn bị gỡ.
Không quét hoặc kết luận lại lịch sử cũ để tự khóa tài khoản.

Bài có sẵn trước0046 giữ trạng thái/hiển thị cũ, không hồi tố duyệt lại. Writer cũ chèn
bài sau migration được trigger cách ly hidden/pending với policy unknown: admin vẫn
thấy và có thể duyệt thủ công, không tự công khai sau48giờ khi chưa phân loại.
DELETE cũ giữ1UPDATE tương thích, không thêm audit quyết định; admin queue dùng PATCH
có revision/CAS/audit dưới đây. Không xóa dữ liệu tu tập/offline riêng để sửa trạng thái bài.

### Kiểm duyệt quản trị và snapshot trước xác nhận

Admin-only: guest401`authentication_required`, user/CTV403; mutation giữ origin/CSRF.
Các queue comments/profiles/reports cũ giữ API, action và dữ liệu hiện có.

| Method | Path | Input / response |
|---|---|---|
| GET | `/api/admin/community/moderation?kind=mindful` | `state=pending|published` (mặc định pending), `postKind=repentance|good_deed` tùy chọn, `after`, `limit<=50`; `{items,nextCursor,summary:{pending:{count,capped},published:{count,capped}}}` |
| PATCH | `/api/admin/community/moderation/mindful/:id` | `{action:'approve'|'reject'|'delete',revision,reason?,operationId?}` → `{updated:true}`; reject cần reason; UI xác nhận delete bài đã đăng; stale/different operation trả409 |
| POST | `/api/admin/community/moderation/mindful/approve-all/prepare` | `{operationId,postKind?}` → `{operationId,cutoff,summary:{count,capped},expiresAt}`; chuẩn bị trước khi mở dialog xác nhận |
| POST | `/api/admin/community/moderation/mindful/approve-all` | `{operationId,cutoff,after?:string|null,postKind?}` → `{updated,conflicted,nextCursor,cutoff,operationId}`; counts theo chunk, tối đa100bài/chunk, `nextCursor:null` là xong |

Count chính xác0..99; từ100 trở lên trả `count:99,capped:true`, UI hiển thị99+.
GET tính cả hai badge trong cùng query/batch theo bộ lọc loại bài, không gọi GET thứ hai
chỉ để lấy badge, không COUNT toàn lịch sử. Item mindful giữ envelope queue cũ và thêm
`mindfulKind,publishedAt,reviewDueAt,reviewState,reviewReason,policyCode`.

Prepare lưu server cutoff, bộ lọc, actor và submission-audit fence bền vững trước khi
mở xác nhận; count tại OPEN được lưu cùng operation. Hủy không đổi bài nào; operation
hết hạn sau24giờ và được cleanup theo lô. Confirm duyệt toàn bộ pending khớp snapshot,
kể cả ngoài trang đang xem; submission mới cùng timestamp vẫn bị fence loại trừ.
Pagination dùng createdAt thực, deadline chỉ quyết định điều kiện pending, không suy
ngược createdAt từ deadline của dữ liệu hiện có.

Client giữ operationId/cutoff/filter/after khi lỗi một phần; chỉ người dùng chủ động
resume, không tự retry mutation thất bại. Replay đúng chunk vừa hoàn tất trả receipt
cũ và không ghi lại; client không cộng count receipt lần hai. Sai actor/filter/cutoff,
operation hết hạn hoặc cursor/operation conflict trả409. CAS từng bài trong chunk
được phản ánh bằng conflicted cùng updated, không tự retry để che thay đổi. Một quyết định
đơn cùng operationId/payload có thể nhận lại acknowledgement; revision cũ của operation
khác không được ghi đè. Native chỉ mở PATCH mindful/:id và đúng hai POST trên; các
hạn chế ghi quản trị khác giữ nguyên. Thông báo admin dùng GET hiện có, thêm tối đa20
`pending_mindful`, link `/admin/community?moderation=mindful`, không fanout write/poll mới.

### Ngân sách trước → sau và phạm vi bằng chứng

Bảng tính SQL nghiệp vụ trực tiếp và trigger; session/schema seal/rate admission nằm
ở owner cũ, không gộp các số này thành tổng chi phí request. SQL/roundtrip dưới đây được
đối chiếu source; localD1 tests đếm batch/statement gửi vào và kiểm tra dữ liệu/CAS,
không phải trace số statement nội bộ hoặc metadata vật lý. Các cap là số candidate/item
được xét/trả, không phải `meta.rows_read`; entries index bị lọc, JOIN/index writes và
session bị thu hồi có thể làm metadata vật lý lớn hơn. Chưa đo metadata0046 production.

| Hành động | HTTP / lượt D1 trước → sau | SQL trước → sau | Ghi/cap và bằng chứng |
|---|---|---|---|
| Feed/cache miss, reactions page |1GET/1 → giữ nguyên|1 →1|Public feed hai nhánh indexed tối đa21candidate/nhánh, outer21 để trả20/cursor; không lookup từng card; cache hit không thêm HTTP |
| POST hợp lệ mới |1POST/1batch → giữ nguyên|2 →2 trực tiếp +1submission trigger =3|2logical rows: post+submission audit; batch2 được assert trên localD1, không đồng nghĩa2SQL thực hoặc2rows_written vật lý |
| POST bị policy chặn |1POST/1batch → giữ nguyên|2 →5 trực tiếp +1submission trigger =6|Post+2audit (submission/decision); có thể thêm user và các session active của user, không phải mỗi loại chỉ1physical row; retry không thêm post/audit hoặc khóa lại |
| Tương tác mới/retry |1POST/1batch → giữ nguyên|3 trực tiếp +projection trigger khi INSERT mới → giữ nguyên|Unique reaction/cached count/inbox giữ contract; retry không tạo projection nữa |
| DELETE chính chủ/admin cũ |1DELETE/1 → giữ nguyên|1 →1|UPDATE theo PK, thêm review state/revision, không thêm audit row; khác PATCH kiểm duyệt |
| Admin mindful GET queue |0 →1GET/1batch|0 →2|Page+hai tập đếm mỗi tập bounded100; các nhánh nguồn cũng có LIMIT; số trả không chứng minh physical rows_read |
| Admin approve/reject/delete đơn |0 →1PATCH/1batch|0 →3|UPDATE post +INSERT audit +SELECT acknowledgement; ghi1post và thêm tối đa1audit logical row, replay không áp lại quyết định |
| Prepare OPEN |0 →1POST/1batch|0 →2|INSERT operation/count/fence +SELECT receipt;1operation row mới,0post decisions; retry giữ snapshot/count |
| Confirm/resume một chunk |0 →1POST/2lượt D1|0 →4|1scoped operation/candidate read +batch3: UPDATE theo tập, INSERT audit theo tập, UPDATE receipt; xét<=100bài và lấy thêm1 để xác định cursor; không N+1 |
| Replay/concurrent chunk |0 →1POST|1receipt lookup; concurrent CAS loser có thể thêm1PK read|Không ghi lại; query lookup có bounded candidate subquery, không coi là1physical row đọc |
| Admin notifications hiện có |1GET/2 →1GET/3|2 →3|Thêm1query bounded20; tối đa50notice trả về thay30, không tương đương50rows_read |
| Scheduled materialize/cleanup |0HTTP; thêm2lượt D1 khi nhánh cron cũ chạy|+batch2 publish/audit +1cleanup SQL|Mỗi lượt<=100bài due clear và<=100operation hết hạn; read đã công khai đúng48giờ, không phụ thuộc cron chạy đúng phút |

SQL batch/cap/CAS/replay được kiểm tra ở localD1 trong `tests/api/mindful-review.test.js`;
route tests ở `tests/server/admin-mindful-moderation-routes.test.js`. Budget3query của
admin notices và native allowlist có unit/mock assertions; chúng không đo rows thực
hoặc thay thế kết quả core/E2E/native. Metadata vật lý lịch sử0043 nêu bên dưới là mốc
fixture riêng, không phải số đo lại0046. Kết quả chạy cụ thể theo log coordinator.

Rollout chỉ sau khi được phép với backend/dữ liệu dùng chung: backup/áp dụng migration,
triển khai đồng bộ mọi read/write endpoint và jobs dùng chung, rồi mới phát hành client.
Không chỉ nâng một writer hoặc chờ cron để che read cũ. Bản native cũ giữ enum/field cũ
nhưng chưa có pending/48h/account-lock banner, cần cập nhật client để có UX đã duyệt;
không dùng tính tương thích JSON để tuyên bố UX bản cũ đã được xác minh. Nhiệm vụ này
không áp dụng0046 hay deploy production, không sửa dự án tutam-main.

### Bộ lọc thời gian cộng đồng — Today/All

`GET /api/practice/mindful-posts` nhận thêm query tùy chọn
`period=today|all`. Thiếu query hoặc `period=all` giữ nguyên hành vi trước;
giá trị khác trả400`invalid_mindful_period`. Áp dụng cho cả hai loại bài và
`mine=1`; mine tiếp tục gồm cả hai loại bài của đúng principal.

- Today dùng ngày Việt Nam phía server (`Asia/Ho_Chi_Minh`, UTC+07), từ00:00
  inclusive đến00:00ngày tiếp theo exclusive. Không lấy timezone/ngày client.
- Public dùng thời điểm công khai hiệu lực (`publishedAt`, kể cả deadline auto48h),
  chính chủ dùng createdAt; sort giảm dần kèm ID khi trùng timestamp. Today dùng cùng
  thời điểm tương ứng cho biên ngày. Cursor vẫn opaque, client reset khi đổi filter;
  trang có thể ít item do block/account nhưng vẫn có cursor, không tự quét để lấp đầy.
  All không giới hạn ngày, feed không thêm COUNT/badge query.
- Ngân sách trước→sau: cold feed1HTTP→1HTTP, owner1D1/1SQL→1D1/1SQL;
  cache hit trên client0HTTP nếu dữ liệu hiện có đủ điều kiện. Middleware/auth
  hiện có không thay đổi. Biên ngày được bind trong cùng SQL;0046 bổ sung index cho
  publication/review, không thêm query lấy ngày hoặc lookup từng item.
- Test localD1 kiểm tra EXPLAIN và các biên ngày/pagination. Những số đo fixture
  filter cũ trước0046 không phải quota production hoặc bảo đảm read=20; xem ngân
  sách hiện tại phía trên và log test thay vì suy rows_read từ số item.
- Tests bao gồm hai loại bài, đúng hai biên00:00VN, qua ngày, newest-first,
  stable cursor pagination, All/legacy requests, mine isolation, block/suspended
  và feature-disabled0SQL. Response DTO và tính duy nhất tương tác không đổi.
- Chưa triển khai production trong tác vụ filter. Backend tương thích phải được
  deploy theo quyền riêng trước khi phát hành client bật Today; backend cũ có
  thể bỏ qua query mới và trả All. Không dùng kết quả local để khẳng định bộ
  lọc đã có trên production.

### Thông báo tương tác cộng đồng — chỉ sự kiện mới

Migration bổ sung `0043-mindful-reaction-inbox.sql` đã được duyệt riêng và áp dụng
production ngày 09/11/2026. `mindful_reaction_inbox` dùng `WITHOUT ROWID`, FK
cascade tới reaction/người nhận và index `(recipient_id,created_at DESC,reaction_id DESC)`.
Trigger INSERT reaction tạo projection cho chủ bài, bỏ tự tương tác. Không có
backfill: tương tác có trước lúc áp dụng migration không sinh thông báo.
Backend cũ vẫn INSERT reaction theo contract cũ và trigger vẫn tạo projection;
retry unique `(post_id,owner_id)` không tạo reaction/projection thứ hai.

| Method | Path | Contract |
|---|---|---|
| GET | `/api/practice/mindful-notifications?after=<cursor>` | app user; `{enabled,items,nextCursor}`; mỗi item chỉ có `id,postId,kind,nickname,templateId,text,createdAt` |
| GET | `/api/practice/mindful-posts/:id` | app user sở hữu bài; `{post}` theo MindfulPost hiện có; người khác hoặc bài ẩn/gỡ trả404, chưa đăng nhập401, flag tắt503 |

GET bài nhận thêm `reactionId` tùy chọn để mở đúng lời nguyện dù đã nằm ngoài
20tương tác đầu. Khi có query, response thêm `notification:MindfulNotification|null`;
không có query vẫn trả đúng `{post}`. Lookup reaction bằng PK/projection người
nhận trong cùng1SQL bài hiện có, không thêm GET hoặc dò phân trang. ID sai trả400;
reaction không tồn tại, thuộc bài/người nhận khác, tự tương tác, bị chặn hoặc tài
khoản không active trả `notification:null` khi bài chính chủ vẫn khả dụng. Bài
ẩn/gỡ hoặc không chính chủ tiếp tục404, không tiết lộ nickname/context bị ẩn.

Inbox scope luôn lấy từ session, không nhận recipient tùy ý. CTE materialized lấy
tối đa21 candidate bằng index trước JOIN; chỉ xét20 candidate để trả trang và
dùng candidate21 xác định `nextCursor`. Cursor là opaque tuple timestamp/ID,
`(created_at,reaction_id)` giảm dần; lấy mốc candidate cuối đã xét, không lấy bài
hiển thị cuối. Vì vậy trang có thể ít hơn20 item hoặc rỗng mà vẫn có cursor.
Không tự quét tiếp để lấp trang, không COUNT tổng/unread, không lookup theo từng
item. Mỗi trang chỉ1SQL. Đọc dùng publication predicate48h hiện tại cùng active, self và
reactor bị người nhận chặn; không trả tên thật/email/avatar/nội dung bài hay
principal ID. Gỡ/ẩn bài hoặc khóa/xóa tài khoản làm sự kiện biến mất khi đọc;
xóa reaction/bài/tài khoản cascade projection. Flag tắt trả inbox rỗng với
`enabled=false` và0SQL nghiệp vụ. GET response tiếp tục `no-store`/request ID.

| Hành động | HTTP mới | D1/SQL nghiệp vụ | Chi phí và cache |
|---|---:|---|---|
| Session sẵn sàng, inbox cache miss |1GET|1lượt D1/1SQL|Tối đa21 raw candidate rồi point JOIN; không đồng nghĩa21rows_read |
| Mở chuông cache còn hạn hoặc đánh dấu đã đọc |0|0/0|Read IDs local theo principal; không ghi server |
| Xem thêm chủ động |1GET|1/1|Cursor kể cả trang trước rỗng; không tự drain |
| Mở bài từ thông báo, cache miss |1GET bài; tối đa thêm1GET reactions|Mỗi GET1D1/1SQL|Không dò phân trang feed; dùng cache khi có |
| Tương tác mới/retry |Giữ1POST|Giữ1batch/3SQL top-level; INSERT mới thêm1SQL nội bộ trigger|Không refetch feed/inbox theo từng reaction |

Các GET mới đi qua middleware cũ: warm migration cache cộng1SELECT session khi có
cookie, tức tối đa2SQL/lượt GET gồm nghiệp vụ; cold seal cộng thêm2SQL. Không thêm
session refresh vào UI tĩnh. Local D1 fixture đo batch reaction mới trước0043 ghi6
rows_written, projection rowid ghi9; bản cuối WITHOUT ROWID ghi8 (reaction INSERT7,
counter UPDATE1). Đây là metadata local bao gồm index, không phải số đo production.
Retry batch không ghi; trigger không chạy lại khi INSERT bị unique conflict.
Ngân sách SQL phải tính trigger bổ sung, không gọi toàn bộ thao tác chỉ có3SQL.
Rows_read thực tế phụ thuộc index/JOIN và được kiểm tra theo fixture, không suy ra
từ số item trả về. Read/unread chỉ local cho các item đã tải, không phải tổng số
chưa đọc trên server hoặc đồng bộ đa thiết bị. Không polling/push nền.

Kiểm chứng tại `tests/api/mindful-notifications.test.js`: RED endpoint trước sửa;
D1 migration future-only, retry/self/cascade, DTO privacy, owner/guest/flag,
hidden/block/suspended, empty filtered page/cursor cùng timestamp, EXPLAIN index
và delta ghi projection thực đo. Chưa migrate/deploy production trong tác vụ này.

### Đồng bộ đã đọc thông báo (09/11/2026)

`GET /api/notifications/read-state?ids=<CSV>` trả `{readIds:string[]}` của chính
app user; tối đa100 mã ASCII, mỗi mã<=128 ký tự, query encoded<=6000.
`POST /api/notifications/read-state` nhận `{ids:string[]}` với cùng giới hạn,
trả các mã đã xác nhận; yêu cầu origin/CSRF và rate admission. Cả hai no-store;
guest401. INSERT từng lô dùng json_each/ON CONFLICT DO NOTHING: hai thiết bị
chỉ hợp thêm trạng thái đọc, retry không đổi timestamp hoặc tạo trùng.

Migration0045 đã được người dùng duyệt riêng và áp dụng production sau verified
backup ngày09/11/2026, version c2bf4ef6-dd8b-4254-aaaa-1722140ea30d. Bảng
notification_read_receipts dùng WITHOUT ROWID, PK(owner_id,notification_id),
index(owner_id,read_at DESC,notification_id), cascade khi xóa tài khoản. Không
backfill toàn DB, không lưu nội dung thông báo hay nhật ký riêng. DDL
notification_state IF NOT EXISTS giữ nguyên schema web cũ, chỉ tạo khi local/mobile
chưa có; GET/PUT /api/notifications/state vẫn giữ collapsedDate/readIds và đọc
receipt mới (100 receipt gần nhất). GET mới hợp legacy read_ids của cùng owner.

| Hành động | HTTP trước → sau | SQL nghiệp vụ tăng thêm | Rows/caching và bằng chứng |
| --- | --- | --- | --- |
| Màn đầu tài khoản thường / admin, <=100 mã | 1→2 / 2→3 | +1 SELECT indexed | <=100 receipt point lookups +1 legacy row/<=100 phần tử JSON; rows_read thực tế chưa đo |
| Mở chuông / app trở lại foreground | thêm1 GET/lô<=100 | +1 SELECT/lô | force refresh đọc; effect lặp dùng root QueryClient60s không tăng HTTP/SQL khi cache hit |
| Đọc một / Đọc tất cả đang tải | 0→1 POST/lô<=100 | +1 INSERT SELECT/lô | <=100 receipt mới +index; retry DO NOTHING; rows_written thực tế production chưa đo |
| Khách / chỉ đổi CSS, icon, đuôi, theme | 0→0 mới | +0 | trạng thái guest giữ local; atlas có sẵn, không thêm polling/session endpoint |
| Web cũ GET/PUT state | HTTP giữ1 | GET giữ1 SQL; PUT thêm1 INSERT receipt | GET tối đa2 legacy rows+100 receipt; PUT legacy batch giữ nguyên, thêm1 lượt D1/SQL cho receipt |

Số SQL trên là phần nghiệp vụ; middleware/session seal/cache có chi phí auth
hiện hữu riêng theo contract auth, không coi tổng cold request là1SQL. ID/query
được chia lô theo cả độ dài encoded và số lượng, không N+1 từng card. Local read IDs
cũ chuyển vào pending namespace cùng tài khoản một lần; tối đa2 lô ghi/trigger,
phần chưa gửi giữ trên máy; chuyển account/logout chặn ghi muộn và bỏ cache owner cũ.
Đọc trên máy A phản ánh ở B khi mở chuông/quay lại app; không hứa realtime khi B để yên.
API tests kiểm tra owner isolation/CSRF/rate/concurrent union/retry/index/cascade và
bridge legacy; E2E hai context độc lập dùng API D1 local thật cho receipts, inbox
synthetic để tránh hạn mức/lịch sử fixture. Không tạo nội dung community ở production.
