# Pháp thoại: phát liên tục và chạy nền — 23/10/2026

## Phạm vi và kết quả

Rà luồng Phát tất cả, phát từng bài, chuyển bài, lặp, tua, tốc độ/âm lượng, hẹn giờ, khôi phục trình phát và các đường lỗi liên quan. Giữ Capacitor 7 và Media3 1.9.3 đang có; không thêm dependency, migration hoặc sửa nội dung album.

Album phản hồi: `pt_1781961851755`, **CÔ BA CHÁO GÀ DU ĐỊA NGỤC - QUANG TỪ**, 31 bài công khai. Trên Android emulator, bấm nút Phát tất cả thật nhận đủ hàng đợi; tua gần hết bài 1 rồi tắt màn hình, dịch vụ tự chuyển sang bài 2, cùng queueId, playing=true, không có lỗi. Không chờ nghe hết toàn bộ 31 bài dài: chuỗi đầy đủ 31 bài được kiểm thử ở controller; chuyển bài thật, lặp và EOF được kiểm thử bằng ba WAV 12 giây và bằng hai bài đầu album thực tế.

## Các lỗi đã tái hiện và sửa

1. **Phát tất cả giữ repeat-one trước đó**: tách thao tác `playAll`, bắt đầu từ bài 1 và đặt repeat=0 cho một lượt toàn album. Người dùng vẫn có thể bật lặp album sau đó. Hẹn giờ do người dùng đặt vẫn có quyền dừng nhạc.
2. **Hết bài cuối nhưng UI vẫn báo đang phát**: xử lý EOF rõ ở web/adapter/service; Media3 STATE_ENDED không còn giữ playWhenReady=true. UI hiển thị nút Phát.
3. **Phát lại bài cuối không bắt đầu đúng**: tua về 0 khi replay một media đã ended, cả controller và native bridge.
4. **Pause trong lúc auto-next đang đọc offline DB bị bỏ qua**: thêm thế hệ ý định phát; một lệnh pause mới chặn play bất đồng bộ cũ. Dùng chung đường này cho phát bài được chọn và trước/sau.
5. **Pause nhưng network retry vẫn tự phát sau đó**: hủy timer thử lại và trạng thái retry khi người dùng dừng.
6. **Nguồn hiện tại của adapter vẫn là bài cũ khi native tự chuyển bài**: đồng bộ src theo trackIndex. JS không tải lại hàng đợi khi native đã hoàn tất; dịch vụ sở hữu playlist khi WebView bị treo nền.
7. **Khôi phục giao diện làm mất repeat/volume thực tế, mute rồi unmute nhảy về 100%**: trả repeat từ Media3, khôi phục snapshot và loudness từ native state. Tốc độ hiện tại tiếp tục được giữ.
8. **Album rỗng gây promise rejection từ thao tác phát**: kiểm tra bài trước khi tác động phiên nghe, trả false và thông báo; vô hiệu hóa hai nút phát của album rỗng. Không ngắt bài đang nghe.

Các regression có log trước sửa: `.cache/audio-continuity-before.log` (5 lỗi), `audio-pause-retry-before.log`, `audio-volume-before.log`, `audio-empty-before.log`. Không thay kiểm thử chỉ để bỏ lỗi.

## Rà soát theo chức năng

| Chức năng | Bằng chứng | Kết quả / giới hạn |
|---|---|---|
| Phát tất cả, thứ tự album | Test 31 phần; E2E ba WAV thật; nút 31 bài của album Cô Ba trên Android | Bắt đầu bài 1, lần lượt tới cuối, repeat-one trước đó không chặn chuỗi |
| Hết album, phát lại | Browser E2E và native fixture | Dừng cuối; phát lại bài cuối từ đầu |
| Lặp một bài | Unit, browser WAV thật, native màn hình tắt | Giữ đúng bài hiện tại |
| Lặp album | Unit, browser WAV thật, native màn hình tắt | Bài cuối quay về bài đầu |
| Tắt màn hình/chạy nền | Media3 thật, dumpsys khi màn hình tắt; album Cô Ba thật | Queue chuyển bài không chờ JS; chưa chứng minh trên thiết bị vật lý/OEM khác |
| Pause/play, đua lệnh | Regression chặn auto-next và retry sau pause; Android media keys; tap notification Pause thật | Không có lệnh cũ tự phát lại sau pause trong các ca đã chạy |
| Bài trước/sau, chọn bài | Controller tests; native queue transitions | Giữ quy tắc trước >3s tua đầu; repeat-one không ngăn manual next |
| Tua và nghe tiếp | Controller resume/seek tests; native seek5s | Vị trí được đồng bộ, không thay queue khi chỉ khôi phục UI |
| Tốc độ, volume, mute | Unit và smoke native sau reload với volume0.4 | Khôi phục repeat/tốc độ/volume; mute0 → unmute0.4 |
| Hẹn giờ theo phút | Web unit clock; native timer3s | Dừng theo thời gian phát; pause countdown có test web, chưa đo riêng native pause countdown |
| Hẹn giờ hết bài | Web unit; native repeat-one + sleepAtEnd | Hẹn giờ ưu tiên lặp, dừng ở cuối bài |
| Thu nhỏ/đóng album/đổi trang | Root store/controller lifecycle unit; browser đóng album vẫn phát | Giữ controller chung; đóng hẳn player và đổi principal vẫn dọn phiên cũ |
| Tải offline/cache/xóa/download abort | Suite audio downloads/library/ZIP/cache chunks hiện có | Unit qua; không chạy lại toàn bộ download album dài trên thiết bị thật |
| Lỗi mạng/nguồn lỗi | Retry lifecycle unit, cancel-on-pause regression | Không tự bật sau pause; không giả lập đầy đủ mất sóng/đổi Wi-Fi trên thiết bị thật |

## Kiểm thử và artifact

- `npm run test:core`: exit0 ở lượt kiểm tổng thể; check 0 errors/113 warnings có sẵn, build và mọi suite core qua (unit 976 passed/1 skipped trong lượt này).
- Sau hai sửa biên cuối (volume restore và album rỗng), chạy lại nhóm audio: **93 tests / 16 files pass**; check cuối **0 errors**, build cuối pass. Không lấy số unit của lượt core trước đó làm số kiểm thử của source cuối.
- Browser `audio-continuity.spec.ts`: **3/3 pass**, âm thanh WAV thật, không phát sự kiện ended giả và không mock play(). Gồm tuần tự/EOF/replay, repeat-one/repeat-album và Play all sau repeat-one. Harness QA riêng ở `.cache/audio-continuity-qa/`, port8796, D1 tạm; tái dùng build đã thành công để tránh build đồng thời.
- Android: Pixel_7 emulator, Android17/WebView155, Debug app riêng `vn.quangtu.tutam.audioqa`. 10 ca harness native pass; thêm chuyển bài thực tế Cô Ba và smoke bản đóng gói cuối. Không xóa/cài đè dữ liệu app chính.
- APK thử nghiệm: `output/audio-background-20261023/tu-tap-audioqa-final-debug.apk`, SHA-256 trong file `.sha256` đi kèm. APK này có fixture và seam chỉ dành cho QA trong snapshot; không phải bản phát hành chính thức.
- Hash ba file controller/adapter/catalog của snapshot cuối khớp source tại checkout: `output/audio-background-20261023/source-hashes-final.json`.
- Artifact chi tiết: `results.json`, `co-ba-result.json`, `final-smoke-result.json`, ảnh Cô Ba, dumpsys khi màn hình tắt và báo cáo thiết bị trong `output/audio-background-20261023/`.

## Ranh giới xác minh và phát hành

- Chưa phát hành APK/AAB chính thức hoặc deploy web production trong tác vụ này. Bản sửa audio nằm tại tutam-mobile; không đưa các thay đổi khác đang dở lên production.
- iOS chưa được build/test bằng Xcode. Native DharmaAudio hiện có chỉ dành cho Android; không suy diễn các test Android thành bảo đảm phát playlist nền trên iOS hoặc mọi trình duyệt/PWA. Luồng web được kiểm thử trên Chromium foreground, không phải màn hình khóa iPhone.
- Chưa kiểm thử cuộc gọi/audio-focus interruption, rút tai nghe và Doze/OEM trên điện thoại thật. Không khẳng định đã loại bỏ mọi lỗi tiềm ẩn ngoài ma trận trên.
- Kiến trúc chạy nền đối chiếu [Android Media3 MediaSessionService](https://developer.android.com/media/media3/session/background-playback) và [Player state/repeat modes](https://developer.android.com/reference/androidx/media3/common/Player); xác nhận chức năng dựa vào test/device artifacts, không chỉ dựa vào tài liệu.
