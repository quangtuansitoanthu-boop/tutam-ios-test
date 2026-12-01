# Rà soát code và kế hoạch khắc phục trước khi duyệt

Ngày: 22/10/2026 — dự án `tutam-mobile`.

**Trạng thái: ĐÃ ĐƯỢC DUYỆT VÀ ĐÃ TRIỂN KHAI SỬA TRONG SOURCE.** Kết quả kiểm chứng và giới hạn triển khai được ghi trong [báo cáo khắc phục](ket-qua-khac-phuc.md). Các phần bên dưới giữ lại kết quả rà soát ban đầu để đối chiếu.

## 1. Phạm vi và giới hạn kết luận

- Quét tĩnh cây source (410 file ở thời điểm bắt đầu), định tuyến SvelteKit, browser/store/component, server/service/repository, Worker cũ được server hiện tại import, jobs, migration, build mobile, service worker và mã Java ứng dụng Android.
- Đọc sâu các đường chạy có nguy cơ cao: tải/đọc sách, PDF, tải English, bình luận, phát âm thanh, modal, đồng bộ, presence, thống kê tu tập và ghi chương sách.
- Chạy toàn bộ `npm run test:unit` (bao gồm component tests). Chạy mô phỏng lỗi có kiểm soát với chính hàm lưu chương được transpile từ source; không ghi lên D1 thật.
- Không chạy benchmark production, không truy vấn dữ liệu người dùng trên D1, không chạy tải đồng thời vào hệ thống thật. Chưa tái hiện bằng emulator Android hoặc ảnh chụp nhiều kích thước. Vì vậy không coi nguy cơ CSS là bằng chứng đã có lỗi chồng khối trên thiết bị, không coi mọi `.all()`/timer là lỗi và không khẳng định app chắc chắn ANR.
- Số request HTTP, số câu SQL, số hàng D1 đọc/ghi là ba đại lượng khác nhau. Các ước lượng dưới đây đếm theo code; chi phí thực tế phải đo `rows_read`, `rows_written`, duration và query plan.
- Đã đối chiếu tài liệu Cloudflare hiện hành: [Workers best practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [D1 indexes](https://developers.cloudflare.com/d1/best-practices/use-indexes/).

## 2. Kết quả kiểm tra nền

`npm run test:unit`: **111 file pass, 15 file fail; 704 test pass, 30 test fail; 3 suite không thu thập được test**, tổng 126 file, 734 test thu thập được. Thời gian khoảng 32 giây.

Log: `.cache/audit-unit-2026-10-22.log` (log cục bộ, không dùng làm source sản phẩm).

Ba lỗi thu thập suite liên quan file server route không còn tồn tại trong checkout mobile:

- `tests/component/admin-content-managers.test.ts`: route server quản lý Pháp thoại.
- `tests/component/admin-dashboard.test.ts`: route server admin.
- `tests/component/performance/navigation-data-performance.test.ts`: `src/routes/+layout.server.ts`.

Các lỗi còn lại chủ yếu là kiểm tra chuỗi source/HTML cũ ở audio, shell, reader, library, guide; có trường hợp kỳ vọng nhãn tiếng Việt cố định sau khi đã chuyển sang i18n. Không được sửa test hàng loạt chỉ để xanh: ví dụ test bảo đảm abort tải audio đang fail vì tên biến `controller`/`ctrl`, trong khi code hiện có vòng abort thực sự ở `AudioCatalog.svelte:649`. Phải phân loại lại từng test; test principal isolation và tương tác cần được kiểm tra hành vi trước khi quyết định.

## 3. Danh sách phát hiện

P1: ưu tiên trước khi phát hành; P2: cần xử lý có kiểm thử; P3: cải thiện độ bền/công cụ. “Xác nhận code” xác nhận cơ chế hoặc thiếu bảo vệ; mức độ ảnh hưởng ngoài thực tế vẫn phụ thuộc tình huống.

| ID | Ưu tiên | Phát hiện | Mức bằng chứng |
| --- | --- | --- | --- |
| A01 | P1 | Lưu 100 ID chương vượt 100 tham số D1 | Mô phỏng trên hàm thật + giới hạn chính thức |
| A02 | P1 | Lưu sách lớn commit từng phần, có thể mất bản cũ khi lỗi | Mô phỏng lỗi batch thứ hai |
| A03 | P1 | Canvas PDF giữ bộ nhớ của các trang đã cuộn qua | Xác nhận code; cần đo RAM Android |
| A04 | P1 | Khóa cuộn modal có thể khôi phục sai, gây mất cuộn/chồng tương tác | Xác nhận nhiều cơ chế độc lập; cần tái hiện UI |
| A05 | P1 | Nội dung VI fallback bị lưu trong cache chương EN | Xác nhận code |
| A06 | P2 | Request không có thời hạn chung làm offline fallback chờ lâu | Xác nhận code; cần mô phỏng mạng treo |
| A07 | P2 | Gói English thiếu hủy tác vụ và phiên bản nội dung cache | Xác nhận code |
| A08 | P2 | Đọc lại toàn lịch sử để tính tiến độ và top 10 | Xác nhận code; cần benchmark dữ liệu lớn |
| A09 | P2 | Backfill legacy chạy lại trên mỗi lần xem tiến độ | Xác nhận code |
| A10 | P2 | Bình luận tải và render không phân trang | Xác nhận code |
| A11 | P2 | Mỗi lượt nghe kéo theo dọn bảng event chung | Xác nhận code |
| A12 | P2 | URL API dự phòng không được đánh giá lại khi URL đã lưu hỏng | Xác nhận code |
| A13 | P2 | Banner tải English có thể đè trình phát/hộp thoại | Nguy cơ CSS, chưa xác nhận bằng ảnh |
| A14 | P2 | Fallback PDF tải toàn file vào RAM, không giới hạn tại nhánh này | Xác nhận code; cần test file lớn/mạng yếu |
| A15 | P2 | Bộ kiểm thử nền đang đỏ, khó phát hiện hồi quy thật | Kết quả chạy test đầy đủ |

### A01 — Số chương và giới hạn tham số D1 không tương thích

**Vị trí:** `src/lib/server/services/book-import.ts:104`, `:118`, `:120`, `:233`.

`normalizeLegacyChapters` cho tới 2.000 chương. Nhánh cập nhật có ID tạo `DELETE ... WHERE bai_viet_id = ? AND id NOT IN (?, ...)`, với số binding = 1 + số ID. D1 hiện giới hạn 100 binding/câu SQL, nên chỉ 100 chương đã sinh 101 binding. Việc chia danh sách statement thành batch không giải quyết giới hạn của một statement.

**Kiểm chứng:** gọi hàm `replaceBookChapters` được transpile từ source với 100 ID và D1 stub kiểm tra binding; nhận `D1 parameter limit: 101` ngay batch đầu. Đây là mô phỏng contract, không phải chạy SQL production.

**Khắc phục dự kiến:** truyền danh sách giữ lại bằng một JSON binding với `json_each` sau khi xác nhận hỗ trợ; hoặc tính diff từ danh sách ID đã xác thực rồi xóa theo nhóm có giới hạn. Kiểm tra ID thuộc đúng sách và không trùng; không chia `NOT IN` thành các lần DELETE độc lập vì sẽ xóa nhầm chương thuộc nhóm khác.

**Nghiệm thu:** 99/100/101/2.000 chương; ID trùng/sai sách; không câu SQL nào vượt giới hạn và nội dung vẫn đúng.

### A02 — “Atomic import” chỉ atomic trong từng batch

**Vị trí:** `src/lib/server/services/book-import.ts:63`, `:67`, `:177`, `:188`, `:197`.

Khi số statement lớn, parent metadata và DELETE chương cũ được commit trước, rồi INSERT chạy qua nhiều batch. Mất mạng/lỗi D1 ở batch sau để lại sách rỗng hoặc thiếu chương. Nhánh cập nhật ID cũng có bước xóa/đổi số thứ tự trước khi toàn bộ nhóm hoàn thành. Tên hàm `importBookAtomically` không đảm bảo atomic xuyên nhiều batch.

**Kiểm chứng:** với 105 chương thay thế, stub cho batch đầu thành công và batch thứ hai lỗi: hai statement (gồm DELETE) đã commit. Retry có thể sửa lại nhưng không bảo toàn trạng thái cũ trong khoảng lỗi.

**Khắc phục dự kiến:** staging theo revision/import ID; ghi và kiểm đủ chương ở revision mới, chuyển pointer/version bằng một giao dịch nhỏ, dọn revision cũ sau. Phải có cơ chế chống hai editor ghi chồng revision. Không dùng rollback giả bằng request riêng.

**Nghiệm thu:** tiêm lỗi vào từng batch, cancel, retry cùng idempotency key, hai editor cùng sửa. Reader chỉ thấy bản cũ hoàn chỉnh hoặc bản mới hoàn chỉnh.

### A03 — PDF không giải phóng canvas khi trang ra khỏi vùng xem

**Vị trí:** `src/lib/components/reader/PdfCanvasReader.svelte:890`, `:912`, `:1327`.

IntersectionObserver khi trang đi ra chỉ xóa khỏi `visiblePages`, không hạ kích thước canvas hoặc dọn text layer của trang đó. Reset canvas hiện xảy ra ở luồng render lại/dọn tài liệu, không phải chính nhánh rời viewport. Cuộn qua tài liệu dài làm bộ nhớ bitmap tích lũy.

Ví dụ minh họa: canvas CSS 400×566 ở scale 2 cần khoảng 3,45 MiB cho riêng RGBA; 100 trang khoảng 345 MiB, chưa gồm PDF.js, DOM, ảnh và text layer. Đây là phép tính dung lượng, không phải số đo máy thật; kích thước thực tùy viewport/zoom.

**Khắc phục dự kiến:** giữ cửa sổ trang gần viewport có giới hạn hoặc LRU theo ngân sách bitmap, cancel render xa viewport, hạ canvas và dọn text layer khi evict. Bảo toàn placeholder để không nhảy cuộn.

**Nghiệm thu:** PDF 100–500 trang, cuộn xuôi/ngược, zoom/đổi hướng liên tục trên Android RAM thấp. Số canvas lớn được giữ có trần; RAM không tăng tuyến tính theo số trang đã đi qua; không tái render vô hạn.

### A04 — Nhiều chủ sở hữu ghi trực tiếp `body.style.overflow`

**Vị trí:** `src/lib/browser/modal-dialog.ts:49`; `src/lib/components/audio/AudioMiniPlayer.svelte:128`; `src/lib/components/audio/AudioCatalog.svelte:248`; `src/lib/components/auth/SessionStatus.svelte:65`; `src/lib/components/practice/reader/PracticePreview.svelte:475`, `:495`; `src/lib/components/library/ReaderBoundary.svelte:951`.

Đã có helper đếm số khóa nhưng nhiều component vẫn tự lưu/khôi phục overflow, thậm chí gán rỗng khi unmount. Khi A mở, B mở, A đóng trước B: A có thể bật cuộn nền khi B còn mở; B đóng sau có thể trả lại `hidden` dù không còn modal. Biểu hiện giống app đơ hoặc nền vẫn cuộn sau hộp thoại.

**Khắc phục dự kiến:** một bộ quản lý khóa có owner/token và release idempotent; chuyển tất cả modal/reader/player về cùng helper. Tách xử lý focus/Back/Escape theo modal trên cùng.

**Nghiệm thu:** mở lồng reader→bình luận→đăng nhập, album→player, chuyển route khi modal mở; đóng theo cả hai thứ tự. Không khóa cuộn sót và không cho nền nhận thao tác khi modal trên cùng còn mở.

### A05 — Cache EN bị nhiễm nội dung fallback VI

**Vị trí:** `src/lib/browser/offline-bundled-resolver.ts:209`, `:214`, `:230`, `:238`.

Trong locale EN, biến `cache` trỏ `chapterCacheEn`. Nếu tải EN thất bại, nhánh tải `/chapters/` tiếng Việt vẫn `cache.set(id, chapters)` vào cache đó. Lần gọi sau lấy VI từ cache nên không thử EN lại khi mạng phục hồi, cho tới khi reload/module reset.

**Khắc phục dự kiến:** phân biệt ngôn ngữ thực của payload, lưu VI vào cache VI; fallback tạm thời không đánh dấu EN hoàn tất. Khi online/tải EN thành công, invalidate đúng query và nội dung reader nếu còn đúng sách/generation.

**Nghiệm thu:** EN lỗi lần đầu→hiện fallback→mạng phục hồi→đọc lại đúng EN mà không cần khởi động lại. VI không bao giờ được ghi vào EN cache.

### A06 — Mạng treo khiến ứng dụng chờ trước khi dùng dữ liệu đóng gói

**Vị trí:** `src/lib/browser/session-csrf.ts:26`, `:43`, `:50`; `src/lib/components/comments/CommentsPanel.svelte:146`.

Helper mạng chỉ dùng signal nếu caller cung cấp; không đặt deadline. `navigator.onLine === true` không đảm bảo backend tới được. Với mạng bắt được Wi-Fi nhưng không ra Internet, request có thể chờ timeout transport rất lâu, rồi mới vào catch và offline resolver. Signal bình luận dùng để đổi bài/unmount, không tạo deadline khi đứng yên.

**Khắc phục dự kiến:** deadline theo loại request, kết hợp signal caller, chỉ retry GET phù hợp và có backoff; không tự retry mutation không idempotent. Read tài nguyên bundled có thể ưu tiên local theo policy. Phân biệt hủy do người dùng với lỗi mạng.

**Nghiệm thu:** online=true nhưng request không hoàn tất, DNS lỗi, 503, rời màn hình giữa tải. UI thoát loading trong deadline đặt ra, fallback đọc được và không gửi trùng POST.

### A07 — Vòng đời và cập nhật của gói English chưa đầy đủ

**Vị trí:** `src/lib/browser/english-pack.ts:4`, `:17`, `:23`, `:39`; `src/lib/components/layout/EnglishPackDownload.svelte:15`, `:29`.

Phần được bổ sung ở công việc trước cũng nằm trong đợt audit này. Tải gói không nhận signal từ component; đổi về VI hoặc rời phiên không dừng lượt tải. Cache tên cố định, trả cache ngay và không kiểm revision/hash/ETag nên sách đã sửa trên R2 có thể không đến được máy đã tải. Cache HTTP một giờ trên R2 không tự làm mới entry trong Cache API. Một file lỗi làm toàn gói dừng ở vị trí đó. `cache.put` còn bị lặp giữa helper fetch và downloader.

**Khắc phục dự kiến:** manifest phiên bản/hash/kích thước từ R2, trạng thái từng sách và tổng byte; kiểm quota trước, resume và retry phần thiếu; signal hủy, timeout kết hợp signal, dừng/pause hợp lý khi đổi ngôn ngữ hoặc nền. Một nơi sở hữu cache write. Dọn phiên bản cũ sau khi bản mới hoàn tất.

**Nghiệm thu:** hủy sau 10 sách, đổi VI, đóng/mở app, quota đầy, sửa một sách trên R2, file giữa gói 404. Có thể phục hồi; sách cũ chưa cập nhật không bị báo là mới; không parse cả gói đồng bộ trên main thread.

### A08 — Tiến độ và leaderboard đọc dữ liệu thô không giới hạn tổng lượng

**Vị trí:** `src/lib/server/services/practice-community.ts:36`, `:53`, `:114`, `:138`, `:296`, `:310`; repository `practice-community-repository.ts:89`, `:148`.

Mỗi lần private progress gom mọi activity accepted theo trang 5.000 vào RAM, sau đó tính lại ngày/streak; đồng thời còn query totals và breakdown. Leaderboard tải mọi session accepted trong cửa sổ 31 ngày, group/sort trong Worker rồi mới lấy top 10. Có phân trang SQL nhưng tổng dữ liệu vẫn không bị chặn. Một lần mở bảng xếp hạng với R hàng cần ít nhất `floor(R/5000)+1` page query trong luồng hiện tại, chưa tính auth; payload cuối chỉ có 10 người không có nghĩa chỉ đọc 10 hàng.

**Khắc phục dự kiến:** summary theo owner/ngày/timezone, cập nhật idempotent khi session accepted; query tổng hợp cho bảng xếp hạng và cache công khai TTL ngắn. Giữ đúng opt-in/timezone và cách xử lý sửa/xóa/backfill. Đo EXPLAIN trước khi thêm index; không đặt LIMIT 10 lên session thô rồi tính sai ranking.

**Nghiệm thu:** fixture 1.000/100.000/1.000.000 session; đối chiếu kết quả với thuật toán cũ, query count/hàng đọc/RAM có mức mục tiêu. Quyền riêng tư không đổi.

### A09 — Backfill dữ liệu cũ chạy trên đường GET tiến độ

**Vị trí:** `src/lib/server/services/practice-community.ts:38`, `:100`, `:108`; `src/lib/server/repositories/practice-community-repository.ts:468`.

Mỗi privateProgress lại đọc JSON `practice_logs`, parse/normalize toàn bộ, đếm legacy sessions rồi mới quyết định có cần ghi. `updateProfile` gọi privateProgress hai lần, lặp cả công việc này. Cơ chế kiểm count chỉ là heuristic, không phải marker revision xác nhận từng ID đã migrate.

**Khắc phục dự kiến:** migration/checkpoint theo revision nguồn hoặc job on-write, không backfill nặng trên mọi GET. updateProfile dùng thông tin cần thiết một lần. Đảm bảo retry idempotent và cập nhật nguồn legacy vẫn được nhập đúng.

**Nghiệm thu:** xem tiến độ 10 lần sau backfill không đọc lại JSON lớn; thêm/sửa log được xử lý; crash giữa chừng không trùng/mất phiên. Đo query trước/sau.

### A10 — Bình luận không phân trang

**Vị trí:** `src/worker/api/views-and-comments.js:18`; `src/lib/components/comments/CommentsPanel.svelte:47`, `:317`; `src/lib/server/http/api-handler.ts:644`.

GET lấy mọi bình luận của bài bằng `.all()` và ORDER BY, sau đó render tất cả article vào DOM. Khi bài có nhiều bình luận: D1 đọc nhiều hàng, JSON lớn, thao tác mở sách/render có thể chậm. Index đơn `bai_viet_id` hiện có không đồng nghĩa bao phủ thứ tự `tao_luc,id`.

**Khắc phục dự kiến:** cursor `(tao_luc,id)`, tải root comments theo trang và replies theo contract rõ ràng; cân nhắc index ghép sau EXPLAIN. Cache công khai chỉ chứa projection không có contact; admin vẫn private/no-store. Tải thêm hoặc windowing khi danh sách lớn.

**Nghiệm thu:** 10.000 bình luận cùng bài, replies ngang ranh giới trang, post/reply giữa phân trang. Không trùng/mất bình luận; response đầu và số DOM bị giới hạn; không lộ email/điện thoại.

### A11 — Cleanup bảng lượt phát nằm trên mọi request ghi lượt nghe

**Vị trí:** `src/lib/server/services/album-plays.ts:17`, `:30`, `:36`, `:38`; `src/lib/server/http/api-handler.ts:620` (nhóm route album plays).

Một lượt POST gồm SELECT album/tracks, batch 3 statement (insert event, update total, DELETE mọi event cũ hơn 24h), rồi SELECT total: **5 statement** chưa tính session hook. DELETE đã có index thời gian nhưng vẫn chạy ở mọi lượt nghe; request đầu sau backlog có thể dọn nhiều hàng và giữ đường ghi D1 lâu hơn. GET album-plays cũng trả toàn bộ public totals, dùng JSON mặc định no-store.

**Khắc phục dự kiến:** chuyển cleanup có giới hạn batch sang jobs hiện có; tách khỏi đường nóng record play. Cân nhắc RETURNING/cache totals TTL ngắn và request dedup. Giữ nguyên quy tắc changes() để không đếm trùng; không chỉ bỏ dedup event mà quên retention.

**Nghiệm thu:** 1.000 playback mới và retry cùng playbackId; tổng đếm chính xác, SQL hot path giảm, cleanup có budget và không chặn lượt nghe.

### A12 — Failover dừng hoạt động sau khi lưu origin lần đầu

**Vị trí:** `src/lib/browser/url-fallback.ts:104`; `src/lib/browser/native-api.ts:21`, `:78`; `src/lib/browser/session-csrf.ts:47`.

`initUrlFallback` trả về ngay khi localStorage có URL. Nếu origin đó ngừng hoạt động sau này, không còn probe origin khác; resolveApiUrl tiếp tục dùng giá trị cũ. Request bình thường không yêu cầu đánh giá lại origin khi bị lỗi. Như vậy có danh sách dự phòng nhưng không phục hồi được trường hợp URL đã lưu bị hỏng.

**Khắc phục dự kiến:** origin health TTL và circuit breaker, single-flight probe khi lỗi transport/deadline; chỉ cho phép origin đã định trước. GET có thể thử lại có giới hạn; POST cần idempotency. Không chuyển cookie/CSRF tùy tiện qua domain khác hoặc kết luận 401/403 là host hỏng.

**Nghiệm thu:** lưu origin A rồi làm A lỗi, B hoạt động; phục hồi không xóa storage thủ công, không probe storm và không gửi mutation trùng.

### A13 — Rủi ro chồng lớp của banner English

**Vị trí:** `src/routes/+layout.svelte:201`; `src/lib/components/layout/EnglishPackDownload.svelte:43`; `src/lib/components/audio/AudioMiniPlayer.svelte:1755`, `:1772`; `src/lib/components/library/ReaderBoundary.svelte:1527`.

Banner là fixed toàn cục, z-index 1200, bottom 5rem; player mở rộng dùng 900/910, reader dùng 2000. Banner có thể phủ một phần player mở rộng, nhưng lại bị reader che mất nên người đọc không thấy tiến độ/lỗi tải. Trên màn nhỏ, banner nhiều dòng chưa chia sẻ vùng tránh va chạm với mini player/nav/keyboard.

**Đây là nguy cơ cần tái hiện, chưa khẳng định lỗi hình ảnh thực tế.** Phải kiểm tra thêm stacking context thực tế của từng component.

**Khắc phục dự kiến:** quy ước tầng modal/toast/player và một vùng thông báo global hoặc inline trong settings; tránh banner che tác vụ foreground, hỗ trợ safe-area/bàn phím/font lớn.

**Nghiệm thu:** ảnh 320/360/390/768 px, English đang tải + player mở rộng/reader/comment/login + bàn phím. Không che nút chính, không bị cắt và thao tác Back đúng lớp trên cùng.

### A14 — Fallback đọc PDF có thể tạo tải RAM lớn

**Vị trí:** `src/lib/components/reader/PdfCanvasReader.svelte:1280`, `:1304`.

Khi PDF.js load URL/range lỗi, catch fetch lại toàn file và gọi `arrayBuffer()`; riêng nhánh này không thấy deadline, AbortSignal hoặc giới hạn kích thước. Nó còn có thể nối tiếp lượng byte đã tải trước khi lỗi. `disableAutoFetch:false` cũng cần đo để xác định lượng tải nền. Khác với downloader PDF có kiểm giới hạn, không nên suy từ downloader rằng nhánh đọc này đã được bảo vệ.

**Khắc phục dự kiến:** ưu tiên sửa range/CORS/proxy, tải stream có trần byte và signal khi thật sự cần fallback; chặn file quá lớn trước/bên trong quá trình đọc. Hủy request khi đóng tài liệu/generation đổi.

**Nghiệm thu:** PDF 5/50/200 MB, upstream không có Content-Length, range lỗi, đóng reader giữa tải. Không cấp phát toàn file không giới hạn và không tiếp tục tải sau khi đóng.

### A15 — Kiểm thử hiện chưa đủ làm cổng phát hành

**Vị trí:** các test và log nêu ở mục 2.

15 file test fail gồm 3 suite import route đã vắng trong mobile và nhiều assertion bám tên biến/chuỗi HTML cũ. Có test thực sự liên quan principal isolation cần kiểm tra riêng; không kết luận tất cả là test lỗi thời. Kết quả 24 test i18n pass ở công việc trước không thay thế bộ kiểm thử đầy đủ này.

**Khắc phục dự kiến:** tách profile mobile/server, sửa đường import/mocks đúng kiến trúc, thay assertion nguồn dễ vỡ bằng kiểm tra hành vi ở vùng đã sửa. Trước mỗi thay đổi phải biết test nào đang fail nền để phát hiện lỗi mới.

**Nghiệm thu:** không suite import lỗi; test bảo vệ auth/principal/abort/atomicity/locale chạy thật và xanh. Không xóa assertion bảo vệ chức năng chỉ để giảm số fail.

## 4. Kế hoạch triển khai sau khi duyệt

### Đợt 1 — Bảo toàn nội dung và ngăn trạng thái đơ

- [ ] A01 + A02: thiết kế revision/staging và giới hạn binding, làm test failure injection trước khi sửa. Nếu cần migration, chuẩn bị bản nháp và kế hoạch rollback dữ liệu trước khi áp dụng.
- [ ] A04: thống nhất modal scroll lock, focus và Back/Escape.
- [ ] A05: sửa cache sai ngôn ngữ và quy tắc phục hồi sau lỗi mạng.
- [ ] A03 + A14: ngân sách RAM PDF, evict canvas, hủy tải đúng vòng đời.

### Đợt 2 — Hạn chế request và khối lượng D1

- [ ] Đặt baseline số statement, rows_read/rows_written, response bytes và độ trễ từng endpoint bằng fixture/local trước.
- [ ] A08 + A09: summary/progress/backfill, giữ đúng timezone/privacy/idempotency.
- [ ] A10: phân trang bình luận + query plan/index cần thiết.
- [ ] A11: dời cleanup khỏi ghi lượt nghe; tận dụng jobs hiện có, không tạo cron trùng.
- [ ] A06 + A12: deadline, fallback origin, retry có giới hạn.

### Đợt 3 — Tải ngoại tuyến và bố cục

- [ ] A07: manifest/version/quota/resume/cancel gói English.
- [ ] A13: tái hiện screenshot trước, chỉ thay bố cục khi xác nhận va chạm.
- [ ] Android QA: mạng tốt/yếu/mất mạng; nền/foreground; rotation; font lớn; bàn phím; đổi tài khoản; nhiều hộp thoại.

### Xuyên suốt — A15 và cổng nghiệm thu

- [ ] Chốt baseline test hiện tại rồi xử lý các suite lỗi kiến trúc; không đợi cuối dự án mới sửa kiểm thử.
- [ ] Sau từng nhóm: check/types + các test hành vi liên quan. Khi xong toàn bộ mới chạy bộ release phù hợp mobile/server và build Android.
- [ ] Kiểm tra D1 bằng query plan/rows_read trên dữ liệu thử, không benchmark ghi lên production.
- [ ] Chạy emulator/thiết bị Android RAM thấp để thu memory/frame/logcat; không gọi một phép tính bitmap là kết quả profiling.
- [ ] Báo cáo trước/sau có bằng chứng; giữ artifact test và ảnh. Chỉ sync/build/deploy những phần đã được duyệt.

## 5. Những điểm chưa kết luận là lỗi

- Presence native hiện được tắt ở `src/lib/browser/presence.ts:143`; không được tính heartbeat web là chi phí nền của mọi máy Android. Với web đang dùng, vẫn cần đo chi phí batch/analytics nếu traffic tăng.
- Migration seal đã cache trạng thái thành công trong `src/lib/server/http/runtime.ts:57`; không khẳng định mỗi request luôn tốn hai query kiểm schema. Cold start/concurrent request/failure có hành vi khác và cần đo nếu tối ưu thêm.
- `AudioCatalog.svelte:649` có abort controller khi unmount; test fail chuỗi không đủ chứng minh nó tiếp tục tải sau unmount.
- Session lookup từ cookie có truy vấn D1 nhằm kiểm tra phiên/role. Không đề xuất bỏ kiểm session hay cache dữ liệu cá nhân công khai để giảm request.
- Không kết luận thiếu index chỉ từ việc có ORDER BY. Migration trong repo có nhiều index; cần EXPLAIN và cấu trúc DB thực tế trước khi thêm.
- Không bảo đảm hết mọi lỗi sau quét tĩnh. Chồng khối, RAM/ANR và race trên thiết bị còn cần QA theo kế hoạch.

## 6. Phạm vi cần duyệt

Đề xuất duyệt **Đợt 1 trước**, đặc biệt A01/A02 vì có nguy cơ tác động dữ liệu sách. Đợt 2 có thể đụng schema/summary/index nên phải duyệt thiết kế cụ thể trước khi migrate production. Tài liệu này là kế hoạch để quyết định phạm vi; chưa phải cho phép tự triển khai các sửa đổi hoặc thay đổi production.
