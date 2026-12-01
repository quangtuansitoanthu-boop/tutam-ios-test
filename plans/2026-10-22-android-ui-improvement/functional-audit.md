# Rà soát chức năng và đề xuất sửa — đợt 1

Ngày 22/10/2026. Thực hiện sau đợt sửa giao diện theo các ảnh và yêu cầu trong chat.

## Cách kiểm tra

Đối chiếu source, chạy unit/component contracts, chạy API/server với D1 và R2 cục bộ, kiểm tra giao diện với API giả lập/chặn mạng, kiểm tra APK trên giả lập Android. Các phép thử tạo công phu, tham gia chương trình hoặc nhập ngày kỷ niệm chỉ chạy trong browser dùng dữ liệu thử. Không tạo membership, xóa bài/tài khoản hoặc ghi công phu lên hệ thống thật.

Các kết quả dưới đây tách rõ logic, giao diện và hoạt động trên thiết bị. Kiểm tra browser không xác nhận được phát âm thanh lâu trong nền, cảm biến hoặc lịch thông báo của hệ điều hành.

## Ma trận theo chức năng

| Chức năng | Đã kiểm tra | Kết quả / việc còn lại |
|---|---|---|
| Đăng nhập, phiên, CSRF | Session hydration, hết phiên, 401, cached token; API auth cục bộ | Unit và các ca auth đạt; không thực hiện lại OAuth Google/Facebook/Apple bằng tài khoản thật |
| Trang chủ | Thứ tự lời chào → lịch → trích dẫn; sáu ô mỗi nhóm; sáng/tối | Đạt. Đã bỏ thẻ Tiếp nối hành trình và phần trích dẫn trùng |
| Lịch âm, chọn ngày/tháng | Logic lịch, đổi ảnh, hình học hai cột, ngày ISO | Đạt trong phạm vi test; mảng kính và nút đổi ảnh không đè tôn tượng |
| Kỷ niệm cá nhân | Thêm bằng dương lịch, nhập tên, đổi tài khoản giả lập | Phát hiện mất thông tin dương lịch, request theo từng ký tự và dữ liệu không tách tài khoản; xem F03–F05 |
| Kinh sách / Reader | Catalog ngoại tuyến, mở PDF có hộp hỏi tải, chọn đọc online, đóng reader | Luồng mở/đóng đạt. PDF chưa tải không được coi là đã có nội dung ngoại tuyến |
| PDF / ảnh đã tải lên | Vòng đời upload → gắn bài → xóa bài → truy cập URL | Phát hiện URL vẫn đọc được sau tombstone trên D1/R2 cục bộ; F02 |
| Trích dẫn cá nhân | Domain lưu/đọc riêng tư; màn khách khi mất API | Màn mở được, không tràn ngang. Chưa thử tạo trích dẫn bằng tài khoản thật |
| Pháp thoại | Catalog đóng gói, mini player, lỗi media, lifecycle store, playback controller | Các bài kiểm tra liên quan đạt; phát dài khi tắt màn hình cần thử máy thật |
| Thiền định | Mở setup, bắt đầu, tạm dừng, tiếp tục, kết thúc; logic timer và foreground | Luồng browser và Back hộp chọn trên Android đạt. Chưa xác nhận cảm biến vật lý |
| Lần tràng hạt | Bắt đầu, một lần chạm tăng một hạt, nút quay lại; domain gesture/count | Luồng và logic đạt. Đã sửa selector Back Android bị sai tên class |
| Lễ Phật | Mở setup, vào không gian toàn màn hình, trở về setup | Đạt trong browser. Đếm bằng thao tác chạm trên máy thật cần vòng QA riêng |
| Thanh Tịnh Tâm | Onboarding cục bộ, chuyển SOS, quay lại; domain streak/check-in | Luồng browser và unit đạt; không ghi tham gia lên cộng đồng thật |
| Tụng kinh / trì chú / nghi thức | Catalog, nội dung Kinh Dược Sư đóng gói, bắt đầu, autoscroll, thoát | Luồng tụng đạt; màu header và điều khiển theo đúng nhóm. Âm thanh dài cần thử thiết bị |
| Thời khóa / tiếp tục công phu | Mở/đóng hộp gợi ý, điều khiển không bị che; domain recommendations/progress | Kiểm tra hiện có đạt; mục tiếp tục chỉ xuất hiện khi có lịch sử phù hợp |
| Công phu của tôi | Ghi thử 12 biến, xem thống kê, điều hướng/tải lại giữ dữ liệu | Đạt. Panel đang được giữ trạng thái mở sau tải lại; có thể cân nhắc cải thiện UX |
| Cộng đồng / tiến độ | Thất bại → thông báo → thử lại; membership, count, privacy, cache | Đã sửa client và lỗi SQL F00 ở source. Cần phát hành backend để sửa này có hiệu lực trên máy chủ |
| Cài đặt / hướng dẫn | Ngôn ngữ, theme giữ sau reload; tìm “thiền”, mở kết quả | Đạt trong browser; tìm được 7 mục hướng dẫn trong mẫu thử |
| Nhắc giờ / thông báo | Logic tạo lịch; permission abstraction; metadata package | Unit đạt nhưng major plugin không khớp Core; F06. Chưa thử nhận thông báo khi app bị tắt |
| Ngoại tuyến / đồng bộ | Read fallback, không giả thành công cho write, cache công khai, principal lifecycle | Các ca unit/PWA đạt; đồng bộ kỷ niệm còn F03–F05 |
| Quản trị thành viên | API/server cục bộ cho list, cập nhật, bảo vệ admin | Không đạt do source dùng cột chưa có trong migration; F01 |
| Worker / tác vụ nền | Legacy Worker và jobs unit | 52/52 và 14/14 bài đạt |

## Lỗi đã sửa trong đợt kiểm tra

### F00 — SQL tiến độ/cộng đồng dùng cột không tồn tại

`practice-community-repository.ts`, hàm `practiceBreakdown`, JOIN `practice_campaigns` qua `ps.campaign_id`; schema `practice_sessions` không có cột đó. Lỗi `no such column: ps.campaign_id` tái hiện trên D1 cục bộ và làm các ca tiến độ/riêng tư thất bại.

Đã bỏ JOIN này, sử dụng tiêu đề có sẵn trong evidence và dữ liệu bài/pháp thoại. Không thêm cột, migration, request hoặc query phụ. Sau sửa, bộ auth/API chuyển từ 7 ca lỗi xuống còn 1 ca lỗi độc lập ở quản lý thành viên. Những ca tiến độ, badge, privacy và legacy backfill liên quan đã đạt.

Đây là sửa source backend, chưa triển khai lên production. Cài APK mới không tự thay mã Worker đang chạy trên máy chủ.

## Lỗi mới: đề xuất sửa theo ưu tiên

### F01 — P1: quản lý thành viên không tương thích schema

**Bằng chứng:** `admin-members.ts` đọc/ghi `status`, `suspended_at`; các migration trong repo không thêm hai cột này cho `app_users`. API `/api/admin/members` trả 500 trong integration test. Tám ca quản lý thành viên trong bộ server bị lỗi cùng nhóm nguyên nhân.

**Đề xuất:** thêm migration tương thích cho trạng thái tài khoản, mặc định active cho dữ liệu cũ; kiểm tra schema trong bước phát hành; chạy lại các ca bảo vệ admin cuối cùng, tự hạ quyền và thu hồi phiên. Giữ số query nghiệp vụ hiện tại, không thêm kiểm tra schema vào từng request.

### F02 — P1: PDF đã xóa vẫn được phục vụ từ R2

**Bằng chứng:** ca `makes a relative uploaded PDF unreadable immediately after deleting its only article` thất bại. `getMedia` tiếp tục lấy object R2 dù lookup manifest active không còn trả dữ liệu; nhánh fallback có thể bỏ qua tombstone.

**Đề xuất:** dùng lookup hiện có để phân biệt manifest bị xóa và media legacy chưa có manifest; từ chối tombstone trước khi đọc R2; giới hạn fallback legacy và xử lý cache sau xóa. Dùng lại một lookup thay vì cộng thêm một query D1 cho mỗi file. Kiểm thử cả Range request, URL tương đối và file được nhiều bài dùng chung.

### F03 — P1: kỷ niệm cá nhân còn hiện khi đổi tài khoản

**Bằng chứng:** probe tạo dữ liệu dưới QA-A, đổi phiên sang QA-B rồi tải lại; giao diện QA-B vẫn thấy sự kiện QA-A. Dữ liệu đang nằm trong key chung `tutam_personal_lunar_events`. Kết quả: `accountSwitch.previousAccountEventVisible: true`.

**Đề xuất:** lưu/cache/outbox theo principal; xóa dữ liệu trong bộ nhớ khi đổi người dùng; bảo vệ callback đang chạy bằng generation/principal. Dữ liệu cũ giữ ở vùng khách để có thể khôi phục hoặc nhập chủ động, không tự gán cho tài khoản đăng nhập tiếp theo.

### F04 — P2: nhập dương lịch nhưng mất ngày dương lịch gốc

**Bằng chứng:** nhập 20/10 theo tab Dương lịch; modal chỉ lưu ngày âm đã quy đổi (11/9 trong mẫu 2026), thiếu `calendarMode`, `solarDay`, `solarMonth`. Các hàm format/matching tiếp tục xử lý theo âm lịch. Ngày cố định dương lịch có thể lệch vào các năm sau.

**Đề xuất:** giữ đầy đủ kiểu lịch và ngày gốc; dùng cùng một hàm matching theo `selectedDate` cho lịch tuần, trang chủ và thông báo; kiểm tra tháng nhuận, tháng thiếu, ngày 29/2 và lịch lặp hàng tháng. Tính toán hoàn toàn trên máy, không thêm request D1.

### F05 — P2, ưu tiên cao về D1: đồng bộ kỷ niệm quá nhiều và thiếu cơ chế phục hồi

**Bằng chứng:** trong Cài đặt, xóa nội dung ô rồi gõ 10 ký tự tạo 11 POST `/api/personal-events`. `oninput` gọi lưu rồi đồng bộ toàn danh sách; POST/GET không đặt `credentials: include` cho native cross origin; POST không kiểm tra `response.ok`. Hàm pull có định nghĩa nhưng không có caller trong source. Probe chặn toàn bộ API nên không ghi lên D1 thật.

**Đề xuất:** lưu local ngay; gom thay đổi thành một snapshot mới nhất theo principal; debounce và bỏ snapshot trùng; chỉ gửi khi phiên hợp lệ và có mạng; ghi outbox để giữ thay đổi chưa được xác nhận. Gom logic server thành upsert/JSON update phù hợp để tránh đọc-rồi-ghi toàn metadata. Pull một lần khi cần theo revision/cache và xử lý cả danh sách server rỗng. Có trạng thái đồng bộ lỗi để người dùng biết dữ liệu đang chỉ có trên máy.

**Tiêu chí nghiệm thu:** gõ 10 ký tự liên tiếp tạo tối đa một lần ghi sau khoảng nghỉ; lưu lại cùng dữ liệu không ghi; ngoại tuyến/khách không gửi; đổi tài khoản không gửi dữ liệu cũ; server lỗi không được báo đã đồng bộ.

### F06 — P2, rủi ro cần xác minh: plugin thông báo lệch major

Metadata đã cài: Capacitor Core/Android 7.6.9; Local Notifications 8.3.1 yêu cầu Core `>=8.0.0`. APK biên dịch được chưa xác nhận tương thích đầy đủ lúc chạy.

**Đề xuất:** thống nhất một bộ major được hỗ trợ, rồi thử permission, schedule, hủy và nhận thông báo khi app ở nền/tắt. Không mở rộng cả framework chỉ để sửa giao diện. Các phép thử này dùng lịch cục bộ, không cần D1.

### F07 — P2: legacy backfill chỉ so số lượng log

`backfillLegacyPracticeLogs` bỏ qua khi số session import đã có lớn hơn hoặc bằng số log hiện tại. Việc sửa/xóa log cũ mà không làm tăng số lượng có thể không phản ánh vào tiến độ đã import.

**Đề xuất:** đối chiếu revision/hash và ID thay cho tổng số; xử lý cập nhật/xóa có chủ đích, giữ idempotency; chuyển việc đối soát ra khỏi GET tiến độ thường xuyên. Batch các thay đổi cần thiết và đo số hàng đọc/ghi trước/sau trên dữ liệu mẫu lớn.

## Tiết kiệm D1 đã áp dụng trong phần cải tiến

- Trích dẫn và minh họa trang chủ dùng dữ liệu/asset đóng gói; đã bỏ thẻ resume cùng lượt tải progress của thẻ này.
- Dữ liệu cộng đồng chỉ có một owner là Query cache; loader không gọi lại cùng API. Cache chiến dịch/bảng xếp hạng 15 phút, không polling, không refetch theo focus/reconnect và không retry tự động.
- Danh sách chiến dịch trong form ghi công phu chỉ tải khi mở form có đăng nhập; dùng chung cache theo principal với màn cộng đồng. Không tải catalog audio phụ khi breakdown trống.
- Kiểm thử membership xác nhận: mở màn tải mỗi endpoint campaigns/leaderboard/progress đúng một lần; quay ra rồi vào lại khi cache còn mới không tăng các lượt đọc đó. Mutation cập nhật cache một lần.
- Đã bỏ một JOIN sai trong SQL tiến độ. Giữ heartbeat native đang tắt, không thêm vòng polling để tạo cảm giác realtime.

Số request API không đồng nghĩa số query hoặc số hàng D1 đọc/ghi. Cần đo tiếp `rowsRead`, `rowsWritten`, query volume và latency trên môi trường đại diện trước khi kết luận về quota thực tế; các chỉ số này được mô tả trong [Cloudflare D1 metrics](https://developers.cloudflare.com/d1/observability/metrics-analytics/). Không có dữ liệu quota tài khoản production trong đợt thử cục bộ này.

## Tổng hợp kiểm thử và giới hạn

- `tests/unit`: 95 file, 511 bài đạt.
- UI sửa theo chat: 29 bài đạt; gồm bốn trường hợp admin có/không có safe area để bắt lỗi header che nút ngay lúc mở.
- Functional browser probe: 10 luồng đạt; xem `audit-functional-results.json`. Dữ liệu thử tách riêng, không gọi production. Ca reader xử lý hộp hỏi tải PDF đúng thứ tự trước khi quay lại; ca tràng hạt xác nhận một chạm tăng đúng một hạt.
- Auth/API local: 90 đạt, 1 lỗi F01. Server local: 106 đạt, 9 lỗi F01/F02.
- PWA 14/14; jobs 14/14; Worker 52/52; đóng gói/deployment 68/68 đạt.
- Bộ unit + component rộng: 690 đạt, 26 lỗi trong 14 file contract cũ; không gỡ test hoặc phục hồi server route đã bỏ để che lỗi. Một contract community đã cập nhật theo cơ chế một owner tải dữ liệu và được chạy lại đạt.
- APK debug cài đè thành công; DOM WebView xác nhận lời chào/lịch/trích dẫn đúng thứ tự, không còn resume, không tràn ngang, không đè ảnh và không có hoạt ảnh trang trí vô hạn ở trang chủ.

Chưa gọi đây là kiểm tra phát hành hoàn chỉnh. Cần vòng máy thật cho audio dài khi khóa màn hình, tải PDF/audio lớn với mạng chập chờn, cảm biến, thông báo khi app bị tắt và chuyển tài khoản trong tác vụ đang chạy. Chưa có bằng chứng cần chuyển một phần app sang Rust.

Thứ tự đề xuất tiếp theo: F01–F03 → F04/F05 → F06/F07 → vòng thiết bị thật và xử lý các contract legacy.
