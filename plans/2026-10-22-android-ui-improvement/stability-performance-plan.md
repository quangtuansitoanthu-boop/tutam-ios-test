# Kế hoạch rà soát lỗi và hiệu năng Android Tu Tập

Ngày: 22/10/2026. Trạng thái: đã thực hiện đợt sửa lỗi và QA đầu tiên; các bước đo trên máy thật và xử lý hợp đồng legacy vẫn còn. Xem [báo cáo triển khai](./implementation-report.md).
Đi cùng `plan.md` về giao diện. Ưu tiên ổn định trước khi thêm hiệu ứng.

## 1. Mục tiêu

App mở nhanh, thao tác phản hồi ngay, cuộn ổn định, đọc/nghe/tu tập không mất trạng thái, lỗi mạng hoặc lưu trữ có cách phục hồi rõ. Giảm lỗi vặt bằng cách tái hiện, sửa nguyên nhân và giữ kiểm thử hồi quy.

Không đặt cam kết “không bao giờ có lỗi”. Điều kiện phát hành là không còn lỗi nghiêm trọng đã biết trong phạm vi kiểm thử, có số đo hiệu năng và cơ chế theo dõi sau phát hành.

“Mượt như Rust” được chuyển thành các tiêu chí đo được bên dưới. Rust không tự sửa lỗi điều hướng, đồng bộ, mạng, WebView hoặc GPU. Giữ SvelteKit + Capacitor ở vòng tối ưu đầu; chỉ xem xét native/Rust cho đoạn CPU nặng đã được profile và chứng minh có lợi sau khi tính cả chi phí bridge, bảo trì và kích thước bộ cài.

## 2. Căn cứ ban đầu

| Bằng chứng từ source / lần chạy trước | Việc cần làm | Phân loại |
|---|---|---|
| Preview local trả 500, log optimizer có lỗi loader `.svelte` | Tái hiện trên Node/dependency đúng phiên bản; đối chiếu lockfile, cấu hình, cache và import; sửa tối thiểu, kiểm tra build mobile riêng | Lỗi môi trường preview đã quan sát; chưa kết luận APK lỗi |
| `scripts/build-mobile.mjs` có nhánh chép tài nguyên thất bại chỉ warning rồi tiếp tục | Chia asset bắt buộc/tùy chọn; asset bắt buộc thiếu hoặc sai checksum phải làm build thất bại; tạo manifest và kiểm tra gói cuối | Rủi ro đóng gói, cần kiểm chứng |
| Native Back dò selector của nhiều modal | Ghi rõ thứ tự lớp; kiểm tra chuỗi Back; tiến tới registry/stack chung từng bước | Rủi ro hồi quy khi giao diện thay đổi |
| `native-api.ts` xử lý native origin và API trả HTML | Kiểm tra static/native/SSR, origin thật, content-type, HTTP status, cookie/session và fallback | Boundary dễ sai, chưa kết luận lỗi hiện tại |
| Layout có khởi tạo best-effort và nhiều catch bỏ qua | Phân biệt lỗi trang trí với lỗi mất chức năng; thêm chẩn đoán có mã lỗi và phục hồi phù hợp | Khoảng trống quan sát cần đánh giá |
| Audio đã có generation, hủy request, lưu vị trí và `destroy()` | Giữ các bảo vệ, kiểm tra chuyển bài nhanh/đổi tài khoản/background | Nền tảng có sẵn, không viết lại tùy tiện |
| PDF đã có render cancellation, observer, giới hạn output scale và cleanup | Đo bộ nhớ và số canvas sau đọc dài/mở đóng; chỉ tối ưu nơi có bằng chứng | Nền tảng có sẵn, chưa xác nhận memory leak |
| Có `startVisibleInterval` và nhiều test đọc/nghe/tu tập | Tận dụng test và helper, kiểm tra coverage của APK thật | Tránh tạo hệ thống song song |

## 3. Giai đoạn A — baseline có thể tái lập

1. Ghi commit và danh sách thay đổi hiện tại; không reset hoặc ghi đè công việc đang có. Gắn bản build với phiên bản, build ID và hash artifact.
2. Kiểm tra Node 24 theo `package.json`, lockfile, Java/Gradle/Android SDK, Capacitor và Android System WebView. Không nâng hàng loạt dependency khi chưa biết nguyên nhân lỗi.
3. Chạy check, test hiện có và build ở môi trường riêng phù hợp; phân biệt web build với static mobile build. Lưu log và lỗi gốc đầu tiên.
4. Xác nhận luồng source → build → Capacitor sync → APK/AAB. Đối chiếu manifest asset trong output và Android package, kiểm tra không lấy lại file cũ khi copy thất bại.
5. Tạo bộ dữ liệu kiểm thử cố định: sách chữ, PDF dài/ảnh scan, album, nội dung đóng gói sẵn, nội dung remote, người dùng khách và tài khoản thử nghiệm.
6. Ghi model máy, Android/WebView, RAM, refresh rate, loại build và điều kiện mạng cho mỗi lần đo. Emulator phục vụ tái hiện; thời gian và độ mượt chốt trên máy thật.

Đầu ra: baseline report, build tái lập, bug register, danh sách test đã pass/fail/chưa chạy. Không coi thiếu thiết bị hoặc trace là kết quả pass.

## 4. Giai đoạn B — rà soát theo luồng quan trọng

| Luồng | Kịch bản bắt buộc | Kết quả mong muốn |
|---|---|---|
| Mở app | Cài mới, mở nguội/ấm, offline, lần đầu chưa cấp quyền | Vào được nội dung khả dụng; không trắng màn hoặc spinner vô hạn |
| Điều hướng | Đổi 5 tab nhanh; mở nhiều sheet; Back/cancel; deep link | Đóng đúng lớp; không thoát nhầm; giữ trạng thái hợp lý |
| Đăng nhập | Hủy OAuth, token hết hạn, đăng xuất rồi đổi tài khoản | Không lộ hoặc nhập nhầm dữ liệu riêng; request cũ không cập nhật người mới |
| Đọc | Mở/đóng liên tiếp, đổi chương, PDF dài, xoay màn, background/process kill | Khôi phục checkpoint đã lưu; không hứa giữ thay đổi chưa kịp ghi |
| Audio | Đổi bài khi đang tải; seek liên tục; khóa màn; tai nghe; cuộc gọi; hẹn giờ | Một nguồn phát theo quy tắc; vị trí đúng; không tự phát ngoài ý muốn |
| Tu tập | Start/pause/resume/finish; nhấn nhanh hai lần; background; mất mạng | Không ghi trùng; không cộng thời gian sai; đồng bộ lại được |
| Offline | Tải bị ngắt; dung lượng đầy; asset thiếu; dữ liệu cache hỏng | Không đánh dấu tải xong sai; dữ liệu cũ còn dùng được hoặc có cách tải lại |
| Thông báo | Cho phép/từ chối; đổi lịch, ngôn ngữ, múi giờ; nhấn thông báo lúc app đóng | Không nhắc trùng; vào đúng nội dung; không chặn app khi thiếu quyền |
| Cập nhật | Nâng từ bản trước, migration dữ liệu, asset/cache khác phiên bản | Giữ dữ liệu người dùng; không trộn gói mới với tài nguyên cũ |

Mỗi lỗi phải có build, thiết bị, dữ liệu, bước tái hiện, kỳ vọng/thực tế, log hoặc video, độ ưu tiên và kiểm tra lại sau sửa.

P0: mất/sai dữ liệu hoặc lẫn tài khoản, sự cố nghiêm trọng bảo mật. P1: crash/ANR, trắng màn, không đọc/nghe/hoàn tất được. P2: gián đoạn có đường vòng, lỗi trạng thái hoặc đồng bộ có phục hồi. P3: hình thức và tiện ích nhỏ. Ưu tiên thêm theo tần suất và số người bị ảnh hưởng.

## 5. Giai đoạn C — đo và tối ưu độ mượt

### Khởi động và tương tác

- Đặt mốc riêng: activity được mở, WebView có nội dung đầu tiên, thao tác chính dùng được, dữ liệu remote sẵn sàng. Không gộp thời gian mạng vào thời gian vẽ rồi gọi đó là lỗi render.
- Thu Perfetto cho từng luồng ngắn: mở nguội; đổi tab; cuộn thư viện; mở PDF; mở player. Ghép log JS/WebView để tìm long task và công việc synchronous.
- Kiểm tra import và bundle: editor/admin/PDF chỉ tải lúc cần; không mặc định chuyển toàn bộ component sang lazy load gây chậm mỗi lần mở.
- Tối ưu công việc trước khung hình đầu: đọc storage lớn, parse JSON, sort/filter danh sách, gọi bridge và khởi tạo nền. Chỉ chuyển parse/index nặng sang worker nếu trace cho thấy nghẽn.

### Khung hình và bộ nhớ

- `gfxinfo framestats` là chỉ báo nhanh; ghép Perfetto và profile WebView để phân biệt JS, layout, GPU và I/O. Không dùng riêng FPS trung bình để kết luận.
- Giảm render lại toàn trang do progress audio; giới hạn cập nhật UI theo nhu cầu. Xác minh hủy timer/listener/request khi đổi màn hoặc session.
- Đo canvas PDF và bitmap: kích thước, số trang giữ lại, tải song song, giải phóng khi đóng. Không làm mờ chữ chỉ để giảm bộ nhớ khi chưa so sánh.
- Chỉ thêm virtualization khi danh sách thực tế đủ dài và trace chứng minh cần; giữ scroll restore và khả năng truy cập.
- Dừng hiệu ứng và polling không cần thiết khi app ẩn; audio/phiên được phép hoạt động nền phải theo đúng vòng đời và chính sách Android.
- Chụp meminfo trước/sau 20 vòng mở–đóng reader/player, chờ trạng thái ổn định rồi so sánh; nếu tăng có xu hướng thì lấy heap/retainer evidence. Không gọi dao động GC là leak.

### Mạng, lưu trữ và đồng bộ

- Timeout và hủy request theo luồng; response đến muộn không ghi đè lựa chọn mới.
- Retry có giới hạn/backoff, chỉ cho lỗi phù hợp. Không tự retry mutation nếu chưa có idempotency hoặc kiểm tra chống ghi trùng.
- Phân biệt 401/403, 404, 429, 5xx, offline, timeout và JSON sai; không biến mọi lỗi thành danh sách rỗng.
- Kiểm tra principal isolation, version cache, transaction/migration IndexedDB, quota và ghi file dang dở; có phục hồi mà không xóa toàn bộ dữ liệu tu tập.
- Kiểm tra fallback domain cùng session/auth và tính tương thích dữ liệu; health check thành công không tự chứng minh mọi API đều dùng được.

## 6. Ngưỡng nghiệm thu đề xuất

Các giá trị dưới đây là mục tiêu sản phẩm ban đầu, chưa phải số đo hiện tại. Chốt lại sau baseline trên máy Android tầm trung được chỉ định.

| Chỉ số | Mục tiêu ban đầu | Cách đánh giá |
|---|---|---|
| Phản hồi hình thức sau chạm | p95 ≤100ms | Mốc input → frame phản hồi; tách hoàn tất mạng |
| Chuyển tab đã tải | p95 ≤300ms đến trạng thái dùng được | Ít nhất 30 lần theo kịch bản cố định |
| Mở nguội đến thao tác offline chính dùng được | p95 ≤2.5 giây | Ít nhất 30 lần; cùng máy, build và điều kiện |
| Khung hình | Hướng tới nhịp màn hình; ngân sách 16.7ms ở 60Hz | Phân bố frame time/jank, xem từng cụm giật; ngân sách khác ở 90/120Hz |
| Bộ nhớ | Không tăng tích lũy có thể tái hiện sau chu kỳ đóng màn | So sánh meminfo/heap; đặt trần theo baseline máy và tài liệu |
| Dữ liệu | 0 ghi trùng/lẫn tài khoản/mất checkpoint đã xác nhận lưu trong bộ test | Assertion trạng thái persisted và server, không chỉ ảnh UI |
| Release | 0 P0/P1 đã biết còn mở trong phạm vi phát hành | Toàn bộ gate bắt buộc pass, có smoke test APK |

Theo dõi crash-free sessions và ANR sau phát hành nếu có nguồn dữ liệu hợp lệ; mục tiêu ban đầu crash-free ≥99.9%, đọc kèm cỡ mẫu và khoảng thời gian. Không dùng tỷ lệ này để che lỗi mất dữ liệu hoặc suy ra “không có lỗi”.

## 7. Quan sát và chống lỗi quay lại

- Chuẩn hóa mã lỗi: chức năng, giai đoạn, build ID, trạng thái mạng và thời gian. Không ghi token, email, nội dung ghi chú hoặc dữ liệu tu tập riêng vào log.
- Phân loại catch: fallback vô hại có thể im lặng; lỗi mất chức năng cần log chẩn đoán và thông báo có hành động. Không hiện stack trace cho người dùng.
- Bổ sung error boundary/fallback phù hợp, nút thử lại và phục hồi trạng thái. Không tự reload toàn app giữa phiên tu tập.
- Mỗi bug có test hồi quy tại lớp phù hợp: unit cho quy tắc và race; integration cho storage/API; E2E cho luồng người dùng; Android thật cho plugin/vòng đời/khóa màn hình.
- Dùng các test sẵn có ở `tests/unit/audio`, `tests/unit/reading`, `tests/unit/practice`, `tests/e2e/audio.spec.ts`, `tests/e2e/practice-progress-convergence.spec.ts`. Test web không thay thế kiểm tra bridge native.
- Theo dõi trend cold start/frame/memory với cùng điều kiện. Mức chậm hơn >10% cần điều tra nếu vượt nhiễu đo; không thêm kiểm thử mong manh vào CI dựa trên máy ngẫu nhiên.

## 8. Thứ tự triển khai và điều kiện chuyển giai đoạn

1. **Ổn định môi trường và đóng gói:** preview/build hoạt động, manifest asset kiểm chứng được; ghi baseline trước thay đổi.
2. **Bảo vệ dữ liệu và phục hồi:** session, ghi nhận tu tập, offline outbox và migration; không còn P0/P1 của nhóm này.
3. **Vòng đời Android:** Back, deep link, audio background, thông báo, kill/restore; có log và kết quả APK thực tế.
4. **Tối ưu theo trace:** xử lý từng nút thắt lớn, đo trước/sau cùng kịch bản, giữ test hồi quy pass.
5. **Áp dụng giao diện mới:** thêm hiệu ứng vào các luồng đã ổn định, kiểm tra không làm giảm hiệu năng.
6. **Chốt phát hành:** chạy core gate hiện có, build mobile và smoke test artifact cuối. Không phát hành chỉ từ kết quả dev server.

Mỗi giai đoạn bàn giao report ngắn, bug register cập nhật, file evidence và thay đổi nhỏ có thể review. Lịch thực hiện ước lượng sau khi biết số lỗi và có thiết bị; không hứa thời hạn sửa hết trước audit.

## 9. Khi nào cân nhắc native hoặc Rust

Chỉ mở nhánh thử nghiệm nếu profile cho thấy một tác vụ tính toán cụ thể chiếm CPU lớn, giải pháp JS/worker/cache chưa đạt mục tiêu, và có benchmark đại diện. Ví dụ cần xác minh: xử lý dữ liệu cục bộ rất lớn hoặc thuật toán xử lý ảnh; hiện chưa có bằng chứng app cần Rust.

So sánh bản gốc và thử nghiệm về độ trễ đầu cuối, bộ nhớ, mức dùng pin, kích thước gói và độ phức tạp bridge. Audio background hoặc tích hợp hệ điều hành có thể cần native Android do vòng đời nền; đó không phải lý do tự động chọn Rust.

## 10. Tài liệu thực hiện

- Performance skill đã đọc: `C:/Users/Admin/.codex/plugins/cache/openai-curated-remote/test-android-apps/0.1.2/skills/android-performance/SKILL.md`.
- Khi đo: chọn một luồng, chốt ranh giới bắt đầu/kết thúc, lưu trace đúng lần chạy; Simpleperf cần quyền/build phù hợp, không có mẫu không có nghĩa là CPU không nghẽn.
- Lưu artifact theo build và lần chạy, gồm device/build metadata, logcat, Perfetto/gfxinfo, profile WebView, meminfo và kết quả test. Chỉ báo cáo những dữ liệu thực sự thu được.
