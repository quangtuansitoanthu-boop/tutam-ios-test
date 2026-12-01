# Kế hoạch khắc phục app sau rà soát mở rộng

Ngày: 22/10/2026. Phạm vi: source hiện tại trong workspace, kiểm thử cục bộ; chưa sửa code ứng dụng, chưa build APK mới, chưa triển khai Worker hay ghi dữ liệu production.

**Cập nhật triển khai:** đã thực hiện bản sửa ưu tiên bảo mật/dữ liệu và tạo candidate Android QA. Xem [kết quả triển khai và giới hạn kiểm thử](security-data-implementation-report.md). Phần phạm vi ở trên ghi nhận thời điểm lập kế hoạch; trạng thái mới nhất nằm trong báo cáo triển khai. Chưa deploy production.

## 1. Kết luận

Ưu tiên bảo vệ danh tính và dữ liệu cá nhân trước tối ưu dung lượng hoặc dọn CSS. Không gộp sửa xác thực, migration, audio native và nén tài nguyên vào một bản phát hành lớn. Không cam kết rủi ro 0%.

Các báo cáo cũ chỉ là đầu mối. Source hiện đã có migration 0026-member-status, chặn media tombstone và checkpoint/upsert legacy logs; không tiếp tục liệt kê các thiếu sót cũ đó như chưa sửa. Trạng thái triển khai production chưa được xác nhận.

## 2. Kiểm chứng đã thực hiện

| Kiểm tra | Kết quả |
|---|---|
| npm run check | 0 lỗi, 116 warnings trong 12 file |
| test:unit | 134 file; 795 đạt, 2 thất bại / 797 test |
| test:auth | 95 đạt |
| test:api | 74 đạt |
| test:server | 115 đạt |
| test:pwa | 14 đạt |
| test:jobs | 14 đạt |
| test:deployment | 67 đạt, 1 timeout; chạy riêng lại file lỗi: 8/8 đạt |
| test:migration | 9 đạt, 2 bỏ qua |
| test:parity | 17 đạt |
| test:worker | 52 đạt |
| Probe mất metadata kỷ niệm | Tái hiện bằng service thật và repository giả lập; bookmark sync không giữ personal_lunar_events |

Log trong `.cache/review-*.log`; đây là file tạm, không phải tài liệu lưu trữ lâu dài. Probe được đặt tạm trong .cache và đã dọn source sau kiểm tra. Chưa chạy build/release/E2E toàn bộ, OAuth thật, kiểm tra APK trên thiết bị hay kiểm toán production. Các suite xanh không chứng minh endpoint native-verify đã an toàn: chưa thấy test trực tiếp cho endpoint này trong các file test đã tìm.

## 3. Danh sách vấn đề và bằng chứng

### A01 — P0: Apple Sign-In chấp nhận JWT chưa xác thực

- `src/routes/api/auth/native-verify/+server.ts:143`: chỉ split, atob, JSON.parse rồi dùng sub tạo identity/session. Không kiểm tra chữ ký, issuer, audience, exp.
- Có thể giả mạo danh tính Apple; nếu biết sub của người dùng có sẵn, có nguy cơ tạo session cho danh tính đó. Đây là kết luận từ đường đi code, chưa tấn công hệ thống thật.
- Sửa: verifier riêng dùng Apple JWKS, giới hạn thuật toán, kiểm tra kid, issuer, audience theo cấu hình và thời hạn hợp lệ; thiết kế nonce/challenge chống replay đồng bộ với client. Xử lý JWKS rotation, timeout và lỗi provider theo hướng từ chối xác thực.
- Nghiệm thu: JWT giả, sai aud/iss, hết hạn, thiếu hoặc sai kiểu exp/sub, sai nonce bị từ chối trước mọi ghi D1; token hợp lệ đăng nhập được; identity ID cũ được giữ nguyên.

### A02 — P1: xác thực native Google/Facebook chưa ràng buộc token với app

- Google cùng file:33 chỉ gọi tokeninfo và kiểm tra sub, không so aud với client ID của hệ thống. Luồng Google web đã có kiểm tra aud trong google-oauth.ts.
- Facebook cùng file:84 chỉ gọi /me; không dùng debug_token để xác nhận app_id/is_valid/user_id như luồng Facebook web.
- Không đồng nghĩa ai cũng chiếm được tài khoản bất kỳ, nhưng token hợp lệ của ứng dụng khác có thể vượt qua ràng buộc ứng dụng đang thiếu.
- Sửa: Google kiểm tra audience được cấu hình, issuer và expiry/subject đúng kiểu; xác minh semantics email_verified của tokeninfo thay vì ép kiểu tùy tiện. Facebook tái sử dụng debugFacebookToken và kiểm tra app ID, subject, thời hạn theo tài liệu provider; không dùng email client gửi làm danh tính đã xác minh.
- Nghiệm thu: token hợp lệ nhưng thuộc app khác bị từ chối; xác thực thật của ba provider giữ nguyên user ID và quyền trong D1.

### A03 — P1: mất kỷ niệm server khi đồng bộ dữ liệu khác

- `src/lib/server/http/api-handler.ts:481`: personal events lưu trong sync_metadata.personal_lunar_events.
- `src/lib/server/services/sync.ts:434`: mergeSyncMetadata tạo object mới chỉ gồm các trường tombstone được liệt kê, bỏ personal_lunar_events và personal_events_updated_at; persistUserSync ghi đè toàn sync_metadata.
- Đã tái hiện: chuẩn bị metadata có kỷ niệm, gọi createSyncService().putUserSync với bookmark, nội dung ghi qua compareAndSetUserSync mất cả hai trường kỷ niệm.
- Endpoint personal-events còn đọc-rồi-ghi metadata mà không tăng/kiểm tra sync_revision; có nguy cơ ghi đè thay đổi đồng thời với sync thường.
- Sửa: quy định rõ quyền sở hữu namespace metadata, bảo toàn trường không thuộc mutation; cập nhật kỷ niệm bằng revision/CAS hoặc JSON patch nguyên tử phù hợp. Tránh thêm schema nếu cách cập nhật hiện tại có thể sửa an toàn.
- Nghiệm thu: bookmark/player sync không làm mất kỷ niệm; personal events không làm mất tombstones; hai ghi đồng thời không mất cập nhật; server lỗi không bị đổi thành dữ liệu rỗng thành công.

### A04 — P1: kỷ niệm trên máy không tách tài khoản

- `src/lib/browser/personal-lunar-events.ts:21`: key chung tutam_personal_lunar_events, không có principal; callback lưu/đồng bộ không được bảo vệ khi đổi tài khoản.
- Sửa: cache/outbox theo user ID ổn định, giữ dữ liệu khách riêng, reset state khi đổi principal, bỏ callback của principal cũ. Không tự gán dữ liệu legacy không rõ chủ cho tài khoản đăng nhập tiếp theo.
- Nghiệm thu: A → logout → B không thấy/gửi dữ liệu A; request A trả muộn không ghi đè B; logout/offline không mất dữ liệu đang chờ đồng bộ của A.

### A05 — P1: native session trả thiếu CSRF và quyền client suy diễn

- native-verify không trả session.csrfToken/expiresAt; native-auth.ts dùng mobile-session-token và thời hạn giả định.
- session-csrf.ts đã refresh token giả trước một số mutation, vì vậy không kết luận toàn bộ ghi dữ liệu đều hỏng.
- session.svelte.ts suy diễn role từ tên/email, kể cả khi server trả user. API quản trị đang có RBAC server; chưa chứng minh leo quyền server.
- Sửa riêng từng phần: trả session thật trong cả ba nhánh, bỏ token giả cho phiên mới nhưng giữ phục hồi cache cũ; chỉ dùng role từ server, kiểm tra trước các tài khoản admin hợp lệ trong D1 để tránh khóa nhầm UI. Chỉ bỏ reload khi đã kiểm chứng session events, principal/cache và avatar cập nhật đúng.
- Nghiệm thu: đăng nhập xong mutation đầu tiên dùng CSRF thật; cache phiên cũ phục hồi; tên Quang Từ/quangtu không nâng role user; admin D1 vẫn thao tác được.

### A06 — P1/P2: đồng bộ kỷ niệm thiếu hợp đồng bảo mật và phục hồi

- personal-lunar-events.ts:95–123 không gửi x-csrf-token, không đặt credentials include, POST không kiểm tra response.ok; pull bỏ qua danh sách rỗng và chưa tìm thấy caller ngoài định nghĩa.
- api-handler.ts:481–523: POST chỉ kiểm tra có session, không gọi enforceSameOriginMutation như các write route lân cận; GET nuốt lỗi thành events: []. Thiếu guard là sai lệch có thật, chưa xác nhận khai thác CSRF qua trình duyệt vì cookie đang SameSite=Lax và còn các ràng buộc transport.
- PracticeReminderCard.svelte:546 gửi lưu theo mỗi oninput. Trường title còn cập nhật cả note, có thể ghi đè ghi chú khi sửa tên.
- Sửa phối hợp client/server trong cùng gói tương thích: token thật + native JSON transport hiện có, guard origin/CSRF, validation dữ liệu, lỗi rõ ràng; local save ngay, debounce, deduplicate, outbox bền vững theo principal, xử lý server [] và xung đột thiết bị. Tránh bật guard server trước khi các bản mobile cũ có lộ trình tương thích.
- Nghiệm thu: gõ 10 ký tự liên tiếp tối đa một request sau khoảng nghỉ; cùng snapshot không gửi lại; khách/offline không gửi; 401/403/500 không báo đã đồng bộ; sửa title không đổi note; server [] có ngữ nghĩa rõ ràng và không tự xóa dữ liệu chưa sync.

### A07 — P2: sự kiện nhập dương lịch mất ngày gốc

- PersonalEventsModal.svelte:125 chỉ lưu lunarDay/lunarMonth sau quy đổi, thiếu calendarMode/solarDay/solarMonth; formatPersonalEventDateText cũng chỉ hiển thị âm lịch dù interface đã có trường dương lịch.
- Sửa: giữ ngày gốc và loại lịch; dùng một hàm matching/format cho modal, trang chủ và nhắc giờ; dữ liệu cũ mặc định lunar, không tự đoán lại ngày dương.
- Nghiệm thu: sự kiện dương lịch đúng ngày qua nhiều năm; 29/2 có chính sách rõ ràng; kiểm tra tháng âm thiếu/nhuận và lặp hàng tháng.

### A08 — P1/P2: cấu hình release Android và biên tin cậy WebView

- build.gradle: mật khẩu ký release nằm trong source; debug dùng signingConfig release. MainActivity.java:114 bật WebView debug luôn.
- capacitor.config.ts cho phép điều hướng trong WebView tới *.workers.dev và nhiều miền bên thứ ba. Đây là phạm vi tin cậy quá rộng cần rà lại đường mở link/bridge, chưa tái hiện khai thác.
- Sửa: secrets qua môi trường/Gradle properties không theo dõi Git, fail rõ khi thiếu; tách debug signing; chỉ bật WebView debugging ở debug. Kiểm tra key có bị theo dõi/chia sẻ không trước khi quyết định rotation theo Play App Signing; không tự thay khóa đang dùng vì có thể làm mất khả năng cập nhật.
- Thu hẹp allowNavigation theo các luồng cần thiết, mở nội dung bên ngoài bằng trình duyệt phù hợp; kiểm tra OAuth, link Drive/archive và media trước thay đổi.
- Không kết luận toàn bộ HTTP Internet đang được mở: network_security_config.xml hiện chặn cleartext ngoại trừ loopback.
- Nghiệm thu: APK release không debug; debug vẫn phát triển được; APK cập nhật đúng chữ ký; OAuth và deep link không gãy.

### A09 — P2: plugin Local Notifications lệch major Capacitor

- Đã cài local-notifications 8.3.1, peer yêu cầu core >=8; core/android hiện 7.6.9.
- Đây là lệch hỗ trợ dependency, chưa chứng minh crash trên máy thật.
- Sửa: chọn plugin phù hợp Capacitor 7 để hạn chế phạm vi, hoặc nâng toàn hệ khi có nhu cầu riêng; lock version nhất quán.
- Nghiệm thu thiết bị: cấp/từ chối quyền, đặt/hủy lịch, foreground/background, app đóng, đổi múi giờ/ngày; kiểm tra exact alarms theo API được hỗ trợ.

### A10 — P2: background audio chưa có triển khai native bảo đảm

- Manifest chưa có service mediaPlayback; MIME mapper thiếu .m4a/.aac. Chưa thử khóa màn hình trên thiết bị trong lần rà soát này.
- Sửa theo gói riêng: đo/tái hiện trước; nếu cần native playback, triển khai player/service, MediaSession, notification, audio focus và vòng đời. Thêm permission đơn thuần không đủ.
- Nghiệm thu: nghe 30–60 phút khi khóa màn hình, chuyển app, mất mạng, tai nghe/Bluetooth, cuộc gọi, pause/resume và Back; kiểm tra không phát trùng WebView/native.

### A11 — P2/P3: chất lượng kiểm thử và dung lượng

- Hai test library-components thất bại: cover URL được normalize local; CSS hover scale đã bỏ. Xác nhận yêu cầu offline/touch trước khi cập nhật assertion, không xóa test để có màu xanh.
- Một test nhận diện PID của công cụ worktree timeout 5s khi chạy suite, chạy riêng lại 8/8 đạt. Theo dõi độ chậm truy vấn process trên Windows, không xem là lỗi app đã xác nhận; không chỉ tăng timeout vô hạn.
- 116 warnings không tự chứng minh tất cả là CSS hoặc có ảnh hưởng hiệu năng đáng kể. Phân loại cảnh báo accessibility, reactivity, CSS trước khi dọn.
- APK hiện 223.592.260 byte (~223,6 MB / 213,2 MiB); minifyEnabled false. Chưa đo mức giảm R8 thực tế. Không cắt/nén audio trước khi kiểm tra loop liền mạch, chất lượng và mục đích offline. Giữ video offline theo định hướng hiện tại.
- Nghiệm thu: báo cáo APK/AAB trước–sau, thử release có shrinking với plugin/OAuth/reader/notifications, đo startup và bộ nhớ; không cam kết giảm 15–25 MB trước đo.

## 4. Thứ tự thực hiện

| Giai đoạn | Nội dung | Điều kiện hoàn tất |
|---|---|---|
| 0 — Chốt baseline | Ghi nhận thay đổi đang có trong workspace, xác định source/backend/APK đang phát hành; chuẩn bị D1/R2 cục bộ và bản sao lưu trước migration nếu cần | Không ghi đè công việc đang có; có điểm rollback và ma trận phiên bản |
| 1 — Chặn giả mạo danh tính | A01, A02; giới hạn body/provider input, timeout provider, rate limit native tương đương web và lỗi không lộ chi tiết nội bộ | Test âm tính token đầy đủ; OAuth hợp lệ giữ nguyên identity; native endpoint có integration tests riêng |
| 2 — Ngăn mất/lẫn dữ liệu | A03, A04, A06, A07 | Test đồng thời, đổi tài khoản và offline/outbox đạt; dữ liệu cũ giữ được; đo request/D1 trước–sau |
| 3 — Sửa hợp đồng phiên và quyền | A05; có thể tách thành PR nhỏ và làm song song theo thứ tự phụ thuộc khi bắt đầu triển khai | Native login trả session thật; các client cũ tương thích; role chỉ từ server |
| 4 — Android release | A08, A09 | Build release kiểm tra chữ ký, debug, OAuth, thông báo; không đổi khóa ký tùy tiện |
| 5 — Audio và dung lượng | A10, A11 | Có số đo và QA thiết bị; không giảm khả năng offline hoặc chất lượng âm thanh ngoài yêu cầu |
| 6 — Phát hành có kiểm soát | Chạy lại check/build và tất cả suite liên quan, E2E trọng yếu, kiểm tra bundle mobile/Android; phát hành backend/mobile theo tương thích | Theo dõi 401/403/5xx, sync conflict, crash và playback; rollback được |

## 5. Nguyên tắc bảo vệ ổn định

1. Mỗi lỗi có test hành vi thất bại trước, sửa tối thiểu rồi chạy lại test; không sửa bằng cách bỏ guard hoặc nuốt lỗi.
2. Không reset localStorage toàn bộ, không xóa outbox hoặc tự gán dữ liệu khách cho tài khoản.
3. Không thay identity key, cookie/session secret, keystore hoặc schema chỉ để làm test xanh.
4. Giữ cơ chế phục hồi CSRF của client cũ. Thay hợp đồng bảo mật phải xét APK cũ vẫn đang dùng backend mới.
5. Không deploy backend hoặc migration cùng lúc với đổi audio/asset nếu không có phụ thuộc bắt buộc.
6. Rollback code không được xóa dữ liệu mới; migration nếu cần ưu tiên bổ sung tương thích. Lỗi auth nghiêm trọng không được rollback về verifier chấp nhận token giả: chuẩn bị phương án tắt riêng provider bị ảnh hưởng.
7. Đánh giá D1 bằng query/rowsRead/rowsWritten và contention, không chỉ số request. Không thêm polling hay schema probe trên mỗi request.

## 6. Tài liệu đối chiếu

- Google OIDC: https://developers.google.com/identity/openid-connect/openid-connect
- Apple verification: https://developer.apple.com/documentation/signinwithapple/verifying-a-user
- Android background playback: https://developer.android.com/media/media3/session/background-playback
- Android URI loading: https://developer.android.com/privacy-and-security/risks/unsafe-uri-loading
- Workers practices: https://developers.cloudflare.com/workers/best-practices/workers-best-practices/

Các tài liệu là cơ sở yêu cầu nền tảng; các lỗi được ghi ở trên dựa trên source và kết quả kiểm thử cục bộ, không phải xác nhận đã khai thác production.
