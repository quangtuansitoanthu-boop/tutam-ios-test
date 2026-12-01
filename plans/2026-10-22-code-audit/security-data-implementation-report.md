# Kết quả sửa bảo mật và bảo vệ dữ liệu — 22/10/2026

**Cập nhật cuối ngày:** Android đã được bổ sung quy tắc nhắc dài hạn và phục hồi sau reboot, thay thế giới hạn 45 ngày được ghi ở phần kiểm tra trước. Xem [báo cáo thông báo dài hạn](android-durable-reminders-report.md) và APK `output/security-data-20261022/tu-tap-reminders-durable-1.2.13.apk`.

## Phạm vi đã thực hiện

Đã sửa source, bổ sung test tái hiện và tạo APK kiểm thử. Chưa triển khai Worker, chạy migration production, cập nhật kho ứng dụng hoặc đăng nhập OAuth bằng tài khoản thật. Workspace có thay đổi song song về giao diện/kinh sách; các thay đổi đó được giữ nguyên. Các lượt QA cuối dùng bản chụp riêng để tránh ghi đè đầu ra build của nhau.

## Các bản sửa

| Nhóm | Kết quả |
|---|---|
| Apple native | Xác thực RS256 bằng JWKS Apple cố định; kiểm tra issuer, audience, exp, iat, nbf và kiểu subject. JWT giả, sai ứng dụng hoặc hết hạn bị từ chối trước khi tạo identity/session. Giữ nguyên cách tính ID Apple cũ. |
| Google native | Kiểm tra audience theo GOOGLE_CLIENT_ID, issuer, subject, thời hạn; chuyển đúng email_verified dạng chuỗi của tokeninfo sang boolean. |
| Facebook native | Kiểm tra debug_token, app ID, trạng thái, thời hạn và subject khớp profile. Không dùng email client cung cấp để gán danh tính. |
| Endpoint đăng nhập | Giới hạn body theo byte ngay khi đọc stream, kiểm tra kiểu dữ liệu, rate limit native, timeout provider và không trả/log exception thô chứa dữ liệu provider. Từ chối tài khoản suspended. |
| Phiên native | Ba provider trả CSRF và expiresAt thật. Client không tạo token/expiry giả cho phiên mới; cơ chế phục hồi token cache cũ vẫn còn. Quyền được đọc từ account D1. |
| Quyền trên giao diện | Bỏ suy diễn admin/CTV từ tên và email. Admin/CTV hợp lệ vẫn lấy role từ server. |
| Đăng nhập không reload | Cập nhật session store và phát sự kiện đổi principal; chỉ reload dự phòng khi store chưa mount. Test chặn cả phản hồi refresh cũ ghi đè tài khoản vừa đăng nhập và cache local của nó. |
| Metadata kỷ niệm | Sync thông thường bảo toàn namespace metadata của tính năng khác. Ghi kỷ niệm dùng JSON update nguyên tử, tăng shared sync_revision để các CAS đang chạy phải đọc lại. |
| Xung đột nhiều thiết bị | Danh sách kỷ niệm có revision riêng. Bản cập nhật cũ bị từ chối 409; client merge ba chiều các thay đổi độc lập, giữ cả hai bản khi xung đột và cho người dùng đối chiếu/chọn. Bản trước lựa chọn được giữ để phục hồi. |
| Tách tài khoản | Cache/outbox theo user ID; dữ liệu legacy không rõ chủ được giữ nguyên, không tự gán cho tài khoản đăng nhập tiếp theo. Callback và request được ràng buộc principal/generation; body ownerId chống gửi nhầm khi cookie đổi giữa chừng. |
| Đồng bộ bền vững | Lưu local trước; debounce 650 ms; không gửi lại snapshot trùng; không ghi khi khách/offline; lỗi server không xóa outbox. Pull nhận cả danh sách rỗng, được xếp thứ tự với write để phản hồi cũ không xóa dữ liệu vừa xác nhận. Có trạng thái lỗi, thử lại và xung đột trên UI. |
| Lịch cá nhân | Giữ kiểu lịch và ngày dương gốc khi thêm từ modal. Hiển thị/matching/ngày sắp tới theo lịch thực. Sửa tên không ghi đè ghi chú. Test qua nhiều năm và ngày 29/2. |
| Android release | Đưa mật khẩu ký sang android/keystore.properties được ignore hoặc biến môi trường. Giữ nguyên khóa ký; debug dùng khóa debug riêng; release thiếu thông tin ký sẽ fail. WebView debug chỉ bật ở bản debuggable. Bổ sung MIME .m4a/.aac. Bỏ wildcard *.workers.dev, giữ fallback host chính xác. |
| Thông báo native | Pin @capacitor/local-notifications 7.0.7 phù hợp Capacitor 7; hủy toàn bộ lịch bằng getPending + cancel, tương thích API v7. |
| Test cũ | Đồng bộ hai assertion cover local/CSS hover với hành vi hiện tại. Sửa selector ngày lễ và đường mở Kinh sách trong E2E; helper xác nhận phiên admin thật qua API. Test PID Windows có thời gian chờ hữu hạn 15 giây vì sử dụng nhiều truy vấn PowerShell/CIM; giữ toàn bộ assertion chống PID tái sử dụng. |

Không thêm schema/migration, không đổi SESSION_SECRET, tên cookie, ID Google/Facebook/Apple hay khóa ký release.

## Tương thích và giới hạn bảo mật cần biết khi phát hành

- APK cũ không gửi CSRF cho personal-events. Đường tương thích chỉ chấp nhận JSON với session hợp lệ; browser cross-site/origin không hợp lệ bị chặn. Client mới gửi CSRF thật và ownerId; token sai bị từ chối. Khi các APK cũ đã được thay thế, cần bỏ đường tương thích này để bắt buộc CSRF cho toàn bộ write.
- APK cũ không có revision/owner binding vẫn có hành vi thay toàn danh sách. Giai đoạn tương thích chưa thể bảo đảm chống lỗi client cũ như client mới; cần có mốc kết thúc hỗ trợ write của phiên bản cũ.
- Chưa bổ sung server-issued, one-use challenge cho Apple/Google native. Signature/audience/expiry đã được xác thực; chống replay vượt mô hình bearer ID token còn là bước tăng cường riêng, cần thiết kế rollout tương thích.
- Sửa này ngăn mất dữ liệu tiếp theo; không tự phục hồi metadata đã bị xóa trước đó. Key legacy local vẫn được giữ để có thể đối chiếu/phục hồi chủ động.
- Dữ liệu corrupt hoặc không đọc được không được trả thành danh sách rỗng thành công. Dữ liệu không hợp lệ bị từ chối, bản local còn trong outbox để chỉnh lại/thử lại.

## Kiểm thử thực tế

| Kiểm tra | Kết quả |
|---|---|
| svelte-check trên snapshot QA | 0 errors, 116 warnings trong 12 file |
| Unit/component đầy đủ trên snapshot mobile | 141 file, 849/849 đạt |
| Nhóm bổ sung session/auth/outbox/notification API | 43/43 đạt trên snapshot QA |
| Auth + API với D1/R2 cục bộ | 102/102 đạt; gồm native session thật, suspended account, stale revision, owner binding và hai mutation chồng nhau |
| Server | 115/115 đạt |
| Deployment | 73/73 đạt sau sửa timeout PID và cấu hình release/plugin |
| PWA | 14/14 đạt |
| Jobs / Worker / parity | 14/14, 52/52, 17/17 đạt trong lượt kiểm tra rộng |
| Migration | 9 đạt, 2 bỏ qua |
| Playwright trên bundle mobile tĩnh | 5/5 đạt: avatar vi/en sau refresh, điều hướng/catalog khi API mất, focus/Escape modal, lưu khi 500 → thử lại với CSRF → đổi tài khoản |
| Web build | Build Cloudflare thành công |
| Mobile bundle | Build static + Capacitor Android sync thành công; SHA-256 manifest xác nhận 679 tài nguyên |
| Android release / QA debug | Gradle assembleRelease và assembleDebug đều BUILD SUCCESSFUL với JDK 21 |
| Chữ ký APK | SHA-256 certificate khớp APK đang có: 210d08cf01e300eefd22d3c254af95ab614c506de6a7bd46d095dd5a438ab5a8 |
| Android emulator | Cài package vn.quangtu.tutam.securityqa riêng thành công; process hoạt động, WebView render nội dung. Đây là kiểm tra khởi động, chưa phải ma trận QA thiết bị đầy đủ. |

### Những lượt kiểm tra chưa đạt / chưa đủ kết luận

- Một số E2E cũ dùng selector/trang chủ không còn tồn tại; đã sửa selector và đường đi cho các ca liên quan.
- Lượt E2E đọc dài với Wrangler vẫn bị ProxyController/ProxyWorker báo `Network connection lost`; các test chờ response sau đó timeout. Không ghi nhận các test này là pass. D1 service/integration và luồng bundle tĩnh được kiểm tra độc lập; cần chạy lại ma trận đọc/quote trên runtime staging ổn định trước phát hành.
- Ca reader-defaults kỳ vọng mặc định light trong OS dark chưa khớp chính sách theme auto hiện có. Chưa thay chính sách theme trong đợt bảo mật này.
- Giả lập hiện hữu được dùng chung. Một lần dump UI khi màn hình ngủ và lỗi hardware UWB của Android emulator không được coi là crash app. Không xác nhận phát nền 30–60 phút, notification khi app bị hệ điều hành đóng, OAuth thật hoặc iOS từ phép kiểm tra này.
- 116 warnings có từ baseline còn nguyên; chưa dọn CSS hoặc đổi R8 chỉ để giảm số cảnh báo/dung lượng.

## APK kiểm thử

- File: `output/security-data-20261022/tu-tap-security-data-1.2.13.apk`
- Phiên bản: 1.2.13, versionCode 16; đây là candidate QA, chưa tăng versionCode để xuất bản store.
- Dung lượng: 157.868.705 byte.
- SHA-256: `4A1363BD1BD369F4F2EA357DBDDD0B596FA2EACF26D77D1BDA9F07392D2ABFB5`.
- Giữ 20 video, tổng 76.782.513 byte, bằng APK gốc; 70 tệp chương tiếng Việt, tổng 59.626.535 byte (APK gốc có 64).
- Audio trong workspace có các tối ưu song song từ công việc khác; không quy toàn bộ mức giảm APK cho bản sửa bảo mật.
- APK lấy từ snapshot QA. Các chỉnh sửa UI/kinh sách phát sinh song song sau khi chụp source cần được build hợp nhất trước phát hành chính thức. Đối chiếu 17 file trọng yếu: 16 khớp snapshot; +layout.svelte có chỉnh sửa UI song song về banner/prompt, vẫn giữ hook đồng bộ mới.

## Bước phát hành an toàn tiếp theo

1. Chốt bản source tổng hợp với các thay đổi đang diễn ra; chạy lại check/build và các test liên quan trên cùng bản chốt.
2. Xác minh production đã có migration 0026-member-status và các capability đang yêu cầu; xác nhận GOOGLE_CLIENT_ID/FACEBOOK_APP_ID/FACEBOOK_APP_SECRET đúng. APPLE_CLIENT_ID mặc định bundle ID vn.quangtu.tutam; cấu hình rõ nếu dùng audience khác.
3. Phát hành backend trước để có response CSRF thật, bảo toàn metadata và revision; giữ tương thích cookie/identity.
4. Kiểm tra Google/Facebook/Apple bằng tài khoản kiểm thử thật, admin/CTV/user, suspended account; kiểm tra APK nâng cấp tại chỗ bằng khóa ký cũ.
5. Kiểm tra đọc/quote nhiều thiết bị, offline/reconnect, thông báo và lifecycle trên staging/thiết bị; chốt rollout client rồi ngừng đường write legacy.
6. Audio foreground service, R8 và nén thêm tài nguyên là gói riêng sau đo/tái hiện. Không thêm permission đơn thuần rồi coi phát nền đã được sửa.

Log nằm trong `.cache/fix-*.log` và các snapshot `.cache/security-data-qa/.cache/`, `.cache/security-data-mobile-qa/.cache/`. Không có thao tác ghi D1/R2 production trong các test dữ liệu của đợt này.

## Bổ sung kiểm tra thông báo Android (22/10/2026, 22:14)

### Lỗi xác nhận và đã sửa

- Ngày lễ cá nhân trước đây chỉ được lưu/hiển thị, chưa được đưa vào LocalNotifications. Nay tạo lịch âm/dương theo ngày thực, nhắc 19:30 hôm trước và 06:00 ngày lễ nếu các khung nhắc tương ứng bật; tôn trọng công tắc riêng và master. Gộp các lễ cùng ngày thành một thông báo mỗi khung để không trùng ID.
- Đồng bộ lại khi thay đổi ngày lễ, công tắc, tài khoản, ngôn ngữ và khi trở lại app. Đổi tài khoản xóa lịch cá nhân cũ trước khi dựng lại; hàng đợi tuần tự tránh phản hồi cũ ghi đè lịch mới.
- Không xóa tất cả lịch trước khi tạo mới. Chỉ quản lý các loại daily_schedule/lunar_*/personal_*, tạo thành công rồi hủy ID lỗi thời. Nếu tạo thất bại giữ lịch cũ; đọc danh sách OS lỗi thì dừng thao tác. Android có thể nhận một phần batch trước lỗi nên vẫn cần retry, không coi đây là transaction OS.
- Không biến quyền denied thành prompt; không tự xin lại khi đã bị từ chối. Web trả false khi yêu cầu lịch nền vì chưa có dịch vụ Push cho lịch tương lai.
- Tắt vía Phật không còn bị lẫn tên vía trong thông báo Thập Trai/Thọ Khang. Danh sách thời khóa rỗng được giữ nguyên thay vì tự khôi phục mặc định; bỏ giờ/ngày trong tuần sai hoặc trùng.

### Bằng chứng kiểm thử

- Kiểm thử hồi quy ban đầu thất bại đúng ở hai lỗi: thiếu lịch cá nhân và danh sách thời khóa rỗng bị khôi phục. Sau sửa: 141 file, 858/858 unit/component pass; svelte-check 0 errors, 116 warnings baseline.
- Android bundle: 677 tài nguyên khớp SHA-256. Lệnh build-mobile dùng nhầm --android khiến kiểm tra thêm iOS thất bại sau khi Android đã đạt; đã xác minh lại độc lập manifest Android. Không coi iOS là đạt.
- Gradle assembleDebug + assembleRelease thành công. Cài cập nhật chỉ package QA vn.quangtu.tutam.securityqa; không gỡ/xóa dữ liệu package chính.
- Trên emulator Android: hệ điều hành nhận 59 lịch, gồm 2 lịch cá nhân QA và 55 lịch âm trong 45 ngày. Xác nhận lịch Vía Phật Dược Sư Lưu Ly thành đạo trong getPending thực của plugin.
- Sửa tên lễ thay được nội dung cả hai lịch; tắt công tắc xóa lịch cá nhân; xóa sự kiện không để lại ID QA. Đã khôi phục kho guest QA và dọn thông báo thử sau kiểm tra.
- Hai thông báo thử rút ngắn thời gian đã xuất hiện trong NotificationManager khi app ở nền. Ca thứ hai đi qua wrapper thật, channel tutam_daily, importance=5, id=19990002. Đây là xác minh giao nhận tức thời qua cùng cơ chế, không phải chờ đến ngày lễ thực.
- Bằng chứng local: .cache/notification-android-evidence.json, .cache/notification-android-edit-evidence.json, .cache/notification-android-feast-evidence.json; logs snapshot .cache/security-data-mobile-qa/.cache/notification-*.log.

### APK bổ sung

- output/security-data-20261022/tu-tap-security-data-notifications-1.2.13.apk
- SHA-256: 35DBDED41FEE711A2B7F9CF49003D4075CE646FEC013384EC1C8CAA1D5FE99A2.
- Chữ ký xác minh thành công; certificate SHA-256 giữ nguyên 210d08cf01e300eefd22d3c254af95ab614c506de6a7bd46d095dd5a438ab5a8.
- Candidate QA, cùng versionCode 16; chưa phát hành và vẫn cần chốt source với các công việc UI đang chạy song song.

### Giới hạn cần kiểm tiếp trước phát hành

- Lịch sự kiện hiện có cửa sổ 45 ngày, làm mới khi mở/trở lại app và thay đổi dữ liệu; nếu không mở app lâu hơn cửa sổ này thì các sự kiện xa hơn chưa được lập lịch.
- Plugin Android 7 dùng alarm không chính xác khi chưa có quyền exact alarm; Doze/tiết kiệm pin có thể làm trễ. Không thêm quyền đặc biệt hoặc hứa đúng phút khi chưa kiểm thiết bị thật.
- Chưa xác minh reboot, force-stop, nhiều hãng máy, hoặc chờ qua đêm; force-stop là tình huống khác app chạy nền. Chưa chứng minh iOS hay web Push.
- Công tắc sound/vibration trong settings chưa được nối đầy đủ với các Android notification channel vốn do OS quản lý; cần ca riêng để thiết kế migration channel, không ghi nhận đã sửa phần này.
