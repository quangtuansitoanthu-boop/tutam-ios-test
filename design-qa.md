# Thanh Tịnh Tâm — QA giao diện theo ảnh

- Source: `C:/Users/Admin/AppData/Local/Temp/codex-clipboard-bf005335-1ad1-4d23-8245-b361157c4bec.png` (853 × 1844 px).
- Preview: http://127.0.0.1:4186/tu-tap — mở Thanh Tịnh Tâm.
- Đối chiếu gộp: `test-results/thanh-tinh-reference-comparison.png` (mẫu trái, implementation phải).
- Implementation: `test-results/thanh-tinh-reference-390-light.png`; viewport 390 × 844 CSS px, ảnh IAB 375 × 811 px do DPI Windows, chuẩn hóa 390 × 843 px để so với mẫu.
- Trạng thái: Nghe chú, sáng, phiên 15 phút, đang phát. Thời gian thực tế khác số minh họa trong ảnh mẫu.
- Bổ sung theo yêu cầu mới: 6 tab × 375/1440 px × sáng/tối, ảnh `test-results/thanh-tinh-{overview,progress,sos,audio,diet,repentance}-{375,1440}-{light,dark}.png`. 24 tổ hợp không tràn ngang theo DOM.

## Lịch sử đối chiếu và sửa

1. P1: header xanh, tab mobile quá rộng, ảnh bị giới hạn kích thước. Baseline: `thanh-tinh-reference-before.png`, `thanh-tinh-overview-before.png`. Sửa phạm vi component bằng token nền, chữ, viền và vàng; header một hàng, tab cuộn ngang, ảnh contain trọn hình, hai cột và player toàn chiều rộng.
2. P2: đồng hồ xuống hai dòng và slider đen. Sửa kích thước đồng hồ/nowrap, trạng thái không giới hạn riêng, track/thumb dùng token. Chụp lại cùng khổ điện thoại.
3. P1: dialog là sibling của overlay nên chưa nhận theme. Thêm phạm vi theme cho bốn backdrop; mở/hủy lại dialog điểm danh và đặt lại. Ảnh sau sửa: `thanh-tinh-checkin-dialog.png`, `thanh-tinh-reset-dialog.png`.
4. P2: quy tắc chữ đậm của các tab làm đồng hồ mất màu vàng. Sửa độ ưu tiên selector; kiểm DOM màu đồng hồ `rgb(200,150,62)` khớp `--gold`, chụp lại và so sánh gộp.

## Năm bề mặt fidelity

- Typography: giữ Be Vietnam Pro của app, phân cấp tiêu đề/đồng hồ/nội dung, caption đầy đủ hai dòng; nhãn tab đầu rút gọn trong owner i18n Việt/Anh.
- Bố cục: ảnh trái, thông tin phải; tiến độ phát, nút phát, lặp/volume và hẹn giờ ở dưới; touch target chính >=44px. Desktop giới hạn bề rộng nội dung, vẫn cuộn dọc.
- Màu/token: nền kem, card sáng, chữ nâu, điểm nhấn vàng; dark mode theo token app. SOS và hành động đặt lại giữ màu cảnh báo. Nút vàng giữ chữ `--on-gold` để đọc rõ thay vì chữ trắng như mock.
- Ảnh: dùng nguyên `/images/le-phat/van-thu-su-loi.webp`, không tạo lại tôn tượng; `object-fit:contain`, giữ trọn ảnh. Khác biệt nét ảnh với mock là chủ ý dùng asset gốc.
- Nội dung: giữ sáu tab, các số liệu, lịch sử, cảnh báo, lời nhắc và nghiệp vụ cũ; không xóa tab Ẩm thực/Sám hối dù mock chỉ thể hiện bốn tab đầu.

## Tương tác đã kiểm tra trên IAB

- Chuyển đủ sáu tab, sáng/tối, không tràn ngang ở 24 tổ hợp.
- Phát/tạm dừng, tua 0→1 giây bằng bàn phím, volume 0.05, lặp bật/tắt, hẹn giờ 15/30/không giới hạn. Trạng thái không giới hạn không tràn.
- SOS tắt còi, bộ đếm +5 rồi đặt lại; mở điểm danh/đặt lại rồi Hủy, không xác nhận ghi dữ liệu.
- Console IAB không có error tại lượt kiểm tra cuối. Không dùng Playwright CLI hoặc gửi dữ liệu production.

## Giới hạn và polish

- Chưa test thiết bị Android/iOS thật; chưa sync native bản UI này.
- P3: chữ dài của lựa chọn không giới hạn có thể xuống hai dòng trên điện thoại; vẫn đọc đủ và chạm được. Track không tô phần đã phát như mock. Không còn P0/P1/P2 trong phạm vi phong cách đã duyệt.

final result: passed

## Điều chỉnh theo phản hồi tiếp theo

- Người dùng yêu cầu sáu tab thành nút như bản cũ vì tab cuộn ngang bị khuất. Nav hiện có 2 cột điện thoại, 3 cột tablet, 6 cột desktop; giữ token vàng–kem và chiều cao tối thiểu 44px. Đây là thay đổi được yêu cầu so với ảnh mẫu ban đầu.
- Người dùng chỉ ra nền đỏ khi SOS đang bật. Đã tắt riêng animation nền toàn màn hình ở root, giữ khung cảnh báo, âm thanh còi, timer và nút tắt. IAB xác nhận lúc activeAlarm=true: animation=none, nền sáng rgb(250,250,248), sáu nút đủ 44px, không tràn; ảnh `test-results/thanh-tinh-sos-grid-active-light.png`.
- Người dùng yêu cầu cắt 9s đầu bản chú. FFmpeg stream copy cắt tại frame MP3 gần 9s (8.982s); duration 1023.721375→1014.739375s, decode toàn file không lỗi. IAB hiển thị 16:54, vẫn phát/tua được. Asset local có query phiên bản để tránh cache cũ; không deploy bản remote.
- Check 0 errors/105 warnings, 45 unit liên quan pass. Android build/sync đang thực hiện theo yêu cầu người dùng; không coi build là kiểm trên thiết bị thật.

## Bản cải tiến Ngũ giới và các disclosure — 28/10/2026

- Tham chiếu mới: exec-7ead1d6a-c9e3-4c93-8fd3-e482c06c4700.png và các thay đổi chốt sau ảnh (tiết dục nằm trong Không tà dâm, huy hiệu dành cho giữ giới). Trang chính dùng bố cục cũ xếp chồng theo phản hồi cuối, không dùng grid của các ảnh cũ.
- So sánh cùng input: docs/audit-evidence/2026-10-28/approved-ui/precepts-comparison.png; trái là vùng app trong ảnh mẫu, phải là runtime. Mẫu được bỏ khung máy và chuẩn hóa về 375 × 844; ảnh runtime 375 × 844 CSS px, deviceScaleFactor 1. Có khác biệt framing do mock có thanh hệ thống và bottom nav trong ảnh, runtime giữ overlay/native shell cũ.
- Năm bề mặt: font Be Vietnam Pro đã đóng gói; card và control lớn trên 375px, bản rộng giới hạn theo token; màu sáng/tối theo token, nút vàng dùng on-gold; dùng icon/ảnh gốc thay vì đưa ảnh AI vào sản phẩm; nội dung cập nhật theo chốt Ngũ giới và các bậc thực hành, không coi mock là nguồn dữ liệu hoặc trích dẫn kinh.
- Khác biệt có chủ đích: hero dùng icon sen có sẵn thay panorama AI, giữ header/theme và cơ chế overlay hiện hữu; CTA hướng dẫn và tự nhìn lại được tách cho luồng hướng dẫn cụ thể. Công cụ tiết dục không đứng ngoài Ngũ giới mà ở mục Không tà dâm theo yêu cầu sau ảnh.
- P1 phát hiện và sửa: hàng Tiếp tục đọc bị ba thành phần ép chữ trên 375px. Đã đổi sang grid hai cột, link Trích dẫn xuống hàng, nút Mở rộng không xuống dòng; xem lại IAB sau sửa, tiêu đề đủ một dòng.
- P2 phát hiện và sửa: tab Ngũ giới/Tổng quan xuống dòng không cần thiết trên 375px; giảm padding ngang và giữ nhãn một dòng. IAB chụp lại sáng/tối, không tràn ngang.
- Xác minh: IAB 375px light/dark và 1440px dark, console error rỗng; E2E giữ dữ liệu cũ, hướng dẫn/tầng bậc, ghi nhận, quay lại qua nửa đêm, rosary tự thu gọn, chép kinh với bàn phím và đọc tiếp, thư viện tìm kiếm/thumở không refetch, Lễ Phật 375/1440 sáng/tối. Không phát hiện P0/P1/P2 còn lại trong phạm vi đã kiểm tra.
- Hạn chế: chưa test Android/iOS thật; browser giả lập không chứng minh bàn phím/giọng TTS trên mọi thiết bị. P3: CSS cũ của huy hiệu trong component lớn còn cảnh báo unused; không phải bằng chứng lỗi runtime, chưa refactor ngoài phạm vi.

final result: passed

### Icon alignment correction (2026-10-28)
Measured original sprite centers and repacked 25 equal square cells. Live browser: main icons 60x60; five precepts 66x66; no neighboring fragments visible. Core: 1895 passed / 3 skipped, check 0 errors / 153 warnings. Android build and sync passed, 768 asset hashes verified. No physical device verification.

## Tiết dục bảo thân — 29/10/2026
- Đối chiếu source mới: đây là entry riêng khỏi Giữ giới/Thọ Bát quan trai; giữ cấu trúc mới của dự án.
- Đồng bộ landing/sáu công cụ: header sticky và nút cài đặt giống nhau, độ rộng theo token, palette sáng/tối, vùng chạm44px. Nhãn và icon cùng nội dung giữa entry và tab; aria-pressed rõ tab chọn. Điện thoại2cột, màn rộng3cột; không ép6cột vào container640px.
- Đổi màn/tab reset scroll về đầu; playback/timer không reset scroll khi cập nhật. Giữ đầy đủ audio/count/history, ngày bắt đầu và storage/client owner.
- Kiểm tra bản build Worker local: 10/10 E2E đạt (VI/EN, 375/1440 sáng/tối, caption/seek/loop/timer, ngày bắt đầu không đổi, các dialog công phu không thêm request). Một lượt server trước bị ngắt kết nối; đã chạy lại đủ10ca trên server PTY ổn định, không nới timeout/assertion.
- npm test: 2041 đạt,3skip theo cấu hình; svelte-check0errors/130warnings. Build web cuối pass. Android build/sync pass, SHA-256767assets, index trùng build/index.html, không server.url. Chưa thử trên Android/iOS thật.
- API/D1/SQL/rows tăng0; không đổi cache/invalidation hoặc dữ liệu, không ghi tutam-main. Ảnh runtime: .cache/abstinence-consistency-mobile.png.

## Mở thẳng sáu mục Tiết dục bảo thân — 29/10, chốt thay thế landing
- User chọn bỏ màn thẻ trung gian. Đã bỏ nhánh/import/state landing khỏi ThanhTinhScreen; người đã tham gia mở thẳng sáu tab, Back về Tu tập; người chưa tham gia giữ opt-in, không tự ghi danh.
- Test trước sửa thất bại đúng Expected6/Received0; sau sửa31/31E2E gồm data/check-in/quota failure, separate precepts, back, layoutVIEN; thêm5/5trên Worker build ổn định gồm direct-entry, compressed recording web/native-mock, seek latest/cancel/pause. Không dùng native-mock làm bằng chứng thiết bị thật.
- check0errors130warnings và buildweb/migration/parity đạt. Core lượt sau có3unit timeout5000ms khi tải module; toàn bộ1478unit đạt khi chạy maxWorkers2, các nhóm core còn lại đạt20+122+101+126+14+14+88+52. Không sửa assertion/timeout/skip.
- Android lần đầu gặp source EightPreceptsPanel đang sửa ngoài phạm vi; file sau đó được cập nhật, không có hunk sửa Eight từ tác vụ này. Sync từng lỗi file access capacitor.settings.gradle, chạy lại full build:android thành công: SHA766assets, index khớp, không server.url.
- Ảnh đúng màn vừa mở: .cache/abstinence-direct-entry.png. Không đổi dữ liệu, API/storage/client owner, tăng0API/SQL/D1rows; không sửa tutam-main. Chưa cài lên điện thoại hoặc thử iOS/Android thật. Rollback chỉ các hunk UI/task; không reset/clear storage.
