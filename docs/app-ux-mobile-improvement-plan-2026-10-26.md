# Kế hoạch rà soát và cải tiến Tu tập

Ngày: 26/10/2026, giờ Việt Nam. Phạm vi: UX/UI và kỹ thuật mobile trên codebase hiện tại; kế hoạch cho web, Android, iOS.

> Quyết định tiếp nối: thiết kế **ảnh giao diện trước**, người dùng chọn/chỉnh và duyệt ảnh các màn, rồi mới lập kế hoạch code cụ thể theo ảnh đã duyệt. Tài liệu này giữ vai trò báo cáo audit và danh sách đề xuất, chưa phải thiết kế được chọn hoặc lệnh triển khai UI. Ba hướng ảnh trang chủ ban đầu lưu tại `docs/design-concepts/2026-10-26/`; chưa có hướng được chọn.

**Kết luận:** nên ưu tiên sửa khả năng phục hồi dữ liệu và các lỗi tương tác nhỏ trước khi mở rộng tính năng. Đã kiểm chứng tràn ngang hộp thoại thiền và vùng chạm nhỏ trên bản web local; source cho thấy rủi ro báo làm mới thành công sai, cache Pháp thoại không nhận sửa/xóa, và catalog bị giới hạn mà chưa phân trang phía public. Không có đủ bằng chứng để kết luận app production mất dữ liệu hoặc cả ba nền tảng đã ổn định.

Trạng thái mới nhất: **đã triển khai nút cập nhật thủ công và bốn tối ưu D1 tại mục 8–9**, kiểm thử và sync Android. Backend và index 0037 đã phát hành production ngày 27/10/2026, xem mục 10. Các đề xuất audit khác bên dưới vẫn là kế hoạch, chưa triển khai. Giữ Svelte 5/SvelteKit 2, Capacitor 7, Cloudflare, nhận diện kem/vàng/nâu và màu tím riêng của thiền. Không nâng major hay thêm dependency.

## 1. Phương pháp và giới hạn

- Đọc `AGENTS.md`, `getdesign.md`, kiến trúc, API contract, code standards, deployment guide, bản đồ code và log bàn giao gần nhất/liên quan. Đối chiếu source hiện tại; không lấy kết luận cũ làm bằng chứng mới.
- Kiểm tra trực tiếp bằng trình duyệt trong app, runtime `npm run dev:vite`, binding local; không chạy migration, production-remote, deploy hoặc native sync.
- Mobile: viewport 375×812. Desktop: 1440×1000. Có ảnh sáng/tối của hộp thoại thiền; không có ma trận đầy đủ mọi màn × mọi theme × mọi viewport.
- Phiên trình duyệt có dữ liệu local từ trước. Không xóa cache/tiến độ, không tạo tài khoản, không sửa dữ liệu người dùng. Catalog local trống; không coi đây là lỗi production hoặc bằng chứng production không có sách/album.
- Chưa đăng nhập thật, chưa kiểm tra admin/CTV, chưa nghe/đọc nội dung đầy đủ, chưa test offline→online hoặc native trên thiết bị thật. Bàn phím ảo, màn khóa, quyền hệ điều hành và VoiceOver/TalkBack còn phải kiểm tra.
- Dùng Product Design Audit cho bằng chứng giao diện; `capacitor-app-development` trong `.claude/skills/` cho rà soát khác biệt nền tảng. Không cài hoặc liên kết skill mới.

### Phân loại bằng chứng

| Nhãn | Ý nghĩa |
|---|---|
| Đã đo UI | Quan sát/đo DOM và ảnh trong phiên này; chỉ áp dụng môi trường đã kiểm tra |
| Xác định từ source | Nhánh code hoặc cấu hình cụ thể; cần test tái hiện trước khi sửa hành vi |
| Rủi ro cần xác minh | Chưa đủ runtime/dữ liệu/thiết bị để kết luận có lỗi |
| Đề xuất UX | Cải tiến có mục tiêu, cần thử nghiệm người dùng; không gán thành bug |

P1: ưu tiên đợt sửa đầu vì ảnh hưởng độ tin cậy hoặc thao tác chính. P2: cải tiến khả dụng/khả năng mở rộng. P3: bảo trì. Chưa phát hiện P0 được kiểm chứng; không đồng nghĩa không có P0 ngoài phạm vi.

## 2. Luồng đã xem và ảnh bằng chứng

Mỗi ảnh dưới đây đã được lưu và đọc lại trong phiên. Một ảnh sau resize chưa ổn định đã loại, không dùng làm bằng chứng desktop.

| Bước | Màn/trạng thái | Đánh giá trong phạm vi đã xem | Ảnh |
|---|---|---|---|
| 1 | Trang chủ mobile tối | Điều hướng rõ; banner và lịch chiếm phần lớn màn đầu, nút header nhỏ | [01](audit-evidence/2026-10-26/01-home-mobile-dark.png) |
| 2 | Kinh sách mobile tối | Có tiếp tục đọc; item thiếu source bị khóa, chưa giải thích ngay tại item | [02](audit-evidence/2026-10-26/02-library-mobile-dark.png) |
| 3 | Tu tập mobile tối | Chia nhóm rõ; pháp môn nằm dưới nhiều nội dung phụ | [03](audit-evidence/2026-10-26/03-practice-mobile-dark.png) |
| 4 | Mở và hủy hộp thoại thiền | Hủy trả focus về nút mở; có tràn ngang | [04](audit-evidence/2026-10-26/04-meditation-dialog-mobile-dark.png) |
| 5 | Pháp thoại mobile tối, catalog trống | Có tìm/lọc/làm mới; thông điệp trống chưa gắn hành động phục hồi | [05](audit-evidence/2026-10-26/05-talks-mobile-dark.png) |
| 6 | Cá nhân mobile tối, khách | Các lối vào được nhóm; chưa kiểm tra tài khoản đã đăng nhập | [06](audit-evidence/2026-10-26/06-personal-mobile-dark.png) |
| 7 | Nhóm hành trì mobile sáng | Card dễ phân biệt, nhãn dài xuống dòng; giữ phong cách này | [07](audit-evidence/2026-10-26/07-practice-mobile-light.png) |
| 8 | Hộp thoại thiền mobile sáng | Lặp lại tràn ngang; một số option âm thanh chỉ hiện emoji | [08](audit-evidence/2026-10-26/08-meditation-dialog-mobile-light.png) |
| 9 | Chọn kinh trên desktop sáng | Ba lựa chọn và bước tiếp rõ, có cảnh báo nơi lưu | [09](audit-evidence/2026-10-26/09-copying-desktop-light.png) |
| 10 | Chọn kinh mobile sáng | Bố cục chuyển thành một cột; chưa thử bàn phím editor | [10](audit-evidence/2026-10-26/10-copying-mobile-light.png) |
| 11 | Bước chuẩn bị chép kinh mobile | Có hướng dẫn thu gọn và CTA; cần kiểm tra lại vị trí heading khi focus dưới sticky header | [11](audit-evidence/2026-10-26/11-copying-preparation-mobile-light.png) |

### Ảnh tiêu biểu

Hộp thoại thiền tối: có thanh cuộn ngang ở đáy và header vượt vùng nội dung.

![Hộp thoại thiền mobile tối](audit-evidence/2026-10-26/04-meditation-dialog-mobile-dark.png)

Thư viện với tiến độ local nhưng catalog hiện tại chưa cung cấp source để tiếp tục.

![Thư viện mobile tối](audit-evidence/2026-10-26/02-library-mobile-dark.png)

## 3. Điểm tốt cần giữ

1. Shell có năm tab mobile, icon kèm nhãn; vùng bấm tab đo được 72×48px. Không nên thêm tab thứ sáu.
2. Có root QueryClient, session store và player owner; giữ player liên tục qua route, không tạo player/session riêng để sửa một màn.
3. Có skip link, tên nút trong accessibility tree, modal owner và trả focus khi hủy thiền. Không thay bằng overlay tự viết.
4. Chép kinh giải thích tự lưu trên thiết bị và chỉ lưu tài khoản khi người dùng bấm; giữ nguyên contract, không tự bật autosync.
5. Có bộ test request budget, coalescing, Back, app links, offline và phân quyền. Tiếp tục mở rộng theo lỗi thực, không viết lại toàn bộ test framework.
6. Font đã đóng gói và token dùng chung; giữ khả năng hoạt động mạng yếu, không thêm font CDN hoặc ảnh trang trí.

## 4. Danh sách công việc ưu tiên

### F01 — P1 — Sửa báo làm mới thành công khi request Pháp thoại thất bại

**Bằng chứng source:** `src/lib/browser/content-catalogs.ts`, `syncTalkDelta()` khoảng dòng 341: non-OK hoặc exception trả `[]`. `refreshTalkAlbums()` khoảng dòng 352 coi `[]` là không có bài mới, ghi `lastSyncTime`, giữ cache. `src/routes/phap-thoai/+page.svelte`, `handleManualRefresh()` khoảng dòng 92 hiển thị “Danh sách đã là mới nhất” khi `newCount=0`.

- Tác động: người dùng có cache bấm làm mới lúc server lỗi có thể nhận thông báo mới nhất sai; mốc auto-sync cũng bị tiến lên. Đây là kết luận về nhánh source, chưa tái hiện HTTP lỗi trong browser phiên này.
- Hướng sửa nhỏ: phân biệt request thành công không có thay đổi với request thất bại; chỉ cập nhật mốc sync khi thành công. Vẫn hiển thị cache và nghe được nội dung cũ. Dùng owner lỗi hiện có, không retry ngầm vô hạn.
- File dự kiến: `content-catalogs.ts`, caller Pháp thoại nếu cần thông báo, `tests/unit/content-catalogs.test.ts`, test cache liên quan.
- Nghiệm thu: test thất bại trước sửa với HTTP 500/network failure; sau sửa không báo mới nhất, không cập nhật mốc sync; HTTP 200 `[]` vẫn là thành công hợp lệ; chống bấm lặp giữ nguyên. Không xóa cache.
- Công sức ước tính: 0,5–1 ngày lập trình và test tập trung.

### F02 — P1 — Bảo đảm làm mới nhận sửa/xóa album cũ

**Bằng chứng source:** `syncTalkDelta()` chỉ truy vấn `created_at=gt.<mốc>`; `refreshTalkAlbums()` merge bài mới, chỉ full fetch nếu không có `updatedRows`. Cache không rỗng sẽ giữ bản cũ khi không có album mới. Nhánh auto-sync sau bảy ngày cũng dùng delta này.

- Tác động: sửa tiêu đề, URL track hoặc xóa album cũ không xuất hiện trong delta theo ngày tạo. Chưa xác minh trên native thật; không kết luận quyền tải media bị vượt qua chỉ từ cache metadata.
- Hướng đầu tiên: tái hiện add/edit/delete với cache đã có. Ưu tiên manual refresh dùng snapshot có thẩm quyền và đủ dữ liệu nếu còn nằm trong ngân sách; không cần thêm endpoint/migration chỉ để tối ưu sớm. Sau đó mới thiết kế delta có update/deletion nếu quy mô đòi hỏi, và trình duyệt contract riêng trước khi triển khai.
- File: `content-catalogs.ts`, `talk-catalog-cache.ts`, `phap-thoai/+page.svelte`, tests catalog/cache. Đọc thêm `server-state.ts`, session guard và mọi caller trước khi đổi.
- Nghiệm thu: sửa album giữ nguyên `created_at`, xóa album, đổi public/private, tài khoản A→B/logout; cache không hồi sinh nội dung đã bị thu hồi. Không xóa offline blobs/thành viên thư viện chỉ vì thiếu metadata trong một trang hoặc request lỗi.
- Lưu ý: endpoint canonical dùng **TypeScript** `src/lib/server/domain/data-contract.ts`, có hỗ trợ `gt`; không nhầm với builder JS chỉ nhận `eq` của legacy `/api/data/*`.
- Công sức: 1–2 ngày; nếu cần protocol delta mới thì tách thành hạng mục được duyệt sau.

### F03 — P1 — Sửa tràn ngang hộp thoại thiền

**Đã đo UI:** 375×812, cả sáng/tối; khối `.meditation-chooser__dialog` có `clientWidth=358`, `scrollWidth=368`, dư khoảng 10 CSS px. Ảnh 04, 08.

- Nguyên nhân source phù hợp số đo: `src/lib/styles/practice-theme.css:73` đặt header margin `-24px`; `MeditationChooser.svelte:242` giảm padding mobile còn `18px 14px`. Header không theo padding thực.
- Sửa tại owner style liên quan, dùng khoảng cách/token hiện có; giữ màu tím, props/events, duration, tùy chọn âm thanh, modal focus và Back.
- Nghiệm thu: không cuộn ngang ở 320/375/390/430px, sáng/tối, Việt/Anh; nút Hủy/Bắt đầu không bị cắt; zoom/chữ lớn; mở/hủy nhiều lần không khóa scroll nền. Không dùng `overflow-x:hidden` để che phần bị mất.
- File: `MeditationChooser.svelte`, `practice-theme.css`; tận dụng E2E modal/layout hiện có khi triển khai.
- Công sức: 0,5 ngày.

### F04 — P1 — Đưa các control thường dùng lên vùng chạm tối thiểu 44×44px

**Đã đo UI:** nút theme và chuông trang chủ 36×36px. Source: `.nav-theme-btn` tại `master-shell.css:355`; `.notification-bell-btn` tại `NotificationBell.svelte:448`. `ContinueReadingShelf.svelte` khai báo nút 36px; preset thiền 38px và select 42px, cần đo đủ control trong bước triển khai.

- Mở rộng hit area mà vẫn giữ bố cục gọn; rà icon close/remove/refresh, label checkbox và khoảng cách giữa nút. Không coi kích thước icon là kích thước hit area.
- Nghiệm thu: đo vùng tương tác thực ≥44×44px theo AGENTS; không đè vùng bấm của nút bên cạnh; keyboard focus rõ, người dùng chữ lớn vẫn thao tác được. Test cùng mini-player và safe area.
- File: shared shell CSS, `NotificationBell.svelte`, `ContinueReadingShelf.svelte`, `MeditationChooser.svelte`; không đổi token toàn cục chỉ để sửa một nút.
- Chuẩn 44px là yêu cầu riêng dự án, cũng tương ứng mục Target Size Enhanced của WCAG; không gọi mọi control 36px là tự động vi phạm WCAG AA. [Nguồn W3C](https://www.w3.org/TR/wcag/#target-size-enhanced).
- Công sức: 1 ngày theo nhóm control, rà lại mọi caller bị ảnh hưởng.

### F05 — P2 — Giải thích và phục hồi thẻ “Tiếp tục đọc” không mở được

**Đã thấy UI và source:** ảnh 02; `ContinueReadingShelf.svelte:254–266`: khi không tìm thấy `source`, nút Tiếp tục bị disabled và dòng phụ hiển thị `Mã <contentId>`. Tiêu đề vẫn có thể lấy từ metadata đóng gói nên trông giống sách còn mở được.

- Phân biệt: catalog đang tải; offline chưa có file; catalog lỗi; nội dung không còn khả dụng theo phản hồi có thẩm quyền. Không suy “đã xóa” chỉ vì catalog hiện trống.
- Hiển thị lý do ngắn ngay tại item; đưa hành động phù hợp như thử tải lại catalog bằng cơ chế hiện có hoặc mở bản offline đã xác minh. Mã nội bộ chỉ nên là thông tin chẩn đoán khi cần.
- Giữ reading progress, bookmarks, annotations; không tự xóa record mồ côi. Không thêm request chi tiết theo từng thẻ.
- File: `ContinueReadingShelf.svelte`, `kinh-sach/+page.svelte` nếu phải truyền trạng thái; i18n owner hiện có. Đọc `offline-pdf-library.ts` và tests recovery trước sửa.
- Nghiệm thu: dữ liệu local cũ + catalog lỗi/trống/thiếu quyền; có/không file offline; chuyển tài khoản không lộ tiến độ; thông báo không khẳng định mất dữ liệu sai.
- Công sức: 1–2 ngày.

### F06 — P2 — Đo và giải quyết giới hạn catalog trước khi nội dung tăng

**Source:** public `fetchHomepageArticles()` lấy cả `noi_dung` và lượt xem; `fetchTalkAlbumRows()` lấy cả `tracks`; không tự duyệt nhiều trang. Canonical API mặc định 500 dòng (`api-handler.ts` khoảng 1145; TS `data-contract.ts` khoảng 146), giới hạn tối đa 1000. Practice gọi `limit=300` rồi mới lọc danh mục phía client (`content-catalogs.ts:611`). Legacy lượt xem cũng mặc định 500.

- Rủi ro: nội dung ngoài trang đầu có thể vắng khỏi tìm kiếm/danh mục/top; practice có thể thiếu mục khi 300 bài mới gồm nhiều bài ngoài domain. Chưa đo số lượng production, chưa kết luận hiện đã mất mục. `LIMIT` không chứng minh SQL chỉ quét bấy nhiêu dòng.
- Bước đầu: fixture vượt 300/500, đo payload bytes, thời gian parse/render, request và D1 metadata ở local; xác nhận yêu cầu “tìm toàn bộ” và offline trước khi đổi.
- Tránh sửa bằng tăng limit hoặc tải hết mọi trang vô điều kiện. Nếu chuyển danh sách nhẹ + detail theo nhu cầu, phải giữ reader deep link, tìm kiếm, ranking, DTO và bản app cũ; đọc consumer đầy đủ, giữ endpoint cũ cho client cũ.
- File điều tra: `content-catalogs.ts`, public library/practice/talks routes, `services/articles.ts`, `services/talks.ts`, `repositories/data-repository.ts`, `domain/data-contract.ts`; chỉ chốt file sửa sau số đo.
- Nghiệm thu: không mất mục ở ranh giới trang/ngày trùng nhau; không N+1; không tải body toàn catalog chỉ để lấy badge; có ngân sách riêng cache miss/hit và kế hoạch tương thích.
- Công sức: 1 ngày đo/thiết kế; triển khai 2–4 ngày nếu thực sự cần, chưa duyệt schema/index.

### F07 — P2 — Đưa hành động tu tập gần đầu màn hình hơn

**Đề xuất UX dựa ảnh 01, 03, 07:** ở trang chủ, banner đăng nhập + lời chào + thống kê + lịch khiến nhóm hành động nằm xa phần đầu. Ở trang Tu tập, nhóm pháp môn nằm dưới lời nhắc và Đồng hành. Chưa có đo hành vi để khẳng định người dùng bỏ cuộc.

- Thử một thay đổi nhỏ: lối tắt đến hành động hiện có, hoặc ưu tiên tác vụ gần nhất khi đã có state local tin cậy. Tận dụng portal/time-table hiện có, không tạo hệ thống gợi ý mới.
- Giữ lịch, nội dung tín ngưỡng và lối vào cộng đồng; không tự xóa/thay nội dung. Banner vẫn có thể đóng; không tự thay contract ghi nhớ lựa chọn.
- Kiểm nghiệm với người mới và người dùng lâu năm, gồm người lớn tuổi: “bắt đầu thiền”, “tiếp tục đọc”, “nghe bài gần đây”. Đo số thao tác và thời gian bằng buổi thử trực tiếp, không tự thêm analytics.
- File dự kiến: `src/routes/+page.svelte`, component home và practice catalog đúng owner, i18n. Chưa sửa cho đến khi chọn phương án.
- Nghiệm thu đề xuất: hành động cốt lõi dễ tìm ở 375px; không tăng HTTP/SQL, không thêm luồng onboarding bắt buộc; không che mini-player.
- Công sức: 1 ngày thử bố cục và 1 ngày kiểm nghiệm/chỉnh.

### F08 — P2 — Làm trạng thái trống có lời giải thích và đường tiếp tục

**Đã thấy:** ảnh 02, 05. Kinh sách “Chưa có bài viết nào”; Pháp thoại “Không tìm thấy album phù hợp” ngay khi catalog local bằng 0 và chưa nhập tìm kiếm.

- Tách copy cho “chưa có nội dung”, “không khớp bộ lọc”, “đang dùng bản offline” và “tải thất bại”. Chỉ dùng trạng thái mà owner thực sự biết; không suy offline từ mọi HTTP lỗi.
- Empty do filter có nút xóa lọc; lỗi có retry explicit qua query hiện có; chưa có nội dung thì hướng dẫn phù hợp, không auto-refetch vòng lặp.
- File: library/audio catalog và routes, i18n; tận dụng loading/error/recovery hiện có, không tạo fetching owner mới.
- Nghiệm thu: 200 `[]`, filter không kết quả, 401/403/500, timeout, offline có/không media; phản hồi screen reader hợp lý.
- Công sức: 1 ngày.

### F09 — P2 — Làm nhãn tùy chọn âm thanh dễ hiểu bằng chữ

**Đã thấy accessibility tree ảnh 04/08:** option “không phát” của âm thanh tự nhiên hiển thị `🔇`; một số option lặp emoji. Field có label nhưng giá trị đang chọn chưa diễn đạt bằng chữ.

- Dùng tên rõ như “Không phát âm thanh tự nhiên”, giữ icon trang trí tùy hệ thống hiện có; rà Việt/Anh và screen reader. Không đổi ID/value persisted của option.
- File: owner label tại `ambient-sound.ts`/i18n và `MeditationChooser.svelte` nếu cần; đọc caller dùng chung trước khi sửa nhãn.
- Nghiệm thu: đọc được bằng VoiceOver/TalkBack, chọn lại preset cũ không đổi nội dung phát, nhãn dài không gây tràn ngang.
- Công sức: 0,5 ngày.

### F10 — P2 — Khép khoảng trống E2E trên viewport mobile

**Source:** `tests/e2e/playwright.config.ts:7,34–38`: ngoài project `desktop-1440-light`, chỉ file khớp regex `audio|mobile-layout|tracker-visual|visual-baseline` chạy. Các file như `copying-layout.spec.ts`, `meditation-completion.spec.ts` không khớp regex này. Cần đọc từng test vì một số test có thể tự set viewport; không kết luận chúng hoàn toàn chưa test mobile chỉ từ tên file.

- Lập ma trận test được discover × viewport thực trước; mở rộng có mục tiêu cho dialog thiền, copying, keyboard/focus và recovery. Không nhân toàn bộ suite theo mọi thiết bị.
- File: Playwright config và test journey liên quan; giữ test auth/data stateful chạy số lần cần thiết. Không tăng retry/timeout để che fail.
- Nghiệm thu: xác nhận `test:e2e:list`, chạy layout mới ở 375px sáng/tối và desktop; báo viewport thực của các test tự override. Giữ release gate hiện có.
- Công sức: 1 ngày, chưa gồm thời gian sửa lỗi phát hiện thêm.

### F11 — P1 trước phát hành iOS — Xác minh parity native bằng thiết bị thật

**Rủi ro cần xác minh:** Android có `DharmaAudio`/Media3 riêng; `native-talk-audio.ts:30` chỉ bật native player Android. `native-reader-speech.ts` cũng có nhánh Android riêng. iOS khai báo background audio nhưng khai báo không chứng minh playback nền đạt yêu cầu. Phiên này không build hoặc chạy iOS/Android.

- Lập checklist parity theo hành vi, không buộc mọi nền tảng dùng cùng plugin: phát/tiếp bài khi màn khóa, pause/resume, tai nghe/Bluetooth, cuộc gọi, sleep timer, audio focus, video→audio, TTS, export/share file và offline.
- Auth: cold/warm start, provider cancel, credential hết hạn, logout/đổi tài khoản; deep link và notification khi app tắt/đang mở. Native Back đóng lớp trên cùng, không gửi mutation và không làm mất draft.
- Safe area/IME: 375px, màn có notch/home indicator, xoay ngang, chữ lớn, input cuối trang. Permission denied có hướng dẫn, không xin quyền khi mở app.
- Rà `allowNavigation` theo nhu cầu thực và các link ngoài, bảo đảm nội dung ngoài không thay thế shell trong WebView ngoài ý muốn. Đây là rà hành vi điều hướng, chưa xác nhận lỗ hổng.
- Owner để kiểm tra: `capacitor.config.ts`, native wrappers, `MainActivity.java`, Android audio service, iOS project/Info.plist. Không sửa config JSON đã sinh; không thay appId/signing hoặc thêm plugin khi chưa duyệt.
- Nghiệm thu: biên bản hành vi thực trên Android và iPhone/iPad được hỗ trợ; ghi phiên bản OS/app và mã build. Browser mock không thay cho bằng chứng này.
- Công sức: 2–3 ngày kiểm tra khi có thiết bị/build và môi trường đăng nhập; thời gian sửa tùy lỗi. Bắt buộc trước kết luận sẵn sàng iOS.

### F12 — P3 — Thu hẹp sai lệch token và cảnh báo theo phạm vi

**Source:** `ContinueReadingShelf.svelte` dùng chữ `#fff` trên nút vàng thay vì `--on-gold`; GuestNoticeBanner khai báo bảng màu riêng; modal thiền có nhiều giá trị hardcode. `npm run check` hiện có 105 cảnh báo/10 file, chủ yếu CSS trong đầu ra đã xem; không đồng nhất mọi cảnh báo với bug runtime.

- Khi sửa F03–F05, đổi đúng consumer liên quan sang token phù hợp hiện có; giữ palette tín ngưỡng và thiền đã được chấp nhận. Không recolor cả app hoặc tạo token mới âm thầm.
- Đo tương phản ở trạng thái default/disabled/focus trong sáng/tối trước khi kết luận pass. Không chỉ nhìn ảnh. Không thêm test lặp lại literal CSS.
- Phân loại 105 cảnh báo và xử lý phần liên quan khi chạm owner; không đặt mục tiêu “0 warning” bằng xóa rule/test hoặc refactor lan.
- Công sức: 0,5–1 ngày theo phần đang sửa, không phải dự án làm lại design system.

### F13 — P3 — Cập nhật tài liệu cache theo source thực

**Sai lệch xác định:** `docs/system-architecture.md:63` nói stale 30 giây/gc 5 phút; `src/routes/+layout.svelte:53–54` đang đặt stale 600.000ms (10 phút), gc 30 phút.

- Đối chiếu override ở query riêng trước khi ghi chính sách hiệu lực; tài liệu phải phân biệt root default, IndexedDB Pháp thoại, HTTP cache và native bundled data.
- Sửa tài liệu theo quyết định thực, không tự giảm TTL để khớp doc. TTL ảnh hưởng freshness và D1; đổi runtime phải là việc riêng có budget/test.
- File: `docs/system-architecture.md`; tham chiếu `server-state.ts` và query options từng domain.
- Nghiệm thu: không còn mô tả default sai; không request/D1 mới.
- Công sức: 0,5 ngày.

## 5. Ngân sách API/D1 trước khi triển khai

### Đường dữ liệu đã lần theo

1. UI library/talks/practice → root QueryClient/query key → `content-catalogs.ts` → `/api/articles` hoặc `/api/talks`.
2. `hooks.server.ts`/session gates → catchall API → `api-handler.ts` → articles/talks service → `data-repository.ts` → TS `domain/data-contract.ts` → prepared D1 SELECT.
3. Lượt xem legacy đi `/api/data/luot_xem` → legacy JS data handler/builder; không trộn builder này với endpoint canonical.
4. Pháp thoại còn có query lượt phát; shell/session/presence/notification có chi phí riêng. Chép kinh local giữ contract chỉ gửi bản chép khi explicit save và đã đăng nhập.

**Quy ước:** số dưới là ước tính source cho owner được nêu, không phải network capture toàn app. Số D1 call/SQL nghiệp vụ không bao gồm auth, migration seal hay middleware. Tổng request/SQL toàn hành động phải đo thêm các phần đó trước khi sửa data path; không dùng bảng này làm baseline tổng đã đo. Không truy cập production D1 trong phiên.

| Hành động | API trước → sau mục tiêu | D1 calls / SQL trước → sau | rows đọc/ghi | cache/invalidation | Bằng chứng |
|---|---|---|---|---|---|
| Đổi bố cục, theme, vùng chạm, label; mở/hủy modal với data có sẵn | Chi phí hiện có giữ nguyên, **tăng 0** | Tăng **0 / 0** | Tăng 0/0 | Không invalidate/refetch do UI | Phạm vi F03–05, F07–09, F12 |
| Library web cache miss | Catalog 2 GET → giữ 2 trong đợt UI | Catalog 2 calls / 2 SELECT → giữ; cộng auth/middleware chưa đo | rows_read chưa đo; rows_written nghiệp vụ 0; payload có body chưa đo | Query root; key giữ principal/role hiện có | `fetchHomepageArticles`, legacy views, repository |
| Library cache hit còn fresh | Catalog 0 → 0 | 0/0 → 0/0 cho catalog | 0/0 cho catalog | Không ép refresh vì route/tab remount | Query default/owner, chưa network capture |
| Talks cache miss trên web | Catalog 1 GET → 1, cộng lượt phát và shell riêng | Catalog 1 call/1 SELECT → 1/1 | rows/payload tracks chưa đo; ghi nghiệp vụ 0 | IndexedDB hiện có; không clear cache | `fetchTalkAlbumRows` |
| Talks cache hit chưa tới hạn auto-sync | Catalog 0 → 0 | 0/0 → 0/0 | 0/0 catalog | Giữ local-first | `fetchTalkAlbums` |
| Talks quá hạn bảy ngày, online | Delta 1 GET → chưa chốt thay đổi auto-sync | 1/1 nghiệp vụ → phải định lượng sau F02 | Chưa đo; không coi delta nhỏ là rows scan nhỏ | Chỉ ghi mốc sync nếu thành công | Source, chưa capture |
| Bấm một nút cập nhật chung cuối trang chủ | 0 → tối đa 1 HTTP cho hai catalog nguồn (bài viết + album) | Chưa đo; mục tiêu một SELECT delta nếu query plan cho phép, nếu không đo riêng từng catalog và middleware | Chỉ delta dự kiến; rows_read/payload chưa đo | Cursor per catalog; invalidate đúng query families, không refetch lượt xem/phát | Yêu cầu mới; cần baseline local và EXPLAIN trước khi code |
| Practice web cache miss | Catalog 1 GET limit300 → giữ ở đợt UI | 1/1 → 1/1 nghiệp vụ | rows_read chưa đo, ghi 0; tối đa trả về không bằng số scan | Giữ query key; không lookup từng card | `fetchPracticeCatalog` |
| Native đọc bundled catalog/offline hit | Local asset/cache, remote catalog có thể 0 → giữ hành vi hiện có | 0/0 remote catalog ở nhánh này | 0/0 remote catalog | Giữ snapshot và offline owner | Không coi local asset fetch là request D1 |
| Tìm kiếm trên catalog đã có; chuyển tab/filter | Catalog thêm 0 → 0 trong đợt UI | 0/0 → 0/0 | 0/0 thêm | Nếu F06 chuyển sang server search phải lập budget khác | Caller/filter hiện có; không cam kết đúng toàn catalog khi bị cắt trang |
| Chép kinh local, chuẩn bị và sửa draft | Request lưu bản chép 0 → 0 | 0/0 → 0/0 cho draft | Không ghi D1 draft | Giữ storage keys, không autosync | Contract/owner; phiên chưa nhập bản chép |
| Lưu dữ liệu vào tài khoản | Chưa đo → không đổi ở đợt UI | Chưa đo → không đổi | Chưa đo | Invalidate đúng family; không retry write mù | Cần baseline riêng khi nhiệm vụ chạm save |
| Quay lại app/đổi tài khoản | Chưa đo toàn luồng → không thêm refresh/listener mới | Chưa đo → không tăng vì UI | Chưa đo | Session, Query, outbox và player root giữ ownership | F11 phải capture cold/warm/foreground |

Với F06, dừng ở bước đo/thiết kế cho đến khi biết quy mô thật. Snapshot một trang không được dùng để xóa cache các mục ngoài trang. `db.batch()` không được báo thành một SQL; số bản ghi DTO không dùng thay `rows_read`. Thay index/schema chỉ thực hiện sau khi được người dùng duyệt.

## 6. Lộ trình triển khai và nghiệm thu

Ước tính là công sức một lập trình viên, không phải lịch cam kết; có thể chồng lấp phần kiểm tra, chưa gồm thời gian chờ thiết bị/iOS signing.

| Đợt | Phạm vi | Đầu ra và điều kiện kết thúc |
|---|---|---|
| A — 2–4 ngày | F01, F02; F03 độc lập | Test hồi quy fail trước/pass sau; refresh không báo sai và không bỏ sửa/xóa; dialog không tràn; dữ liệu cũ giữ nguyên |
| B — 3–5 ngày | F04, F05, F08, F09; F12 đúng owner | Control đạt 44px, lý do disabled rõ, empty/error có lối ra, label dễ hiểu; không thêm request do UI |
| C — 1–2 ngày nghiên cứu | F06 baseline và F07 thử tác vụ | Số đo catalog/request/rows/payload, phương án tương thích; chọn cải tiến UX theo thử người dùng trước khi code lớn |
| D — 1–2 ngày + native 2–3 ngày | F10, F11, F13 | Ma trận E2E chính xác, bằng chứng thiết bị thật, doc cache đúng; chỉ phát hành khi gate liên quan đạt |

Nếu cần chỉ chọn một gói đầu tiên: **F01 + F03 + F04**, sau đó F02 với test cache đầy đủ. Không cần đợi một đợt redesign lớn mới sửa các điểm này.

### Gate bắt buộc khi bắt đầu sửa code

1. Đọc lại git status/diff, owner và callers; giữ thay đổi chưa commit của người dùng. Tái hiện và lưu baseline của đúng lỗi.
2. Data/lifecycle: thêm test fail trước sửa cho HTTP lỗi/race, cache hit/miss, đổi principal và invalidation đúng phạm vi. CSS thuần dùng visual/browser checks, không viết test giả lập literal CSS.
3. Chạy focused tests rồi `npm test` (core đã có check/build); không lặp check/build khi core đã pass và chưa sửa thêm. Khi chạm web code, đọc `scripts/build-mobile.mjs`, chạy `npm run build:mobile` theo quy tắc dự án; script đã sync thì không sync lần nữa.
4. E2E cho journey mà unit không chứng minh: dialog/focus/Back, resume, offline recovery, copying keyboard. Release/shared-shell/auth/storage/lifecycle chạy release gate theo phạm vi.
5. Android/iOS thật cho F11 và những thay đổi đụng permission, background, keyboard/native lifecycle. Không ghi “đã hoạt động ba nền tảng” chỉ vì web build pass.

### Ma trận chống hồi quy

| Nhóm | Ca cần giữ |
|---|---|
| Tài khoản/quyền | guest/user/CTV/admin đúng domain; A→B/logout; 401/403 không trở thành catalog rỗng có thẩm quyền |
| Dữ liệu cũ | Tiến độ/bookmark/draft trước nâng cấp; API thiếu field mới; persisted keys cũ; offline blobs vẫn giữ |
| Mạng/async | 200 rỗng, 500, timeout, abort, request trả muộn, double tap, offline→online; không ghi đè state principal mới |
| Reader/player | Route qua lại không reset; chapter/seek/pause không cộng lượt phát sai; native nền→foreground; deep link cũ |
| Layout/a11y | 320/375/390px, tablet/1440px; Việt/Anh, sáng/tối, chữ lớn, keyboard focus, Escape/Back và reduced motion |
| D1 | Đo HTTP, D1 calls, SQL riêng; hit/miss; middleware + payload; rows metadata ở môi trường được phép |

### Hoàn tác

- Mỗi hạng mục là diff/commit nhỏ đúng phạm vi; không gom thay đổi đang có của người dùng. Không tự push/deploy.
- UI rollback tại owner vừa sửa; không clear cache/localStorage/IndexedDB hoặc reset tiến độ để hoàn tác.
- F01/F02 giữ định dạng cache cũ nếu có thể; client mới phải đọc dữ liệu cũ, backend tiếp tục phục vụ app đã cài. Cần contract/schema mới thì tách phương án chuyển tiếp và duyệt trước.
- Rollback code không khôi phục dữ liệu đã ghi. Kế hoạch này không cấp quyền migration, đổi binding, signing hoặc production deployment.

## 7. Kiểm tra thực tế của phiên lập kế hoạch

| Kiểm tra | Kết quả |
|---|---|
| Runtime `npm run dev:vite` | Khởi động được local 4173, xem được các trạng thái trong bảng bằng chứng; không chuẩn bị/migrate D1 |
| `npm run check` | PASS, 0 errors; 105 warnings trong 10 file. Đây là baseline của phiên trước khi tạo kế hoạch, chưa sửa source app |
| Targeted unit: coalescing, public-read-session-budget, presence-query-budget, native-back-button, native-app-links, modal-dialog | PASS: 6 file, 61 test |
| Browser UI | 11 ảnh hợp lệ; đo vùng chạm và overflow; hủy modal trả focus; chưa chạy journey có đăng nhập/media đầy đủ |
| `npm test`, build web/mobile, native build/sync, release/E2E | **Chưa chạy**; phiên chỉ thêm tài liệu và ảnh audit, không thay code app |
| Production SQL/rows, Lighthouse/CWV, heap/CPU/battery | **Chưa đo**, không đưa điểm hoặc số giả |
| Android/iOS thật, TalkBack/VoiceOver, keyboard IME | **Chưa kiểm chứng** |

Lệnh targeted đã chạy:

```powershell
npm run test:unit -- tests/unit/api-read-coalescing.test.ts tests/unit/public-read-session-budget.test.ts tests/unit/presence-query-budget.test.ts tests/unit/native-back-button.test.ts tests/unit/native-app-links.test.ts tests/unit/modal-dialog.test.ts
```

Khung tham khảo accessibility: [W3C WCAG 2.2](https://www.w3.org/TR/wcag/) và [W3C Reflow](https://www.w3.org/WAI/WCAG21/Understanding/reflow). Báo cáo không chứng nhận tuân thủ WCAG. Chuẩn dự án `getdesign.md` và AGENTS là ràng buộc trực tiếp khi triển khai.

Log bàn giao: [2026-10-26_17-42-03_app-review-plan.txt](session-logs/2026-10-26_17-42-03_app-review-plan.txt).

## 8. Cập nhật nội dung thủ công và tải offline

Quyết định ngày 26/10/2026: một nút ở cuối trang chủ; sau khi kiểm tra, hiện hộp thoại số mục và MB dự kiến trước khi tải. Người dùng đã yêu cầu triển khai, test kỹ và sync Android khi gate đạt; đã duyệt riêng index album (visibility, created_at, id). Không có quyền deploy/migrate production.

### Hành vi triển khai

1. Mở app, đổi tab hoặc quay lại app không kích hoạt luồng cập nhật mới. Nút Làm mới riêng của Pháp thoại được chuyển về luồng chung; nhánh auto-sync catalog bảy ngày được bỏ theo quyết định manual.
2. Bấm nút mới kiểm tra metadata công khai của cả bài viết và album. Catalog được phân trang theo (created_at, id), gồm cả ngày cũ/null và nhiều mục trùng ngày; không dùng mốc ngày tạo gần nhất làm điều kiện bỏ qua toàn bộ các mục cũ.
3. Đối chiếu phiên bản lưu trên máy. Bản article dùng metadata + updated_at của sách cha; album dùng metadata + danh sách track, vì bảng album hiện chưa có updated_at. Nội dung mới ngoài bundle được phát hiện từ inventory đầy đủ, không phụ thuộc nó nằm trong trang đầu.
4. Hộp thoại có tổng MB ước tính, số mục theo nhóm, Tải nội dung / Để sau. Kiểm tra không tải trước body/chương, PDF binary hoặc audio. Metadata nhỏ phục vụ đối chiếu được nhận trong lượt kiểm tra.
5. Xác nhận mới tải và lưu theo chính sách dưới. Gói thiếu chương, lỗi ảnh bắt buộc, lỗi quota hoặc lỗi ghi index không được đánh dấu hoàn tất. Bản cũ chỉ đổi con trỏ sau khi package mới ghi xong.
6. Khi xong, cập nhật các projection catalog đã tồn tại trong QueryClient bằng setQueryData; không invalidate session, lượt xem/phát hay community và không gọi lại API chỉ để cập nhật UI.
7. Khi hủy hoặc một mục lỗi, giữ các gói hoàn chỉnh cũ; các mục đã hoàn tất vẫn tồn tại. Lần bấm sau chỉ đề xuất mục chưa có đúng version. Không tự retry nền.

| Nhóm | Lượt cập nhật tải gì | Phần tải sau |
|---|---|---|
| Sách thường | Metadata, toàn bộ nội dung/chương và ảnh minh họa được hỗ trợ | Không cần đợi mở reader để tải text |
| Kinh Phật | Đầy đủ nội dung/chương/ảnh được hỗ trợ | Dùng được từ owner Tu tập/reader hiện có |
| Nghi thức, trì chú | Đầy đủ nội dung/chương/ảnh được hỗ trợ | Giữ progress/công phu cũ |
| Sách PDF | Metadata và bìa | Khi vào đọc, dùng hộp thoại tải offline hiện có của PdfCanvasReader |
| Album Pháp thoại | Bìa và danh sách track | File audio vẫn tải bằng hành động riêng trong album |

Ưu tiên sách có chương hơn PDF URL cũ còn sót trên bản import, khớp reader hiện tại. Nội dung chỉ online/bản quyền không được gói để tải offline. Bìa dùng lại owner session-cover; ảnh minh họa đã lưu được đọc từ cache trong reader, không thêm fetch từ action đọc ảnh.

### Dung lượng trước khi tải

- Endpoint estimate dùng một truy vấn theo tập tối đa 40 ID: UTF-8 byte length của text, JSON chương và mục lục. Không gán số KB giả định cho mỗi chương.
- JSON metadata và kích thước bìa từ HEAD Content-Length được cộng vào dự kiến. HEAD đi CDN/static khi có thể; không probe PDF/audio vì hai loại binary này không thuộc lượt tải.
- Tổng có nhãn ước tính: nén HTTP, JSON serialization và bìa/ảnh bên ngoài thiếu Content-Length có thể làm số bytes thực khác. Nếu chưa biết size ảnh thì hộp thoại ghi rõ tổng thực có thể cao hơn, không coi phần chưa biết là 0 MB.
- Ảnh minh họa chỉ được phát hiện/tải sau khi xác nhận và nhận text. Vì vậy chưa có cam kết MB chính xác cho mọi ảnh cũ; muốn tổng chính xác trước tải cần manifest kích thước asset ở đường xuất bản, là thay đổi riêng cần khảo sát/duyệt trước.
- PDF chỉ tải vỏ trong lượt này: dung lượng file PDF không được cộng vào tổng. Album chỉ tải cover + danh sách: dung lượng MP3/video không được cộng.

### Ngân sách HTTP/D1 của triển khai

Số SQL dưới tính riêng nghiệp vụ của tính năng; auth/middleware/migration seal và fallback media API vẫn phải cộng khi đo toàn hành động. Không gọi một HTTP là một SQL; không dùng số DTO thay rows_read.

| Hành động | HTTP trước → sau | D1 calls / SQL nghiệp vụ trước → sau | Rows đọc/ghi và payload | Bằng chứng |
|---|---|---|---|---|
| Không bấm; mở/đổi tab/foreground | Tính năng mới 0 → 0 | 0/0 → 0/0 | Tăng 0; giữ chi phí route/session cũ | Component không có fetch trong mount/effect |
| Bấm kiểm tra catalog | 0 → 1 mỗi trang chung; 250 raw rows/source/page | 0 → 2 SELECT trang đầu; trang tiếp chỉ đọc nguồn chưa hết | Inventory metadata; không body bài/chương, không audio/PDF binary; rows_read production chưa đo | Unit đếm 2 SQL; D1 thật kiểm public/draft/private và pagination |
| Không đổi version | Không có request estimate/package | 0 thêm | Chỉ inventory cần để đối chiếu; không claim 0 D1 cho lần bấm | Client test saved-version hit |
| Mục full mới/đổi: tính MB | 0 → ceil(N/40) GET estimate | Cùng số lượt SELECT theo tập | Đọc parent + chương của đúng ID; 0 ghi D1 | Fixture local 1 sách/12 chương: 1 SQL, rows_read <=30, rows_written=0 |
| Xác nhận sách/kinh/nghi thức | GET article theo trang 10 chương | 2 SELECT/trang: kiểm parent/version + đọc chương dùng index; min 1 trang/mục | Body/mục lục chỉ trả ở trang đầu; đọc/ghi D1: nội dung cần tải / 0 | Tests đủ trang, số chương, thiếu nội dung, quota/cancel |
| PDF/album vỏ | Metadata đã trong inventory; ảnh riêng | Không query bài/chương/audio/PDF thêm cho shell | CDN/static không D1; fallback /api/media có thể đọc media_objects theo owner hiện có, chưa đo tổng | E2E chặn và xác nhận 0 PDF/audio binary |
| Tải cùng một ảnh nhiều mục | HEAD kiểm size một lần/source; GET lưu một lần/source mỗi lượt | Không tạo lookup D1 per card | Có fallback khi CDN/CORS lỗi; ghi cache local | Client dedupe + session-cover owner |
| Áp dụng cache/UI, đóng/Để sau | 0 thêm | 0/0 | Không reset principal/progress/player | Test QueryClient giữ community và lượt phát |

Inventory vẫn phải đọc metadata catalog mỗi lần bấm để bảo đảm không bỏ nội dung đăng muộn/backdated và album sửa không có updated_at. Đây là đánh đổi được chọn để giữ schema/đường ghi hiện tại; chưa gọi là delta O(số mục thay đổi). Một changelog/manifest xuất bản có thể giảm hơn nữa nhưng sẽ chạm nhiều writer và schema, chưa thuộc quyền index đã duyệt.

Index mới: migrations/0037-talk-catalog-update-index.sql. D1 local EXPLAIN xác nhận index được dùng cho visibility + (created_at,id) và index hiện có cho (bai_viet_id,so_thu_tu). Chưa chạy migration production; index chỉ thêm, không đổi column/API cũ. Cache Worker không được giả định chia sẻ toàn mạng: [Cloudflare Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/). D1 tính rows đọc/quét và ghi: [D1 billing metrics](https://developers.cloudflare.com/d1/platform/pricing/).

### Ranh giới ổn định và tương thích

- Endpoint mới /api/content-updates là GET/read-only, public only, no-store; /api/articles, /api/talks và endpoints chương giữ contract cũ. Backend cũ trả lỗi thì app thông báo chưa thể cập nhật, không báo mới nhất sai.
- Không đổi DB schema local hiện có, storage keys progress/bookmark/bản chép, PDF IndexedDB hay audio database. Package mới có namespace riêng và con trỏ ghi sau cùng; không clear cache để chữa lỗi. PWA/native startup cleanup được sửa tại pwa-registration để giữ cache package, bìa và ảnh minh họa có chủ đích; vẫn dọn service worker shell cũ. Cache bị chặn/corrupt không được làm hỏng catalog, và write strict không ghi đè index lỗi.
- Giữ QueryClient, session hydration và audio player ở root. Không reload app, không ngắt playback, không reset vị trí đọc/tu tập.
- Tu tập native vẫn dùng bundle khi offline, nhưng resolver merge package mới và ưu tiên chương đã tải trước bundle. Web mạng lỗi cũng thấy các package người dùng đã lưu.
- PdfCanvasReader, pdf-offline-downloads, quota/checksum và dialog tải PDF lúc vào đọc giữ nguyên. Album chỉ cập nhật catalog; không gọi audio-downloads hoặc thay player state.
- Không nối nguyên trạng downloader sách cũ vào nút: luồng mới kiểm đủ chương và ghi package hoàn chỉnh tại owner riêng, giữ marker downloaded-books hiện có sau thành công.
- Phạm vi sửa chương cũ: nếu writer không cập nhật updated_at của sách cha, inventory hiện chưa có tín hiệu cho mọi sửa chương. Tính năng bảo đảm nhận nội dung mới; việc version từng chương hoàn toàn cần nghiên cứu đường ghi riêng, không tự thêm trigger/migration chưa duyệt.
- Android/iOS dùng API/native URL wrapper và Cache Storage hiện có; chưa thay plugin, quyền, appId, signing hay dependency.

### File và nghiệm thu

Owner chính: ContentUpdateControl.svelte, content-update-client.ts, offline-content-packages.ts, content-update-model.ts; API service/repository content-updates; content-catalogs/offline resolver; session-cover (lưu ảnh và action chỉ đọc cache). Homepage chỉ thêm import/component sau hai guide banners. Nút refresh cũ ở Pháp thoại được chuyển về homepage.

Baseline trước sửa: 9 suites / 67 test pass. Đã thêm test cho budget 2 SQL metadata, estimate theo tập, phiên bản album sửa, pagination/tied/null dates, public/private/draft, API read-only, đủ/thiếu chương, shell không tải binary, abort, commit cache lỗi giữ bản cũ và native catalog merge không refetch.

E2E kiểm tra dialog MB, chính sách tải, Để sau, keyboard/focus, vùng chạm >=44px, không tràn, saved-version hit, mở kinh mới offline và ảnh minh họa đã lưu trên mobile/desktop, light/dark. Một lỗi focus do trigger bị disabled lúc dialog bắt focus đã được bắt và sửa ở component mới, không sửa modal owner.

Trạng thái kiểm tra cuối cùng và Android sync được ghi tại log phiên; không xem các mục dự kiến là đã pass. Rollback code giữ package và dữ liệu tiến độ đã lưu; index additive không cần xóa để rollback client. Không deploy/migrate production trong nhiệm vụ này.

Log: [2026-10-26_19-49-33_single-home-update-mockup.txt](session-logs/2026-10-26_19-49-33_single-home-update-mockup.txt).

## 9. Tối ưu D1 toàn app sau phần cập nhật

Phạm vi đã được người dùng giao tiếp ngày 26/10/2026; tham khảo tutam-main theo từng owner, không chép nguyên file hoặc sửa workspace đó. Baseline core của mobile trước tối ưu: 1811 pass/3 skip theo suite; Android đã sync. Đã rà root QueryClient, session/seal, reading outbox, presence, campaign, catalog/media và player sync; ưu tiên các lỗi lặp đã tái hiện.

### Ngân sách trước khi sửa source

| Hành động | API trước → mục tiêu sau | SQL trước → mục tiêu sau | Rows đọc/ghi | Cache/invalidation | Bằng chứng baseline |
|---|---|---|---|---|---|
| Hai flush cùng một outbox mutation | 2 → 1 HTTP mutation | 8 → 4 SQL nghiệp vụ trong local D1 integration | Chưa đo rows; không suy rows_written giảm đúng 50% vì idempotency có thể chặn write thứ hai | Giữ payload/CSRF/device sequence/idempotency/throttle; lock theo generation | Test local đo đúng 8 trước patch; duplicate có thể gây conflict |
| Burst 32 flush cùng mutation | 32 → 1 HTTP | Unit chỉ chứng minh HTTP; không gọi đó là 128 SQL đã đo | Chưa đo | Mục mới trong lúc drain được lượt đợi đọc lại; đổi principal không đợi drain cũ | Unit fail 32 requests trước patch |
| 20 API cold cùng D1 binding kiểm migration seal | HTTP giữ nguyên | 40 → 2 SQL schema | Chưa có metadata rows thực; positive warm giữ 0 | WeakSet + in-flight map theo binding, bỏ negative/error cache | Unit fail 40 calls trước patch |
| Binding DB khác sau một DB đã sealed | HTTP giữ nguyên | 0 sai → 2 SQL xác minh đúng | Tăng có chủ đích để không tin nhầm schema DB khác | Không dùng bool global cho mọi DB | Unit tái hiện DB chưa sealed lại nhận true trước patch |
| Public campaigns, fixture 256 closed + 3 khác | 1 → 1 | 1 → 1 SELECT | 260 rows_read → mục tiêu <20; 0 write | Giữ query family, permissions/admin branch, các aggregate joined/member/contribution | Real D1 baseline 260; EXPLAIN phải dùng index window hiện có |
| 20 lần set cùng projection presence | 2 request hợp lệ + >=6 thừa ở assertion → chỉ 2 request hợp lệ | SQL server chưa instrument riêng; không nhân số HTTP thành SQL mặc định | Chưa đo rows | No-op so field; đổi trạng thái/opt-out vẫn gửi ngay; native heartbeat vốn 0 | Unit trước patch nhận 8 calls thay vì 2 |

### Giới hạn và phần giữ theo contract

- Auth/CSRF/ownership/thu hồi quyền vẫn chạy tại owner hiện có. Không giảm SQL bằng cách bỏ session check.
- Root cache hiện 10 phút stale/30 phút gc; không tăng TTL chỉ để giảm số. Native presence hiện disabled, không bật lại theo code web ở tutam-main.
- Không port toàn bộ L1/edge cache của main: cần chứng minh invalidation và thu hồi quyền trước khi cache content; Cache API không phải cache chia sẻ toàn mạng.
- Không port throttle chung cho mọi practice projection vì có thể trì hoãn opt-out. Chỉ bỏ các projection giống hệt; mọi thay đổi thật vẫn được xử lý.
- Không thêm migration/index mới cho tối ưu này. Index album đã duyệt ở mục 8 được đổi tên source sang 0037 để tránh collision với 0036-practice-session-total.sql bên main; SQL index không đổi.
- Các owner sửa: reading-activity-client.ts, presence.ts, server/http/runtime.ts, repositories/practice-community-repository.ts; tests unit/API liên quan. Giữ changes có sẵn của mobile trong presence và campaign repo, không refactor ngoài phạm vi.
- Kiểm tra cần có: concurrent flush 2/32, enqueue trong lúc gửi, 503 explicit retry đúng payload, principal A→B, schema fail/negative/cross-DB, public/admin campaign và opt-out presence. Core/E2E và Android sync lại sau source cuối.
- Không dùng aggregate 24h bên main để gán toàn bộ chi phí cho mobile hoặc hứa phần trăm tiết kiệm production. Kết quả sau patch và những phần chưa đo ghi trong log D1 riêng.
### Kết quả sau triển khai

- 66/66 unit và 24/24 API trong nhóm kiểm tra D1 liên quan đã pass sau khi các regression mới thất bại đúng lỗi ở baseline.
- Hai flush cùng mutation: 1 HTTP, 4 SQL nghiệp vụ trong D1 local; burst 32 flush: 1 HTTP trong unit. Lượt đợi đọc lại outbox sau ACK, vẫn gửi intent mới và không chặn tài khoản mới bởi drain cũ.
- Campaign: 1 SELECT như trước, metadata D1 local chứng minh rows_read <20 so với baseline 260 trên cùng fixture; EXPLAIN dùng idx_practice_campaigns_window. Nhánh admin vẫn trả đủ 259 dòng fixture.
- Schema: 20 lượt cold cùng binding còn 2 SQL trong instrumentation unit, warm positive 0; DB khác phải kiểm tra riêng, lỗi/negative được kiểm tra lại.
- Presence web: projection giống hệt không thêm HTTP, thay đổi thật và opt-out vẫn gửi ngay. Native giữ trạng thái tắt heartbeat hiện có.
- Core gate `npm test` exit 0: 1824 pass, 3 skip theo suite; svelte-check 0 errors/106 warnings/11 file, build web Cloudflare pass. Các cảnh báo cũng xuất hiện ở core baseline 1811 pass trước tối ưu.
- HTTP không đồng nghĩa D1 call/SQL; các con số trên chỉ bao gồm tầng và fixture đã instrument. SQL nghiệp vụ của tiến độ không bao gồm middleware auth/schema; tổng request production, rows của tiến độ/presence/schema và tỷ lệ tiết kiệm toàn app chưa đo.
- Cách hoàn tác: hoàn tác riêng bốn thay đổi tại owner và các test tương ứng qua diff đã review; không reset checkout có thay đổi khác. Không đổi persisted keys, payload hay dữ liệu; không có data migration cho bốn tối ưu này. Index album 0037 là thay đổi bổ sung đã được duyệt riêng, chưa áp dụng production.

E2E sau tối ưu: 24/24 pass, gồm 5 journey dữ liệu thật trên D1 local riêng và 19 case UI/offline/audio ở desktop/mobile sáng/tối. Lượt đầu với Wrangler bị mất kết nối ProxyController và dừng; đã ghi nhận fail môi trường, chạy lại riêng hai nhóm thành công mà không đổi assertion/timeout/retry. Browser harness offline không thay thế kiểm tra app native trên thiết bị thật.

Android sau tối ưu: `npm run build:android` exit 0; static build, cap sync android và SHA-256 763 tài nguyên đều đạt. Không build/cài APK, chưa kiểm tra Android/iOS trên thiết bị thật, không sync iOS trong nhiệm vụ này. Chưa deploy backend hoặc chạy migration production; client mới cần backend có endpoint cập nhật để sử dụng chức năng mới. Không commit/push, không thay dependency, không sửa workspace tutam-main.

## 10. Production và giao diện thẻ cập nhật — 27/10/2026

- Backend phát hành từ đúng source web production 7f84b47, chỉ thêm API/contracts/model/repository/service/index và test; không đưa giao diện mobile hoặc các tính năng main chưa phát hành lên web. Source feature commit 6840e86 tại nhánh codex/production-content-updates-20261027 trong Git tutam-main; chưa push/merge main. Lần phát hành web sau cần chứa commit này để giữ endpoint.
- Backup D1 toàn bộ 90,213,455 bytes đã qua restore/integrity/FK/schema checks bằng wrapper hiện có trước migration. Chỉ migration 0037-talk-catalog-update-index.sql được áp dụng. Không đổi dữ liệu, cột, bindings, secrets hay Worker jobs.
- Web active version a6dd9ff2-6f6c-46c7-8786-d29e08a3ce6e. Hai origin quangtu.vn và quangtu-web.quangtu-ansitoanthu.workers.dev trả catalog131items/no-store. Estimate/full package/pagination/version409/PDF403/method405/input400 và DTO session/catalog cũ đã kiểm tra; health/auth/downloadgate/presence/manifest/PWA/ownership pass. Backend core1500pass/2skip theo suite. Không coi smoke guest là test đăng nhập/người dùng native thật.
- UI thẻ mobile đã gọn hơn, lề cân đều, dùng token cũ, paragraph căn hai bên, CTA fullwidth trên điện thoại và cạnh mô tả trên desktop, note VI ngắn. Chỉ sửa ContentUpdateControl.svelte và i18n/content-updates.ts; +0HTTP/+0SQL. Evidence tại docs/audit-evidence/2026-10-27/content-update-card-*.png.
- Mobile core cuối1833pass/3skip, check0errors106warnings/buildweb pass; E2E12pass và visual375/1440 light/dark pass. Build Android/cap sync/SHA256763resources pass. Chưa build/cài APK, chưa kiểm tra Android/iOS trên thiết bị thật. Log chi tiết: docs/session-logs/2026-10-27_08-04-45_production-content-updates.txt.
- Rollback nếu cần: Worker version trước f5d1f664-aa64-4045-8fb4-011d07ad8f8b; index bổ sung có thể giữ cho code cũ, không tự rollback dữ liệu. Không thay CORS; native tiếp tục dùng CapacitorHttp theo config hiện có. Không hứa không có lỗi ngoài phạm vi đã kiểm chứng.
