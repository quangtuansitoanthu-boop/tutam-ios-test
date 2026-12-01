# Kế hoạch tổng hợp yêu cầu trong chat — 07/11/2026

Cập nhật theo giờ Việt Nam. Tổng hợp từ nội dung chat, báo cáo đối chiếu và nhật ký của phiên. Đây là kế hoạch bàn giao, không phải xác nhận mọi vấn đề đã được sửa hoặc quyền tự động triển khai production.

## 1. Mục tiêu và phạm vi đã chốt

- Kiểm tra báo cáo ban đầu; chỉ báo cáo lỗi thực sự tồn tại và khả năng còn thiếu, phân biệt lỗi sản phẩm với lỗi kiểm thử.
- Sửa các lỗi đã xác nhận về vùng chạm nút, cảnh báo CSS và hai vấn đề kiểm thử; không thêm tính năng, giữ bố cục, kiểm tra hồi quy đầy đủ.
- Làm rõ quyền lưu ảnh, yêu cầu của Google/Apple và khả năng chống sao chép app.
- Đề xuất chống sao chép nhưng chưa triển khai; bảo toàn web, Android/iOS và offline.
- Điều tra và xử lý đăng nhập Facebook trên iPhone; Android đang đăng nhập được bằng cùng tài khoản.
- Kiểm tra ảnh Phật chưa cập nhật trong iOS TestFlight build 8.
- Nghiên cứu đăng nhập iOS qua app Facebook, SDK mới, Meta App ID mới và trình duyệt hệ thống; không coi bất kỳ hướng nào là đã thành công khi chưa thử trên iPhone.
- Yêu cầu hiện tại sau khi duyệt kế hoạch: triển khai luồng Facebook iOS, sửa avatar Android và đồng bộ ảnh Phật; ghi kết quả thật vào kế hoạch/nhật ký. Không tự deploy production hoặc upload bản phát hành.

## 2. Quy tắc phải giữ khi tiếp tục

- Chỉ làm trong `tutam-mobile`; mọi tác động đến `tutam-main` hoặc backend/cấu hình dùng chung phải nêu phạm vi và xin phép rõ ràng theo AGENTS.md.
- Giữ dữ liệu, tiến độ, storage keys, session contract, offline và liên kết tài khoản người dùng hiện có.
- Không tự thêm/nâng dependency hoặc đổi major Capacitor. Nêu phiên bản, lý do và tác động trước khi xin duyệt.
- Tính HTTP/D1/SQL/rows và cache trước khi triển khai thay đổi luồng dữ liệu; không thêm polling đăng nhập.
- Chức năng mới có UI phải có bản xem trước được duyệt; giữ bố cục hiện tại ngoài phần được chấp thuận.
- Sau sửa code, chạy các gate bắt buộc và build mobile để sync Android/iOS. Không coi sync local là cập nhật bản TestFlight đã cài.
- Không tự đóng gói APK/AAB/IPA, upload TestFlight, deploy backend hoặc đổi production chỉ vì được yêu cầu nghiên cứu/đề xuất.
- Người dùng đã cho phép phối hợp với chat “Xác nhận quy tắc sync Android/iOS”; phối hợp quyền sở hữu build/test khi cần để tránh chạy chồng checkout.
- Không dùng doanh nghiệp ảo, giấy tờ giả, tạo thông tin danh tính hoặc vượt hạn chế của Meta.

## 3. Báo cáo ban đầu và sửa lỗi đã hoàn thành

| Yêu cầu | Trạng thái theo nhật ký | Giới hạn |
|---|---|---|
| Kiểm tra lại các nghi vấn trong báo cáo | Đã có báo cáo đối chiếu | Không phải kiểm toán toàn bộ app |
| Vùng chạm modal Ngày Lễ Cá Nhân | Đã nâng nút đóng/lưu/hoàn tất lên tối thiểu 44px | Chưa thử bàn phím/safe area trên iPhone thật |
| 94 cảnh báo CSS unused selector / 12 file | Đã xử lý; có đối chiếu compiled live CSS | Không suy diễn mọi cảnh báo tương lai đều đã hết |
| Unit test reset chép danh hiệu phụ thuộc thứ tự thời gian | Đã sửa theo contract bảo toàn log không liên quan | Không phải bằng chứng app từng mất dữ liệu |
| Helper E2E Tu Tập chờ GET session không cần thiết | Đã sửa điều kiện chờ phù hợp hydration | Giữ cơ chế không fetch session thừa |
| Hồi quy và sync native cho nhóm sửa trên | Đã hoàn tất theo nhật ký phối hợp | Không phải kiểm thử OAuth iPhone thật hoặc bản phát hành mới |

Bằng chứng ghi nhận khi hoàn tất: check 0 lỗi/0 cảnh báo; unit 2.467 đạt và 1 skip có sẵn; component 191 đạt; các nhóm core đạt; 46 ca E2E liên quan tính theo hợp các lượt chạy đạt; kiểm tra UI riêng 8 E2E và 12 tổ hợp đạt; sync và đối chiếu asset Android/iOS đạt. Lượt E2E rộng ban đầu có lỗi, không được đổi thành tuyên bố “toàn bộ 708 ca đều xanh”. Các số này là kết quả lịch sử của snapshot đã kiểm tra, chưa chạy lại cho tài liệu này.

Nguồn: [Báo cáo đối chiếu](audit-evidence/2026-11-07_verified-report.txt), [nhật ký sửa lỗi và hồi quy](session-logs/2026-11-07_11-11-44_verified-audit-fixes.txt).

### Các tính năng thiếu đã ghi nhận, chưa được chọn triển khai

- M01: nhiều mốc audio do người dùng đặt, có tên/ghi chú và nghe lại; app đã có lưu vị trí tiếp tục nghe.
- M02: màn hình tổng hợp quản lý dung lượng offline theo nhóm; app đã có một số thao tác xem/xóa audio và PDF riêng.
- M03: xuất thiệp câu kệ dọc 9:16; bản vuông 1:1 đã có.

Đây là đề xuất, không phải lỗi phải sửa ngay. Người dùng yêu cầu chưa thêm tính năng mới; không đưa vào đợt sửa Facebook.

## 4. Lưu ảnh và chống sao chép — chưa có yêu cầu triển khai thêm

### Lưu ảnh

- Đã giải thích: luồng Android dùng MediaStore ở bản phù hợp hoặc trình chọn nơi lưu; không phải mọi thao tác lưu đều cần quyền bộ nhớ rộng.
- iOS hiện được ghi nhận lưu PNG qua luồng WebView/download, chưa phải lưu trực tiếp Photos bằng native.
- Không kết luận app vi phạm chỉ vì không hiện hộp xin quyền. Nếu đổi sang ghi Photos, phải kiểm tra API/quyền/plist và thử thiết bị thật.
- Chưa triển khai thêm cơ chế quyền hoặc lưu Photos trong chat này.

### Chống sao chép

- Đã có báo cáo bảo mật và phương án; tài nguyên client/offline có thể trích xuất, không hứa chống sao chép tuyệt đối.
- A: kiểm soát gói phát hành, sourcemap và dữ liệu nhạy cảm; ưu tiên trước nếu được chọn.
- B: thử làm rối có chọn lọc trong bản riêng, đo hiệu năng và hồi quy; chưa được triển khai.
- C: nghiên cứu attestation ở chế độ quan sát trước; không khóa offline/web/bản app cũ, không tự thêm kiểm tra mạng khi mở app.
- Không chuyển nội dung offline lên server để chống copy.

Nguồn: [Báo cáo bảo mật](audit-evidence/2026-11-07_clone-resistance-security-report.md), [phương án chống sao chép](audit-evidence/2026-11-07_anti-clone-proposal.txt).

## 5. Facebook iOS — dữ kiện đã xác nhận

- Người dùng bấm **Đăng nhập bằng Facebook** trong hộp đăng nhập ở TestFlight, không phải thao tác liên kết tài khoản sau đăng nhập Google.
- Android đăng nhập bình thường; người dùng xác nhận cùng tài khoản trên Android/iPhone.
- Ảnh lỗi tại `limited.facebook.com` và ảnh Safari tại `facebook.com` đều ghi **“Ứng dụng không hoạt động”** trước khi app nhận token/callback.
- Meta App ID cũ: `2174388996483129`; Bundle ID iOS: `vn.quangtu.tutam`.
- Dashboard cũ: chưa phát hành; nút Đăng bị khóa và yêu cầu xác minh doanh nghiệp.
- Vai trò: Hùng Lê là Quản trị viên; không có lời mời đang chờ. Mục cảnh báo/hành động cần thực hiện không có nhiệm vụ chặn hiển thị khi kiểm tra.
- Không tìm thấy giới hạn quốc gia đang bật; cấu hình iOS Bundle ID phù hợp source.
- Plugin local `@capacitor-community/facebook-login` 7.0.1, Capacitor 7.6.9; podspec ghim Facebook iOS SDK 17.4.0.
- Nonce hiện tại: JS tạo raw nonce → plugin Swift SHA-256 → backend đối chiếu SHA-256(raw nonce). Chưa thấy lỗi hash; không hash thêm lần nữa hoặc thay key hash Android để chữa lỗi này.
- Plugin iOS hiện đọc AuthenticationToken, không trả Graph access token chỉ bằng đổi `tracking: 'enabled'`.
- 6 file unit / 165 test liên quan auth và ảnh đã đạt khi điều tra; không chứng minh đăng nhập Facebook trên iPhone thật thành công.

### Các kết luận phải tránh

- Không nói mọi app iOS dùng Facebook Login đều bắt buộc có doanh nghiệp.
- Không khẳng định thiếu xác minh là nguyên nhân duy nhất của lỗi tài khoản quản trị.
- Không coi Android đăng nhập được là bằng chứng iOS Limited Login phải hoạt động.
- Không coi nâng SDK, đổi App ID, chuyển sang app Facebook hoặc trình duyệt là bản sửa chắc chắn.
- Không tự liên kết tài khoản theo email khi thay App ID; Facebook subject có thể khác và gây nhận nhầm/tách tài khoản.

## 6. Thao tác Meta đã thực hiện và giới hạn hiện tại

| Việc | Kết quả |
|---|---|
| Rà hồ sơ Alibaba Group, Hung Le, Hùng Lê 1 | Người dùng xác nhận là hồ sơ ảo; chưa liên kết/gửi xác minh |
| Gỡ quyền thừa | Đã gỡ `user_birthday` và `user_photos` sau khi người dùng đồng ý; tải lại xác nhận cả hai hiện nút Thêm |
| Quyền đăng nhập giữ lại | `public_profile` và `email`; ảnh đại diện cơ bản không cần `user_photos` |
| Kiểm tra sau gỡ quyền | Vẫn yêu cầu xác minh và khóa nút Đăng; chưa sửa được lỗi iOS |
| Tạo Business Portfolio mới | Meta báo đạt giới hạn; không tạo hoặc xóa hồ sơ |
| Đường xác minh cá nhân cũ | Không tìm thấy trang; chưa tìm được đường khả dụng cho app/tài khoản này |
| Mở hỗ trợ xét duyệt | Meta từ chối mở phiếu vì điều kiện hồ sơ sở hữu; chưa gửi phiếu/nội dung hỗ trợ |
| Tài khoản khác để tạo App ID mới | Đã đăng nhập Ngộ Quang Từ; trang danh sách/tạo app chuyển sang account_status/error, “Bạn không thể truy cập vào dịch vụ này” |
| App ID mới | Chưa tạo được; chưa thay App ID của source, Android/web, iOS hay backend |

Người dùng **không có doanh nghiệp**. Không dùng CCCD cá nhân như bằng chứng doanh nghiệp nếu biểu mẫu không chấp nhận. Không nhầm Meta Verified trả phí hoặc xác minh Meta Horizon với xác minh cho Facebook Login.

## 7. Hướng đã nghiên cứu và phương án trình duyệt hệ thống

### Quyết định người dùng đã chốt

- **Android:** giữ nguyên cách đăng nhập Facebook hiện tại, plugin/luồng token và App ID cũ; không chuyển sang luồng trình duyệt của iOS.
- **iOS:** chọn đăng nhập Facebook qua trình duyệt hệ thống làm hướng triển khai. Đây là lựa chọn đã chốt, không còn là lựa chọn giữa app Facebook và trình duyệt.
- **Web:** giữ nguyên luồng và App ID hiện tại.
- **Đã được yêu cầu triển khai:** chỉ đạo “triển khai luôn” sau khi duyệt kế hoạch cho phép sửa source trong mobile; không giữ trạng thái chỉ lập kế hoạch. Không suy rộng thành quyền deploy production hoặc đóng gói/upload IPA.
- Quyết định chọn luồng iOS không đồng nghĩa đã đăng nhập thành công, cho phép thay dependency hoặc cho phép deploy backend/cấu hình dùng chung. Vẫn thực hiện các bước kiểm chứng, ngân sách, duyệt phạm vi và hồi quy bên dưới.

Nguồn GitHub có trường hợp app Live vẫn lỗi Limited Login và báo cáo Meta phải sửa cấu hình từng App ID; đây là báo cáo cộng đồng, chưa chứng minh nguyên nhân app này. SDK 18.1.1 có sửa fast app switching khi ATT bị từ chối, nhưng changelog không xác nhận sửa đúng lỗi “App not active”.

- [Meta SDK issue #2375](https://github.com/meta/facebook-ios-sdk/issues/2375)
- [Meta SDK issue #2387](https://github.com/meta/facebook-ios-sdk/issues/2387)
- [Meta SDK changelog](https://github.com/meta/facebook-ios-sdk/blob/main/CHANGELOG.md)
- [Contract token của plugin](https://github.com/capacitor-community/facebook-login/blob/main/docs/authentication.md)

### Phương án người dùng vừa yêu cầu trình bày

1. Chỉ iOS mở phiên xác thực hệ thống bằng `ASWebAuthenticationSession`.
2. Facebook trả authorization code về callback HTTPS của backend.
3. Backend kiểm tra OAuth state, transaction binding, mã một lần và danh tính Facebook theo owner hiện có.
4. Backend tạo mã bàn giao ngắn hạn, dùng một lần, ràng buộc với verifier do app giữ trong bộ nhớ.
5. App nhận deep link, đổi mã bàn giao qua API và nhận session cookie bằng transport native hiện có.
6. Giữ nguyên luồng Android/web và App ID cũ; không dùng chung cookie Safari/WebView theo giả định.

Yêu cầu bảo mật: không đưa Facebook token/session cookie vào URL; không bỏ kiểm tra state, chữ ký, audience hoặc ownership; chặn replay, đổi callback, hết hạn và ghi muộn sau logout/đổi tài khoản. Không chép nguyên gist OAuth cộng đồng vì mẫu đã đọc thiếu kiểm tra state và dùng luồng trả token qua fragment.

Phạm vi hồi quy người dùng yêu cầu: đầy đủ các gate bắt buộc của dự án và các journey auth bị ảnh hưởng; xác nhận Android/web vẫn dùng luồng cũ, session không bị giả thành đăng nhập thành công khi backend chưa cấp phiên. Không coi test mock hoặc build web là bằng chứng iPhone thật hoạt động.

### Android: đăng nhập Facebook không hiện avatar

Người dùng bổ sung: Android đăng nhập Facebook thành công nhưng không hiện ảnh đại diện. Đã tái hiện một lỗi UI tại `SessionStatus`: ảnh cũ tải lỗi làm cờ fallback giữ lại, ẩn ảnh mới sau session refresh. Đã sửa reset theo URL/principal và thêm test thất bại khi bỏ sửa, đạt khi có sửa; E2E avatar Facebook/Google cũng đạt. Chưa tái hiện trên đúng Android của người dùng, nên chưa khẳng định đây là nguyên nhân duy nhất. Đây là lỗi hiển thị/profile riêng, không thay phương thức đăng nhập Android.

- [ ] Lấy baseline đăng nhập mới, mở lại app và màn hình có avatar; phân biệt ảnh không được trả về với ảnh có URL nhưng tải lỗi.
- [ ] Kiểm tra đường đi Facebook SDK/Graph profile → native-verify → `app_users.avatar_url`/session DTO → session store → component avatar; so sánh dữ liệu trước/sau, không ghi token hay dữ liệu cá nhân vào log.
- [ ] Kiểm tra fallback profile hiện có, phản hồi server ghi đè avatar client, URL ảnh hết hạn, lỗi tải ảnh hoặc điều kiện render; không suy đoán nguyên nhân trước bằng chứng.
- [ ] Giữ `public_profile`/`email`; không thêm lại `user_photos` chỉ để lấy avatar. Giữ App ID, token verification, cookie/session và cách đăng nhập Android hiện tại.
- [ ] Nếu sửa đường lưu profile, đánh giá request/SQL/rows, cache và quyền sở hữu trước; không ghi đè ảnh hợp lệ bằng giá trị rỗng, không thêm polling hoặc fetch theo mỗi component.
- [ ] Hồi quy có/không có ảnh, URL lỗi, đăng nhập lại, logout/đổi tài khoản, offline và giữ avatar Google/Apple/web; kiểm tra thiết bị Android thật khi có thiết bị được phép.

**Trạng thái: đã triển khai source local cho luồng trình duyệt iOS và mã một lần; chưa deploy backend hoặc kiểm chứng iPhone thật.** OAuth phải vượt được bước Facebook cấp quyền trước khi app có thể nhận mã bàn giao. Safari đã từng bị chặn nên chưa có cơ sở hứa source mới khắc phục trạng thái Meta.

## 8. Thứ tự công việc tiếp theo

- [ ] Xác định provenance của build 8: commit, SDK, App ID và tham số đăng nhập thực sự được đóng gói; source local không thay thế bằng chứng IPA.
- [ ] Kiểm tra OAuth trình duyệt trước khi xây bridge/session handoff. Dùng danh tính đã được phép, không thay cấu hình Android/web để thử mù.
- [ ] Nếu bị chặn trước khi cấp code/token: ghi mã lỗi và request ID nếu có, dừng phần trao đổi phiên; xử lý điều kiện Meta hoặc khôi phục quyền tài khoản nhà phát triển bằng kênh chính thức.
- [x] Đã triển khai bridge/callback/đổi mã local và kiểm tra contract tài khoản cũ; chưa chứng minh OAuth thực tế vượt được chặn của Meta.
- [x] Đã ghi ngân sách start/callback/redeem trong API contract, đo redeem 5 SQL/5 lượt D1 và EXPLAIN index local; tổng xuyên middleware, rows/payload thực chưa đo đầy đủ.
- [ ] Nếu cần thay/nâng plugin hoặc SDK: trình phương án tương thích Capacitor 7 để được duyệt, không cài tự động. Không hạ SDK theo lời khuyên cũ để né cơ chế bảo mật.
- [ ] Xin duyệt rõ phạm vi backend/config dùng chung trước khi thay đổi hoặc deploy. Quyền gỡ hai permission không cấp quyền sửa toàn bộ backend.
- [ ] Nếu thay đổi trải nghiệm UI: chuẩn bị bản xem trước và chờ duyệt theo AGENTS.md; hiện chưa có bản duyệt mới.
- [x] Đã triển khai source local cho auth iOS và sửa fallback avatar; không thêm tính năng ngoài phạm vi.
- [x] Core và 21 E2E liên quan đạt trên source cuối; build mobile/sync Android và iOS đạt. Chưa đóng gói hoặc upload bản phát hành.
- [ ] Thử iPhone thật: có/không có app Facebook, hủy, thành công, lỗi provider, hết hạn, bấm lặp, cold/warm start, background/resume, mất mạng, logout/đổi tài khoản, không nhân tài khoản hoặc mất dữ liệu.
- [x] Đã kiểm tra contract Android/web giữ App ID/luồng cũ bằng unit/auth/E2E; E2E offline đạt. Chưa kiểm chứng Facebook thực tế trên thiết bị Android của người dùng.

## 9. Ảnh Phật trên iOS build 8

**Yêu cầu mới nhất của người dùng:** thay bộ ảnh Phật trên iOS bằng bộ ảnh như app Android. Android là bản đối chiếu về hình ảnh; không giới hạn phạm vi ở bốn mapping khác nhau bên dưới, không tạo ảnh mới hoặc tự chọn biến thể khác. Trước khi đóng gói, xác định đúng bản Android người dùng đang dùng; thư mục Android local chưa tự chứng minh nội dung bản đã cài.

- Người dùng báo A Di Đà, Quan Âm và một số ảnh chưa theo bản mới.
- Source hiện tại trỏ A Di Đà/Quan Âm tới bản `approved.webp`; audit đã ghi nhận hash của 14 ảnh khớp static/build/native staging.
- Checkout bàn giao iOS còn trỏ A Di Đà/Quan Âm tới tên ảnh cũ. Đây là chênh lệch có bằng chứng, nhưng chưa đối chiếu trực tiếp IPA build 8 để kết luận toàn bộ nội dung bản đó.

### Danh sách ảnh mới cần đưa vào bản iOS tiếp theo

Đối chiếu mapping hiện tại với `.artifacts/ios-handoff/source/src/lib/data/buddhas.json` xác nhận **4 ảnh đổi đường dẫn**:

| Nội dung | Bản bàn giao iOS | Bản hiện tại cần đóng gói |
|---|---|---|
| Đức Phật A Di Đà | `a-di-da-clean-edge.webp` | `a-di-da-approved.webp` |
| Đức Phật Dược Sư | `duoc-su-clean-edge.webp` | `duoc-su-approved.webp` |
| Quán Thế Âm Bồ Tát | `quan-the-am-enhanced.webp` | `quan-the-am-approved.webp` |
| Đại Thế Chí Bồ Tát | `dai-the-chi-clean-edge.webp` | `dai-the-chi-approved.webp` |

Các file nằm trong `static/images/le-phat/`. Các mapping còn lại, gồm Địa Tạng `dia-tang-vuong-v9.webp`, Di Lặc, Dược Vương và Hư Không Tạng, không đổi giữa hai danh sách này; không gọi chúng là ảnh mới chỉ vì tên có `approved` hoặc `v9`. Khi đóng gói vẫn đối chiếu hash toàn bộ ảnh để bắt trường hợp nội dung file đổi nhưng tên giữ nguyên. So sánh mapping chưa chứng minh chính xác asset bên trong IPA build 8.

- [x] Bundle native local có mapping và asset cùng snapshot; 14 ảnh có hash và đường dẫn tham chiếu khớp Android/iOS. Kiểm tra IPA thực tế vẫn chờ bước release.
- [ ] Đối chiếu toàn bộ danh sách ảnh Phật với bản Android được xác nhận: đúng hình, đúng danh hiệu/thứ tự và mapping. Nếu cùng tên file nhưng khác nội dung, thay theo bản Android; giữ ID và tiến độ người dùng.
- [ ] Kiểm tra hash asset Android/iOS theo bộ đối chiếu và quan sát ảnh thật trên hai nền tảng; khác biệt co giãn phải giữ tỷ lệ, không cắt mất hình. Chỉ kết luận iOS khớp Android sau khi kiểm tra bản đóng gói/cài đặt tương ứng.
- [ ] Kiểm tra màn Lễ Phật và mọi consumer ảnh liên quan trên iPhone, có mạng/offline; không đổi ID Phật hoặc tiến độ.
- [ ] Đối chiếu nội dung web/offline trước khi đóng gói phát hành theo AGENTS.md; ghi các ngoại lệ do người dùng chỉ định.
- [ ] Chỉ báo đã cập nhật trên iPhone sau khi cài và quan sát bản TestFlight mới; hiện chưa thực hiện.

## 10. Điều kiện bàn giao

- Phân biệt rõ nghiên cứu, code đã sửa, staging đã sync, bản đã upload và thiết bị thật đã kiểm tra.
- Không đánh dấu Facebook iOS hoàn tất khi Meta vẫn chặn hoặc chưa đăng nhập thành công trên iPhone.
- Không đánh dấu ảnh build 8 đã sửa chỉ vì local asset mới.
- Ghi những gate đã chạy, skip, lỗi và giới hạn thực tế; không hứa không có hồi quy tuyệt đối.
- Lượt lập kế hoạch ban đầu chỉ thêm tài liệu. Sau chỉ đạo triển khai, source local đã được sửa; trạng thái gate/sync/deploy phải đọc ở nhật ký triển khai bên dưới. Không thêm dependency, đổi Meta App ID hoặc deploy production ngầm.

Nhật ký điều tra chi tiết: [Facebook iOS và ảnh Phật](session-logs/2026-11-07_16-47-58_ios-facebook-and-buddha-images.txt).

Nhật ký triển khai: [Facebook trình duyệt iOS, avatar và ảnh native](session-logs/2026-11-07_facebook-ios-browser-implementation.txt).

## 11. Kết quả triển khai local và bước phát hành còn chờ

- iOS: `FacebookBrowserAuth` dùng ASWebAuthenticationSession; callback chỉ có mã opaque, hết hạn 60 giây, dùng một lần và ràng buộc verifier trong bộ nhớ. Backend kiểm tra account/identity hiện hành rồi cấp cookie; không session/Facebook token trên URL quay lại app.
- Android/web: luồng và App ID cũ được giữ. Avatar ở nút tài khoản và trang Cá Nhân bỏ trạng thái ảnh lỗi khi phiên/URL ảnh được cập nhật; không thêm lookup profile hoặc polling.
- Không thêm dependency/schema/index. Dùng `oauth_states` và session owner hiện có; endpoint cũ vẫn phục vụ bản app đã cài.
- Gate cuối: check 0 lỗi/0 cảnh báo; build web và toàn bộ core đạt; unit 2.478 đạt/1 skip, component 193 đạt; 21 E2E liên quan đạt. Skip migration/unit có sẵn được giữ, không gọi toàn bộ E2E repository đã chạy.
- Sync: Android 821 asset, iOS 813 asset qua SHA/bootstrap; cả 14 ảnh Phật khớp hash và đường dẫn tham chiếu. Native App ID không đổi, không bật live-reload URL. Snapshot offline hiện có được giữ, chưa cập nhật catalog production trong lần sync bugfix.
- Windows thiếu CocoaPods/Xcode: cap sync đã bỏ qua pod install/xcodebuild clean. Chưa biên dịch Swift, tạo IPA hay xác nhận trên iPhone. Cần pod install/build kiểm tra trên Mac khi được yêu cầu chuẩn bị bản cài.
- Chưa deploy backend: cần duyệt riêng thay đổi auth trên Worker dùng chung, gồm GET native start, POST redeem và nhánh callback Facebook mới; không migration, không đổi binding/secret/App ID. Backend phải sẵn sàng trước khi phát hành client iOS mới.
- Rollback: hoàn tác đúng các hunk của nhiệm vụ, không reset checkout có WIP; có thể khôi phục nhánh iOS SDK cũ khi cần. Handoff/state tự hết hạn, không cần xóa dữ liệu người dùng. Rollback backend trong lúc giao dịch mới đang chạy có thể làm lần đăng nhập đó thất bại và cần thử lại.
- Chưa khẳng định Meta đã hết lỗi “Ứng dụng không hoạt động”; việc cấp quyền Facebook thực tế vẫn phụ thuộc App ID/tài khoản và phải thử sau khi backend/bản iOS phù hợp sẵn sàng.
