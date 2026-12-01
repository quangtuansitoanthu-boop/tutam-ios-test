# Rà soát tiếp tutam-mobile — 25/10/2026

Tiếp nối báo cáo ngày 23/10 và lượt đồng bộ chép kinh. Không lặp lại toàn bộ kiểm tra admin, hướng dẫn, công cụ công phu, audio, quyền thông báo và chép kinh đã thực hiện trước đó. Chỉ chạy lại phần giao nhau khi cần chứng minh hồi quy. Không dùng dữ liệu production, không deploy, không thêm dependency hoặc thay schema.

## Lỗi xác nhận và sửa

| Lỗi | Bằng chứng trước sửa | Thay đổi và xác nhận |
|---|---|---|
| Trang tiến độ tràn ngang 320px | E2E chiến dịch dài thất bại: body rộng 366px. Grid công phu ép cột 320px bên trong padding. | `PracticeProgressDashboard.svelte`: dùng `minmax(min(100%,320px),1fr)`. E2E đạt; đo lại 320/375/1440px ở hai theme đều bằng chiều rộng viewport, gồm tài khoản có dữ liệu breakdown. |
| Liên kết Tu tập bị đóng khi phiên đăng nhập ban đầu trả muộn | Test mới chặn phản hồi session: ca giữ preview thất bại, ca đã đóng preview đạt. | `tu-tap/+page.svelte`: sau khi chuyển principal ban đầu, cho xử lý lại đúng liên kết còn hiệu lực, một lần. Không phục hồi liên kết đã đóng, không bỏ cleanup khi đổi tài khoản. Hai ca đều đạt; mỗi ca 1 request session, tối đa 1 request chi tiết bài. |
| Checkbox quyền riêng tư giữ sai dấu chọn sau lỗi lưu | Hai test từ tutam-main đều thất bại tại assertion rollback sau PATCH 503. | Dashboard hiển thị profile từ mutation trong lúc pending, trở về profile server khi lỗi. Hai ca đạt pending/error/success/reload và đúng 1 PATCH mỗi thao tác. |
| Nhãn bảng quản trị dính giá trị | Test từ main thất bại: giá trị chỉ lệch 45,25px, cần tách cột tối thiểu 72px. | `admin-content-management.css`, `admin-community.css`: thay nhóm `:is(tbody,tr,td)` bằng selector tách rõ để giữ đúng kết quả sau minify. Test settings/members đạt; trạng thái bảng community có dữ liệu chưa được kiểm tra trực quan trong lượt này. |
| Chữ trục biểu đồ quá nhỏ | Test đo chiều cao chữ chỉ 5px ở mobile. | `TrafficChart.svelte`: đo chiều rộng canvas, giảm mật độ nhãn theo viewport, cleanup ResizeObserver. Chữ đo lại 13px; giữ tab chỉ số, bộ lọc thời gian và số liệu. |
| Header admin tràn ở 320px | Test body rộng 327px lúc resize; đo ổn định còn 321px, nút tài khoản vượt mép. | `admin-layout.css`: giữ nhóm actions không co, cho tiêu đề co lại, năm nút 44×44px. Đo thử và bản build cuối body=320px; drawer và điều hướng/bộ lọc vẫn đạt. |

Các file test thêm: `tests/e2e/practice-initial-link.spec.ts`, `tests/e2e/practice-privacy.spec.ts`. Khi mở rộng kiểm tra liên kết cũ `?sach=...`, baseline còn giữ tham số này sau khi đóng preview; bổ sung xóa nó tại `backToCatalog`, giống các alias `article/book/id`, để phiên trả muộn không phục hồi thao tác đã đóng. UI này không thêm request hoặc SQL.

`tests/e2e/practice-progress-convergence.spec.ts` được cập nhật theo UI hiện tại: preview có vị trí đọc dở dùng nút “Vào chế độ tu tập”; chờ DOM và phản hồi chương thay vì sự kiện load gồm tài nguyên ngoài. Giữ kiểm tra chương 2, scroll >800px, revision, vị trí phục hồi sai lệch tối đa 2px và không ghi các family legacy vào aggregate sync. Ca này đã đạt qua hai browser context độc lập. Các timeout trước đó không được tính là đạt.

## Kiểm tra chức năng: 66 ca E2E riêng biệt đạt

| Nhóm | Ca đạt | Phạm vi |
|---|---:|---|
| Tài khoản/cộng đồng/dữ liệu cá nhân | 5 | Logout lỗi giữ tài khoản và retry; tham gia lỗi/retry; ngày kỷ niệm giữ dữ liệu khi ghi lỗi; khôi phục member/admin qua reload. |
| Reader/PDF/EPUB/initial link/reading convergence | 15 | Theme, chữ và chương ảnh, EPUB ảnh, PDF xoay, toolbar mobile, bookmark desktop, liên kết giữ/đóng khi session chậm, vị trí đọc và annotation qua revision/context. |
| Thao tác reader và phục hồi speech | 11 | Cỡ chữ/chương, request trả muộn không mở lại sách đã đóng hay ghi đè sách mới, bookmark chương/offset/PDF độc lập, lightbox/focus, offline storage, hủy speech khi đóng/chuyển sách hoặc còn tải. |
| Annotation/offline/journey | 10 | Tạo/sửa/mở/xóa ghi chú bài/PDF qua context, highlight tối, yêu thích/lọc, hủy tải từng phần và retry, cold offline/reconnect, catalog lỗi, capability speech, công phu/chiến dịch ghi một lần và xuất PNG. |
| Accessibility và guest | 11 | Quote/dialog dài 320/390/844px, bàn phím/focus/vùng chạm, chi tiết ngày; giữ quyền guest theo source/tests hiện tại cho sách/công phu/audio. |
| Thư viện | 2 | Tag phổ biến và tìm kiếm khách. |
| Ca xác nhận mới và luồng bị ảnh hưởng | 12 | Chiến dịch dài 320px, liên kết công phu chậm phiên 4 ca (article/sach), quyền riêng tư 2 ca, đồng bộ công phu 1 ca, bảng/biểu đồ 2 ca, drawer/bộ lọc/tab quản trị 2 ca. |

Kiểm tra thủ công thêm: VI→EN, `html.lang`, nội dung cài đặt, giữ ngôn ngữ sau reload và EN→VI; không có API phát sinh trong lúc chuyển. Chưa kiểm tra tải trọn gói English qua mạng.

Năm ca tài khoản đầu chạy qua Cloudflare local D1. Phần lớn các ca còn lại chạy actual SvelteKit server/services với adapter D1 trên SQLite local tách biệt, vì Wrangler dev bị mất kết nối. Không mock auth/CSRF của server; một số test lỗi mạng/speech chủ động chặn phản hồi hoặc giả lập capability đúng mục tiêu. Harness đã bổ sung MIME `.mjs` và Content-Length trước khi chạy lại những ca PDF/download bị ảnh hưởng. Đây không phải bằng chứng hiệu năng hay rows D1 production. Upload PDF ảnh qua R2 không chạy trong harness này.

## Gate và Android

- `VITEST_MAX_WORKERS=2 npm test`: exit 0; 1.602 test đạt, 3 skip theo cấu hình hiện có; gồm check/build và các suite core. Không có script lint riêng.
- Nhóm 12 ca xác nhận cuối: 11 đạt trong lượt chung; ca còn lại đếm cả heartbeat khởi tạo do root trì hoãn 400ms. Sau khi chờ đúng phản hồi khởi tạo và API hoàn tất, chạy lại file admin-responsive đạt 2/2, vẫn bắt buộc 0 API trong resize. Không nâng timeout, retry hoặc bỏ assertion đồng bộ/hiển thị.
- Component quản trị tập trung: 13/13 đạt. Core cuối sau tất cả sửa source: exit 0, vẫn 1.602 đạt và 3 skip.
- `npm run build:android`: exit 0; adapter-static, cap sync Android và SHA-256 701 tài nguyên đạt. Không sync output Cloudflare vào native.
- JDK 21, `:app:assembleDebug -PqaApplicationIdSuffix=.remainingqa20261025`: BUILD SUCCESSFUL. Dùng package QA riêng, giữ dữ liệu app chính.
- Android emulator ngoại tuyến: mở thư viện/sách/chương đóng gói; đọc giọng nói khi không phát được có thông báo lỗi và trở lại trạng thái thử lại; Back đóng lớp công cụ rồi lớp đọc và về thư viện. Chưa chứng minh giọng đọc phát âm thanh thành công.
- Các thao tác native trên thực hiện với APK baseline của lượt rà soát. APK sau sửa đã build thành công nhưng cài cập nhật gặp pending install/`INSTALL_FAILED_DUPLICATE_PACKAGE` trong PackageManager của emulator; đã abandon đúng session QA. Chưa xác minh cold start của APK cuối trên emulator, không coi build thành công là native runtime đạt.
- Kiểm tra layout gồm tài khoản có dữ liệu: [320 sáng](screenshots/breakdown-320-light.png), [375 tối](screenshots/breakdown-375-dark.png), [desktop sáng](screenshots/breakdown-1440-light.png). Đã mở ảnh để quan sát. Không coi ảnh là chứng nhận accessibility toàn app.
- Ảnh quản trị đã mở lại: [header 320px](screenshots/admin-header-320-after.png), [bảng 375px](screenshots/admin-settings-375-light.png), [biểu đồ tối](screenshots/admin-analytics-375-dark.png). Ở 320px tiêu đề header được rút gọn; tiêu đề trang đầy đủ vẫn hiển thị trong nội dung.

## Ngân sách API/D1

| Hành động | API trước → sau | SQL trước → sau | Rows đọc/ghi | Cache/invalidation | Bằng chứng |
|---|---|---|---|---|---|
| Đổi viewport/theme của dashboard | Không thêm → không thêm | +0 → +0 | +0 | Giữ query/cache owner | Sửa CSS thuần; đo geometry 6 tổ hợp. |
| Resize biểu đồ/header/bảng admin | +0 → +0 sau khởi tạo | +0 → +0 | +0 | Không invalidate/refetch; giữ số liệu hiện tại | Test đo 0 API trong chuỗi 375→320→1440→375. Heartbeat khởi tạo 400ms của root được chờ riêng, không sửa hoặc tắt nó để làm test đạt. |
| Lưu hai tùy chọn quyền riêng tư | 1 PATCH → 1 PATCH | Không đổi service/repository; tổng SQL chưa đo | Chưa đo | Giữ setQueryData khi thành công, rollback dữ liệu hiển thị khi lỗi | Mỗi ca giữ đúng 1 PATCH cho từng lần lưu; không thêm GET. Payload không đổi. |
| Session ban đầu trả muộn khi mở liên kết Tu tập | 1 session → 1 session; chi tiết bài tối đa 1 trong hai ca mới | Không sửa SQL; tổng SQL của luồng chưa đo | Chưa đo | Dùng lại articleDetailCache và readerProgress owner | Hai test đếm session/detail, giữ dismiss. Khôi phục đọc tiến độ tài khoản theo luồng sẵn có; chưa đếm riêng toàn bộ request progress. |
| Mở lại liên kết đã đóng | Không tự mở lại → giữ nguyên | Không thêm SQL cho UI | Chưa đo toàn luồng | Không xóa dữ liệu/cache người dùng | Ca dismiss đạt trước và sau sửa. |

Không thêm endpoint, polling hoặc mutation retry. SQL/rows chưa đo không được coi là 0; các kết luận +0 chỉ áp dụng phần UI thuần. Không thay persisted keys, DTO, ownership, migration hoặc schema.

## Đối chiếu tutam-main

Nguồn: phiên **“Rà soát và tối ưu toàn bộ web”**, thread `01a16eb6-19d5-7803-874e-7c605e47e7a7`, worktree `C:/Users/Admin/.codex/worktrees/web-audit-validation/tutam-main`.

- Đã nghiên cứu `d400461` (privacy), `80768f0` (grid), `3307594` (preview), `e0728da` (sticky/touch/contrast), `a03e57a` (bảng/biểu đồ).
- Mobile có cùng lỗi privacy và grid; đã sửa/xác minh như trên. Preview mobile đã có margin 10px. Shell đã có `overflow-x: clip`, header measurement và nhóm sticky riêng; giữ các owner/safe area mobile, không chép nguyên bản web.
- Bản sửa bảng/biểu đồ `a03e57a` đã được phiên nguồn xác minh, hai lỗi cũng tái hiện ở mobile và đã đưa sang. Điều chỉnh thêm header admin riêng của mobile sau khi test phát hiện tràn 320px. Không chép translator hoặc thay owner mobile bằng bản web.
- Heartbeat `i-chi-u-l-i-tutam-main` theo dõi mỗi 15 phút tại chat mobile, giữ im lặng khi không có phát hiện liên quan; dừng khi phiên nguồn xong và mọi phát hiện liên quan đã được đối chiếu. Không gửi tin nhắn sang phiên nguồn.

## Giới hạn và hoàn tác

Chưa chạy toàn bộ release E2E trong một lượt; không kết luận toàn hệ thống không có lỗi. Chưa kiểm tra OAuth thật, R2/Drive production, iOS, thiết bị Android/iOS vật lý, OEM/pin, quyền bị từ chối hay giọng đọc thực tế trên thiết bị. Cần kiểm tra những mục này trước phát hành.

Không có thay đổi dữ liệu/schema cần rollback. Hoàn tác chỉ các hunk của nhiệm vụ và các test tương ứng, không reset cả file: checkout có nhiều thay đổi sẵn của người dùng. Các owner sửa trong lượt này: `tu-tap/+page.svelte`, `PracticeProgressDashboard.svelte`, `TrafficChart.svelte`, `admin-layout.css`, `admin-content-management.css`, `admin-community.css`; test mới gồm initial-link/privacy/admin-responsive, cùng cập nhật helper convergence.

Đã tạo nhánh `codex/remaining-app-audit-20261025`, giữ nguyên diff có sẵn. Chưa tạo commit: hai lần stage/commit ba file admin độc lập bị chặn bởi `.git/index.lock` trong lúc tiến trình Git khác hoạt động; không xóa lock hoặc dừng tiến trình của công việc khác. Không push. Skill dùng cho kiểm tra native: `android-emulator-qa`.

Runtime QA đã dừng, forward ADB riêng đã gỡ, package QA đã gỡ và các session cài thử đã abandon. Dọn thư mục `C:/Users/Admin/AppData/Local/Temp/tutam-remaining-audit-20261025-01` cùng log `tutam-audit2-*.log` bị bộ duyệt tự động chặn với thông báo “blocked by policy”; chưa xóa các file tạm này.

## Lượt 3 — các chức năng còn lại, trích dẫn và avatar trang chủ

Không chạy lại toàn bộ 66 ca phía trên. Tập trung phần chưa kiểm tra và các caller của session/home vừa sửa.

### Chỉnh theo phản hồi giao diện

- `src/lib/components/home/DailyDhammapadaCard.svelte`: đổi căn giữa/ngắt dòng cố định thành căn đều và xuống dòng tự nhiên, dùng `text-wrap: pretty` khi trình duyệt hỗ trợ. Không sửa nội dung, nguồn trích dẫn, cách chọn câu theo ngày hoặc dữ liệu sao chép. Đã kiểm tra 18 tổ hợp: Việt/Anh, sáng/tối, rộng 320/375/480/1440px, thêm câu ngắn. Chữ không tràn ngang và nội dung/nguồn giữ nguyên. Watermark vẫn được cắt theo thiết kế; không coi scrollWidth của watermark tuyệt đối là tràn chữ.
- `src/lib/stores/session.svelte.ts`: chuẩn hóa ảnh từ các alias hiện có, đọc được Facebook `picture.data.url`/`picture.url`, bỏ qua trường trống hoặc object không có URL trước khi chọn ảnh hợp lệ. Baseline hai ca mới thất bại: `[object Object]` và chuỗi chỉ có khoảng trắng; sau sửa 14/14 test session đạt. Giữ principal, credentials, session hydration và các storage keys/cache avatar hiện có.
- `src/lib/components/home/HomeGreetingHeader.svelte`: tài khoản đã đăng nhập dùng ảnh từ session; ảnh thiếu/tải lỗi dùng chữ cái tên tài khoản thay biểu tượng sen. Khách vẫn giữ placeholder cũ. Không suy đoán ảnh từ email, không thêm API provider hoặc proxy ảnh.

Ảnh đã mở để kiểm tra: [quote trước](round-3/quote-before-en.png), [English sau](round-3/quote-after-en-480-light.png), [Việt tối sau](round-3/quote-after-vi-375-dark.png). Source và font/màu sẵn có được giữ lại.

### Chức năng và kết quả

| Nhóm | Kết quả | Phạm vi |
|---|---:|---|
| Rà các chức năng chưa kiểm tra | 21/21 E2E | Lịch trang chủ sáng/tối ở 320–1440px; Top 10 và bình luận/phản hồi với role do server cấp; đọc tiếp 0/1/2/7 sách và xóa giữ sau reload; mốc cài đặt Việt/Anh; 7 legacy redirect giữ query; Top 10 Việt/Anh giữ 1.234 lượt xem; native fallback khi mạng online trả 503 hoặc HTML vẫn đọc được sách đóng gói. |
| Avatar Google/Facebook | 6/6 E2E | Hai provider × hai ngôn ngữ, refresh thiếu trường ảnh vẫn giữ ảnh cùng tài khoản; đổi tài khoản không mang ảnh cũ; server xác nhận guest xóa ảnh hiển thị; ảnh 404 có fallback danh tính. |
| Hồi quy auth/home bị ảnh hưởng | 4/4 E2E | Khôi phục member/admin bằng cookie, logout lỗi giữ dữ liệu/retry, thứ tự thẻ chào/lịch/trích dẫn và nút cài đặt vẫn dùng được. |
| Unit avatar/session | 14/14 | Hai ca mới thất bại trước sửa; giữ các invariant avatar đổi principal, clear, refresh, không khôi phục auth web từ localStorage. |
| `VITEST_MAX_WORKERS=2 npm test` | Exit 0 | 1.604 đạt, 3 skip có sẵn; check 0 lỗi/112 warning; web build và các suite core đạt. |
| `npm run build:android` | Exit 0 | Static build, cap sync và SHA-256 701 tài nguyên. |
| JDK21 `:app:assembleDebug` | BUILD SUCCESSFUL | APK debug package `vn.quangtu.tutam`, version 1.2.18/code21; không đổi appId, không cài đè app chính. |

Tổng lượt này là 31 ca E2E riêng biệt: 27 ca bổ sung và 4 hồi quy; hai ca Top 10 có chạy lại nhưng chỉ đếm một lần. Runtime là SvelteKit thực + D1-compatible SQLite local mới, không production; các test avatar giả lập phản hồi profile/ảnh nhưng dùng cookie/CSRF fixture hợp lệ cho API nền. Lượt đầu avatar dùng profile không có cookie/CSRF tương ứng gây refresh phụ và làm bộ đếm sai; đã sửa fixture, không sửa auth để chiều test. Không coi mock ảnh là đăng nhập OAuth hoặc tải ảnh provider thật.

Test mới: `tests/e2e/library-localized-popularity.spec.ts`. Cập nhật `tests/e2e/home-avatar.spec.ts` và `tests/unit/session-store.test.ts`; giữ assertion ảnh tải thật, hai lần GET session cho mở/reload và không lưu auth snapshot trên web.

### Ngân sách dữ liệu và đối chiếu main

| Hành động | HTTP trước → sau | SQL/rows | Cache và bằng chứng |
|---|---|---|---|
| Hiển thị/dàn chữ trích dẫn | +0 → +0 | +0 SQL, +0 rows | Dữ liệu tĩnh trong bundle; không thêm listener/timer/request. |
| Chuẩn hóa avatar khi session về | Không tăng GET session; mỗi mở/reload 1 GET trong test | SQL auth không đổi; tổng SQL/rows thực chưa đo | Giữ cache theo account id; test mỗi chu kỳ 2 GET, không thêm gọi provider. Ảnh tải trực tiếp qua img khi có URL hợp lệ. |
| Mở Top 10 lần đầu và lần lặp | +0 → +0 | +0 SQL cho mở modal | Catalog miss đã có 1 GET articles +1 GET views; hai lần mở/đóng modal vẫn tổng đúng hai GET đó ở cả Việt/Anh. Fixture kiểm số request, không đo rows D1. |

Đã đối chiếu commit mới `315fc70` bên phiên **“Rà soát và tối ưu toàn bộ web”**: main trước đó lấy English catalog tĩnh và bỏ request thống kê. Mobile không có nhánh bỏ thống kê này, vẫn tải catalog/lượt xem rồi mới localize; hai ca Top 10 chứng minh số liệu thật và đơn vị `views`, nên không chép bản sửa không tương ứng. Yêu cầu riêng bên main về bỏ Import JSON là thay đổi sản phẩm, không phải lỗi được tự đồng bộ/xóa tính năng trên mobile. Heartbeat theo dõi main vẫn hoạt động.

Chưa kiểm tra OAuth Google/Facebook và ảnh profile của tài khoản thật trên điện thoại; chưa kiểm tra iOS thật hoặc cài APK mới vào emulator đang có vấn đề installer. Không thay dependency, schema, auth contract, quyền hay dữ liệu người dùng. Không có skill mới cần áp dụng trong lượt này; dùng scripts/unit/E2E/Playwright sẵn có. Chưa commit vì index.lock của tiến trình Git khác còn tồn tại và các owner home/session có thay đổi sẵn chồng lấn; không xóa lock hoặc commit toàn bộ phần việc khác.

Runtime lượt 3 đã dừng. Lệnh dọn từng file `serve.mjs`, `wrangler.json`, `node-qa.sqlite` và thư mục rỗng `C:/Users/Admin/AppData/Local/Temp/tutam-audit3-20261025` bị bộ duyệt tự động chặn (“blocked by policy”); các file QA tạm vẫn được giữ lại.

## Lượt 4–5 — thời khóa, định dạng ngày, duy trì phiên và ảnh offline (25/10/2026)

### Thay đổi

- Đồng bộ main ee7f6ad/6fbcb07: thời khóa chỉ chọn Địa Tạng, Diệu Pháp Liên Hoa, Lăng Nghiêm, Dược Sư; luân phiên Đại Bi – Lăng Nghiêm – Sám hối oan gia trái chủ; bước đầu giữ Lễ Phật và mở màn lễ lạy có sẵn khi không có bài tương ứng. Giữ ID, category legacy, bản dịch Việt/Anh, timezone Việt Nam và fallback Lần hạt. Sửa thêm mô tả âm lịch bắt đầu bằng dấu “;” khi ngày có lưu ý nhưng không có tên dịp.
- Đồng bộ phần bên trong dialog Thời khóa/Đọc tiếp/Nhật ký: header, nút X, danh sách và vùng cuộn, token kích thước chung; giữ màu thẻ ngoài, hành động cũ, safe area và vùng chạm >=44px. Back native nhận diện nút đóng Đọc tiếp.
- Thanh Tịnh Tâm hiển thị ngày Việt dạng 25/10/2026; giữ English theo locale, input ISO, cleanSince, timezone và storage key.
- Duy trì phiên: lỗi 403/HTML/payload thiếu xác nhận trước đây có thể xóa tài khoản; web còn mất phiên trong bộ nhớ khi refresh lỗi. Nay giữ phiên khi lỗi tạm thời, chỉ xóa khi server xác nhận guest hoặc 401. Không phục hồi auth từ localStorage trên web. Người đã đăng nhập giữ host sở hữu cookie khi kiểm backend dự phòng; guest vẫn failover. Không đổi TTL cookie 14 ngày, HttpOnly/Secure, CSRF, quyền hay cách server thu hồi phiên.
- Sứ mệnh độ vong: đưa đủ 565 WebP vào assets/book-content/ và đổi riêng URL ảnh trong bản chương offline sang /assets/book-content/. Giữ 51 chương, ID, nội dung chữ, thứ tự và tiến độ. Tổng ảnh 71.363.306 byte (~71,4 MB), tăng dung lượng gói để đọc đủ ảnh không cần Internet.

### Owner/file

- src/lib/domain/practice/recommendations.ts, src/routes/tu-tap/+page.svelte: chọn thời khóa và mở Lễ Phật.
- src/lib/components/practice/catalog/PracticeRecommendations.svelte, PracticeContinueReadingShelf.svelte; src/lib/components/practice/tracker/PracticeTracker.svelte; src/lib/styles/tokens.css: dialog.
- src/lib/components/practice/thanh-tinh/ThanhTinhScreen.svelte: tái sử dụng formatter ngày.
- src/lib/browser/native-back-button.ts: Back đóng dialog Đọc tiếp.
- src/lib/stores/session.svelte.ts, src/lib/browser/url-fallback.ts: lỗi tạm thời và host cookie.
- static/offline-data/chapters/tt_1781081372340_1_xqcxo.json; assets/book-content/smdv-1ab0570c44ac47b5bb43f328aed7464b/: bản chương và ảnh offline.
- Unit: native-back-button, practice/recommendations, practice/practice-recommendations, session-store, native-backend-selection; thêm reading/bundled-book-images.
- E2E mới: practice-companion-dialogs, thanh-tinh-date-format, practice-routine-rotation, native-session-retention, bundled-book-illustrations.

### Xác minh

| Kiểm tra | Kết quả |
|---|---|
| Baseline trước sửa | 2 ca ngày sai locale; 1 giao diện dialog; 1 Back; 4 chọn thời khóa; 2 mô tả âm lịch; 9 duy trì phiên/chọn host; 1 asset offline thất bại đúng lỗi trước sửa. |
| Focused unit cuối | 107/107 đạt: session, host, expiry retry, role isolation, native auth, GET coalescing, rendering và 565 WebP (header/kích thước RIFF đầy đủ). |
| VITEST_MAX_WORKERS=2 npm test | Exit 0: 1.635 đạt, 3 skip; check 0 lỗi/105 warning như baseline; web build và toàn bộ core đạt. |
| E2E cuối trên static build | 10/10 đạt: 4 dialog Việt/Anh × sáng/tối; 2 định dạng ngày; 1 luân phiên/Lễ Phật/Back; 2 phiên sau ba ngày (403/503 rồi server xác nhận guest); 1 ảnh sách offline. |
| UI | 24 kiểm tra ba dialog ở 320/390/1440px và landscape 812×375, sáng/tối, gồm safe top 44px. Header đứng yên khi cuộn. Ảnh tại round-4/. |
| Android | Static build đạt; cap sync trong script gặp UNKNOWN khi mở capacitor.settings.gradle trên Windows. Chạy lại npx cap sync android exit 0; không sửa tay file sinh. SHA-256 1.266 tài nguyên và đủ 565 ảnh trong assets native đạt. |
| JDK21 :app:assembleDebug | BUILD SUCCESSFUL, exit 0; APK debug 242.811.336 byte. Đã mở ZIP APK xác nhận đủ 565 ảnh/71.363.306 byte. |
| Diff | git diff --check đạt trong file nhiệm vụ; không nới rule, assertion nghiệp vụ, timeout hoặc retry để che lỗi. |

E2E phiên dùng clock nhảy ba ngày và server fixture: đúng 3 GET session cho ba lần mở/reload, giữ host cookie, xóa cache khi server xác nhận guest. Đây không phải kiểm chứng cookie/OAuth thực sống ba ngày trên OS. E2E ảnh mô phỏng nhánh native offline trong browser, chặn API/CDN và xác nhận ảnh local giải mã được; không coi HTTP local của harness là WebView native thật.

Một số lượt đầu E2E timeout điều hướng ở runtime QA cũ; đã thay đúng runtime nhiệm vụ và chạy lại đạt 10/10. Lỗi ENOENT/EPERM output hoặc khóa file Windows khi build đã được chạy lại/hoàn tất sync và kiểm manifest. Không dừng tiến trình khác, xóa lock hay nới kiểm tra.

### Ngân sách request/D1

| Hành động | API trước → sau | SQL/rows | Cache và bằng chứng |
|---|---|---|---|
| Dialog, đổi buổi/theme, định dạng ngày | +0 → +0 | +0 SQL/+0 rows | E2E so số API trước/sau; giữ catalog/session root. |
| Tính thời khóa trên catalog sẵn có | +0 → +0 | +0 SQL/+0 rows | Không fetch từng gợi ý, giữ DTO/ID. |
| Refresh phiên khi cần | 1 GET → 1 GET | Không sửa lookup server; +0 SQL mới; rows thực chưa đo | Giữ coalescing/lịch refresh cũ; không polling hoặc replay mutation. |
| Host đã lưu lỗi, người đang đăng nhập | Tối đa 2 health → 1 health | Không thêm SQL; rows thực chưa đo | Giữ host cookie; guest failover kiểm unit. |
| Mở bài từ gợi ý | Cache hit 0; miss theo luồng đọc 0/1 GET, không đổi | Không sửa endpoint/query; rows thực chưa đo | Giữ cache/offline resolver; không prefetch khi đổi tab. |
| Ảnh sách offline | API +0 → +0; ảnh CDN → local | +0 SQL/+0 rows khi offline | 565 ảnh trong gói, render/lazy-load theo chương; không cần D1/R2 lúc đọc offline. |

Ảnh được tải một lần từ URL đã có trong sách để đưa vào source. Một lượt tải gián đoạn rồi tiếp tục file còn thiếu; chưa đo tổng lượt kết nối thất bại. Không gọi production API/D1 hoặc deploy. Fixture chứng minh ngân sách gọi client, không chứng minh rows/hiệu năng production.

Chưa chạy toàn bộ test:release hoặc OAuth Google/Facebook thật; cần test nhiều ngày, nền/foreground và ảnh offline trên thiết bị Android/iOS thật trước phát hành. Không thêm dependency, schema, quyền, storage key, push hay deploy. Không có skill mới; dùng owner và scripts/test sẵn có. Android đã sync, không cần người dùng lặp lại bước này. Hoàn tác bằng các hunk/file nhiệm vụ và bộ ảnh mới; không có migration/ghi dữ liệu người dùng cần phục hồi. Chưa commit vì index.lock của tiến trình khác còn tồn tại và owner có thay đổi sẵn chồng lấn; không xóa lock hoặc đưa phần việc khác vào commit.

### Lượt 5 — Chép danh hiệu, hướng dẫn thu gọn và màu thẻ Tu tập (25/10/2026)

Đã chuyển tính năng Chép danh hiệu từ tutam-main: 10 lựa chọn, bộ đếm 108 câu, hỗ trợ gõ tiếng Việt/IME và bản nháp riêng theo principal. Thẻ nằm ngay sau Lần tràng hạt. Bản nháp lưu tại thiết bị, không tự đồng bộ hoặc cộng thành tích. Giữ session root, API và storage cũ. Hướng dẫn chép kinh mặc định thu gọn khi vào màn hình; nút Xem hướng dẫn/Thu gọn giữ đầy đủ sáu mục và vùng chạm tối thiểu 44px. Giữ thay đổi nút Quay lại chung được cập nhật đồng thời trong checkout.

Màu thẻ: baseline fixture có 12 thẻ nhưng chỉ 10 nền khác nhau. Chép danh hiệu đổi sang xanh lá dịu; Chép kinh sang kem ấm; giữ màu hồng cho Tụng, đọc kinh. Thêm biến tại tokens.css bằng màu đã có trong hệ thống và ánh xạ tại practice-theme.css; tăng tương phản chữ cho các thẻ pastel bị thiếu tương phản. Sau sửa, 12 nền khác nhau và tương phản chữ >=4.5 trong bốn tổ hợp 375/1440px × sáng/tối; đã xem ảnh thực tế. Không đổi thương hiệu/font.

Chỉ rà bổ sung các luồng chưa có bằng chứng trong các lượt trước, không lặp lại toàn bộ audit:
- english-pack.ts: tải trọn gói gặp chương đã bundle nhưng chưa cache có thể báo lỗi. Cache byte đã xác thực digest/kích thước; khi manifest yêu cầu revision mới thì không dùng bundle cũ. Cache ấm không tải lại body; hủy tải giữ dữ liệu đã cache.
- FeedbackEmailModal.svelte và trang ca-nhan: chờ clipboard thành công mới báo đã chép; báo lỗi khi thiếu/bị từ chối; kết quả trả muộn không tác động dialog vừa mở lại; dọn timer.
- PhapBaoModal.svelte: validate bản nháp cũ, không ghi đè dữ liệu hỏng; thông báo khi storage hết dung lượng và khi xóa thất bại, không báo reset giả.
- NotificationBell.svelte: nhận principal/role khôi phục sau mount, xóa state riêng khi đổi principal/logout, bỏ kết quả request cũ. Lần mở đầu dùng dữ liệu vừa tải tối đa 30 giây, sau đó refresh khi mở để tránh thông báo cũ; không polling.

Owner thay đổi: src/lib/domain/practice/name-copying{,-copy}.ts; src/lib/browser/name-copying-storage.ts, english-pack.ts; src/lib/components/practice/name-copying/NameCopying.svelte, practice/catalog/PracticeCatalog.svelte, practice/copying/CopyingPreparation.svelte; src/routes/tu-tap/chep-danh-hieu/+page.svelte; src/lib/components/feedback/FeedbackEmailModal.svelte, phap-bao/PhapBaoModal.svelte, notifications/NotificationBell.svelte; src/routes/ca-nhan/+page.svelte; owner i18n copying-interface-en.json/translations.ts; tokens.css/practice-theme.css. File có thay đổi sẵn chỉ sửa hunk liên quan, không reset hay đưa phần việc khác vào commit.

Kiểm tra cuối:
- npm test trong snapshot QA cô lập: PASS, 1645 test pass/3 skipped theo cấu hình hiện có; đã gồm check và build web. svelte-check: 0 lỗi, 105 warning/10 file. Không có script lint, không báo lint pass.
- Playwright: 34/34 PASS (41.9s): name-copying, remaining-components, copying-preparation, practice-mode-colors, scripture-copying, account-logout, session-restoration. Có IME, offline, dữ liệu hỏng/cũ, quota, principal, clipboard trả muộn, notification hết TTL và màu/sáng/tối. Không thêm retry/skip hoặc hạ assertion. Helper màu hỗ trợ cả hex rút gọn do CSS minifier sinh.
- Snapshot dùng cùng source đã đối chiếu hash với checkout ở 16 owner liên quan; dùng metadata/dependency đã cài cùng phiên bản, không thêm dependency vào dự án. Cô lập vì build chạy đồng thời tại checkout từng ghi đè output; lỗi môi trường ban đầu không được tính pass. Fixture đăng nhập local và API mock không chứng minh OAuth/native/rows D1 production.
- npm run build:mobile: PASS, script sync 1273 build asset cho mỗi Android/iOS. Không chạy cap sync lặp. iOS bỏ qua CocoaPods/Xcode vì máy Windows, chưa compile iOS.
- Android JDK 21, gradlew :app:assembleDebug --console=plain: BUILD SUCCESSFUL, 195 task. APK cuối android/app/build/outputs/apk/debug/app-debug.apk: 242764802 byte. Đã đối chiếu SHA256 từng 1276 asset assets/public trong APK với native public (gồm file Capacitor sinh); đủ dấu tính năng mới, toggle hướng dẫn, palette và các bản sửa audit.
- Ảnh cuối lưu tại test-results/practice-colors-final-*.png, copying-guide-final-*.png, verified-name-copying-*.png; ảnh lỗi clipboard/bản nháp tại remaining-feedback-*.png và remaining-phap-bao-*.png.

Ngân sách dữ liệu (đo fixture/mock hoặc suy từ owner; không dùng số DTO thay rows quét):

| Hành động | API trước → sau | SQL trước → sau; rows đọc/ghi | Cache/invalidation; bằng chứng |
|---|---|---|---|
| Chép danh hiệu: mở/chọn/gõ/108 câu/trở lại | +0 → +0 | +0 SQL; +0 rows | Bản nháp principal-local; session root giữ nguyên; E2E không mutation practice/session |
| Màu thẻ/theme; hướng dẫn mở/thu gọn | +0 → +0 | +0 SQL; +0 rows | UI thuần, không fetch/poll hoặc lưu preference; E2E copying cloud 0 |
| Clipboard; validate/lưu bản nháp Pháp bảo | +0 → +0 | +0 SQL mới; rows backend chưa đo | Catalog ban đầu vẫn 1 GET theo fixture, nhập nháp 0 write; giữ key/format |
| English pack miss / hit | Body cần thiết theo manifest / 0 body khi cache ấm | Không D1 | Unit manifest đầy đủ với một bundle miss; browser fixture hai file tải hai body, reload vẫn tổng hai body. Manifest refresh theo TTL/module cũ; không khẳng định đã tải toàn pack remote |
| Admin khôi phục rồi mở chuông trong 30s | 0+1 → 1+0 GET notification | Mỗi GET service 2 SELECT admin/1 SELECT CTV theo source; tổng auth SQL và rows thực chưa đo | Scope principal/auth/role, coalesce khi đang tải; guest/member 0; không thêm session GET |
| Admin khôi phục rồi mở chuông sau 30s | 0+1 → 1+1 GET notification | Tăng một lần đọc endpoint; service SQL như dòng trên, rows chưa đo | Tăng để có badge ban đầu và nội dung mới khi mở. Mở các lần sau vẫn 1 GET như cũ; không timer/poll |

Một HTTP request có thể gồm nhiều SQL; số SELECT trên là owner service, không phải tổng middleware/auth hay số lần giao tiếp D1 đo thật. Chưa thu metadata rows D1; không truy cập production/remote. Các thao tác UI mới không tăng payload mạng.

Skill đã dùng: .claude/skills/capacitor-testing/SKILL.md và .claude/skills/capacitor-app-development/SKILL.md cùng tham chiếu liên quan; giữ storage owner theo quy tắc dự án, không cài Preferences. Không có công cụ Svelte autofixer trong phiên, dùng check/build thực tế.

Chưa chạy toàn bộ test:release, OAuth thật hoặc kiểm trên thiết bị Android/iOS thật. Android Studio Run sử dụng asset đã sync; không cần sync thủ công lại. Không deploy, schema, quyền, dependency hoặc push. Chưa commit do owner có thay đổi sẵn chồng lấn. Hoàn tác chỉ các hunk/file của nhiệm vụ; giữ bản nháp/storage hiện có, không có migration cần rollback. Không kết luận toàn hệ thống hết lỗi từ phạm vi kiểm tra này.

Dọn môi trường: đã dừng server QA. Bộ kiểm duyệt tự động chặn lệnh Remove-Item cho snapshot .cache/name-copying-audit-20261025, thư mục runtime tutam-name-copying-audit-20261025 trong TEMP và các log tạm theo chính sách thực thi (blocked by policy); chưa xóa, không thử vượt chặn. Report, ảnh và APK được giữ nguyên.
