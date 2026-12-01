# Rà soát bảo mật và khả năng bị sao chép Tu Tập

Ngày: 07/11/2026. Phạm vi: source hiện tại, tài nguyên đã sync vào Android/iOS và một APK cũ có sẵn. Chỉ đọc; không sửa app, không gọi API production, không chạy build/test hoặc thử tấn công.

## Kết luận

**Người có kỹ thuật có thể lấy lại khá dễ phần giao diện, tài nguyên và nội dung offline được phân phối kèm app. Chưa tìm thấy bằng chứng rằng sao chép app giúp tự có quyền admin, lấy được D1/R2 credentials hoặc đọc dữ liệu riêng của người khác.** Đây là hai vấn đề khác nhau.

Không có phát hiện Critical/High về vượt quyền đã được xác nhận trong phạm vi rà soát. Không coi kết quả này là chứng nhận toàn bộ hệ thống an toàn.

| Mục tiêu của người sao chép | Đánh giá dựa trên bằng chứng |
|---|---|
| Lấy ảnh, CSS, logo và dữ liệu offline được đóng gói | Dễ đối với người có kỹ thuật; đã xác nhận tệp đọc được |
| Tái sử dụng giao diện hoặc đổi tên/logo để đóng gói lại | Khả thi; native container không làm các tệp web trở thành bí mật |
| Lấy nguyên repository Svelte/TypeScript, comment, lịch sử Git | Không suy ra được chỉ từ bản build; không thấy source map trong hai thư mục public đã rà |
| Dùng API công khai từ client khác | Có thể; CORS/native origin không xác thực nhà phát hành |
| Dùng tài khoản hợp lệ trên client khác | Còn phụ thuộc OAuth/cấu hình nhà cung cấp; không khẳng định APK ký lại đăng nhập được ngay |
| Tự nâng quyền admin hoặc đọc dữ liệu riêng | Chưa thấy đường vượt quyền trong source đã kiểm tra |
| Phát hành bản cập nhật đè lên app chính thức đã cài | Chữ ký là hàng rào riêng; sao chép assets không cho họ khóa ký của chủ app |

## Phát hiện 01 — Tài nguyên web và nội dung offline có thể lấy lại

**Mức: Trung bình về chống sao chép; đây là đặc điểm kiến trúc/offline, không tự động là lỗ hổng truy cập dữ liệu.**

- `capacitor.config.ts:6`: `webDir: 'build'`.
- `scripts/build-mobile.mjs:57-104`: sao chép covers, images, offline-data và assets vào bản static; dòng 158-163 xác định hai đích native.
- Đọc trực tiếp được các tệp JS/CSS/JSON trong thư mục public, không cần credential server.

Số đếm quan sát ở thời điểm kiểm tra:

| Thư mục | Tổng tệp | JS | CSS | JSON | Tệp JSON trong offline-data/chapters | Source map |
|---|---:|---:|---:|---:|---:|---:|
| Android public | 821 | 191 | 39 | 94 | 82 | 0 |
| iOS public | 813 | 191 | 39 | 90 | 78 | 0 |

Đây là số tệp, không phải số sách hoặc số chương thực tế. Hai catalog talks đóng gói đều chỉ có `visibility=public` trong phép kiểm tra này: Android 48 mục, iOS 45 mục.

APK `tu-tap-android.apk` có sẵn, mtime **20/10/2026**, cũng chứa 636 mục `assets/public/` và 64 tệp JSON trong thư mục chapters. APK này là bằng chứng thực tế về cách đóng gói, **không phải chứng nhận bản phát hành mới nhất**. Chưa kiểm tra IPA phát hành hoặc khả năng trích xuất trên iPhone thật.

**Tác động:** người khác có thể tái sử dụng phần đã giao tới thiết bị, kể cả khi họ không có server source. Minify không ngăn việc sao chép cả bundle. Mã hóa assets với một khóa cố định nằm ngay trong app cũng không tạo được bảo đảm giữ bí mật.

**Giảm rủi ro:** giữ secret và quyết định quyền trên server; phân loại nội dung nào thực sự cần offline. Không tự bỏ nội dung offline đã được người dùng yêu cầu. Nếu cân nhắc làm rối JS, phải đánh giá lỗi WebKit/Capacitor, hiệu năng, bản app cũ và khả năng debug trước; biện pháp đó chỉ tăng công đọc, không chống clone tuyệt đối.

### R8 có sẵn nhưng không che giấu lớp web

`android/app/build.gradle:4,54-57` mặc định bật R8/minify và shrink resources cho release; có tùy chọn tắt khi QA. Theo [tài liệu Android](https://developer.android.com/topic/performance/app-optimization/enable-app-optimization), R8 tối ưu/đổi tên mã DEX Java/Kotlin. Nó không biến JS/JSON/ảnh trong `assets/public` thành nội dung bí mật.

Chưa build hoặc phân tích DEX của bản release hiện tại, nên chỉ xác nhận cấu hình mặc định, không khẳng định mọi APK từng phát hành đều đã bật R8.

## Phát hiện 02 — Chưa thấy backend xác thực binary native chính thức

**Mức: Trung bình nếu sản phẩm yêu cầu “chỉ app chính thức được dùng API”; nếu không có yêu cầu đó thì là giới hạn kiến trúc cần biết. Chưa xác nhận lỗi vượt quyền.**

- Không tìm thấy tích hợp Play Integrity/App Attest/DeviceCheck hoặc xác minh chứng thư ký app trong các nguồn app/server được tìm kiếm có mục tiêu.
- `src/lib/server/http/security.ts:7-30` và `src/lib/server/http/cors.ts:1-17` chấp nhận các origin native/local dùng chung.
- Những origin này phục vụ tương thích WebView; không chứng minh client do chủ dự án phát hành. CORS cũng không chặn một client HTTP ngoài trình duyệt.

**Tác động:** bản đóng gói lại có thể thử dùng API công khai hoặc hoạt động trong quyền của tài khoản thật mà nó có. Điều này không đồng nghĩa lấy được tài khoản của người khác; cấu hình OAuth của Google/Facebook/Apple còn có các ràng buộc riêng chưa được kiểm toán trong console.

**Hướng cân nhắc:** [Play Integrity](https://developer.android.com/google/play/integrity) / [App Attest](https://developer.apple.com/documentation/devicecheck/establishing-your-app-s-integrity), xác minh phía server ở hành động nhạy cảm. Không bật chặn toàn bộ API máy móc: phải giữ web, offline, bản app cũ và các kênh phát hành hợp lệ. Cần lập ngân sách HTTP/D1/nonce/cache/replay trước triển khai. Attestation giảm tái sử dụng dịch vụ, không ngăn lấy ảnh/JS đã đóng gói.

Chưa kiểm tra tính năng bảo vệ tự động trong Play Console/App Store Connect hoặc các rule ở edge ngoài repository.

## Phát hiện 03 — Nút tải có đăng nhập không phải DRM cho nội dung công khai

**Mức: Thông tin; cần làm rõ kỳ vọng chống sao chép, chưa phải bằng chứng lộ nội dung riêng.**

- `src/lib/server/http/api-handler.ts:593-597`: `/api/downloads/access` kiểm tra capability/CSRF rồi trả trạng thái cho phép; không cấp vé gắn với một ID tệp hoặc signed URL.
- `src/lib/components/reader/DownloadGate.svelte:35-69`: sau gate, client tải/mở URL riêng.
- `src/lib/server/http/api-handler.ts:1001-1020` và `src/lib/server/services/media.ts:206-245`: tuyến media đọc các key hợp lệ trong covers/content/pdfs, không có kiểm tra capability tải tại nhánh GET này.

Vì vậy, PDF/ảnh được phân phối qua URL công khai và nội dung đã render/đóng offline vẫn có thể bị sao chép ngoài nút Tải. Nếu muốn phân phối tài liệu riêng, phải xác định quyền ở endpoint trả bytes; ngay cả vậy, người đã được phép xem vẫn có thể ghi lại nội dung. Không đề xuất đổi cơ chế hiện tại khi chưa phân loại và được duyệt.

**Ngoại lệ quan trọng:** audio Drive riêng có kiểm tra visibility/role phía server tại `src/lib/server/services/talks.ts:88-97`. Không khái quát media công khai thành lỗi vượt quyền của audio riêng.

## Các hàng rào đã thấy trong source

- `src/lib/server/auth/sessions.ts:11-25,48`: session lấy từ cookie/token hash, đối chiếu D1, kiểm tra hết hạn/thu hồi/tài khoản active; role lấy từ server.
- `sessions.ts:180-181`: cookie HttpOnly, Secure theo policy, SameSite=Lax.
- `src/lib/server/http/security.ts:35-55`: kiểm tra origin và CSRF cho mutation.
- `src/lib/server/http/api-handler.ts:1357-1369`, `src/lib/server/auth/rbac.ts:18-32`: authentication/capability ở server.
- `src/routes/api/auth/native-verify/+server.ts:38-91`: xác minh token nhà cung cấp, đọc role/status đã lưu; không tin role client gửi. Có rate limit trước bước gọi nhà cung cấp ở dòng 30-32.
- `tests/unit/native-auth-security.test.ts` có các ca audience sai, role client giả, tài khoản suspended; lượt này chỉ đọc test, chưa chạy lại.
- Không có keystore/private signing files được Git liệt kê trong các mẫu đã kiểm tra. Điều này không chứng minh khóa ngoài repo hoặc lịch sử Git chưa từng lộ.
- Quét pattern trong hai thư mục public không thấy private-key PEM, AWS access ID hoặc gán giá trị cho các tên secret server đã chọn; không thấy `.map` hoặc chỉ thị sourceMappingURL. Đây là kiểm tra có giới hạn, không bảo đảm không tồn tại mọi dạng bí mật.

Google client ID/Facebook app ID là định danh công khai, không tự động là lộ secret. Không dùng một “API key bí mật” cố định nhúng trong app làm hàng rào chống clone; [RFC 8252](https://www.rfc-editor.org/rfc/rfc8252.html) yêu cầu không giả định native client giữ được secret chung.

Khóa ký cần được giữ riêng. [Android app signing](https://developer.android.com/studio/publish/app-signing) bảo vệ chuỗi cập nhật; sao chép assets không tự cung cấp quyền ký cập nhật chính thức. Chưa rà tài khoản cửa hàng, pipeline ký, khóa ngoài repo hoặc app đang cài trên thiết bị.

## Ưu tiên thực tế

1. Giữ quyền/dữ liệu/secret ở server, bảo vệ khóa ký và tài khoản phát hành; tiếp tục test phân quyền.
2. Nếu cần hạn chế client native giả dùng dịch vụ: lập phương án attestation có fallback và ngân sách, không thêm request lên mọi màn hình.
3. Nếu cần tăng công đọc logic client: cân nhắc obfuscation có chọn lọc sau đo hiệu năng/kiểm tra tương thích. Không hứa ngăn sao chép giao diện/nội dung đã tới thiết bị.

## Giới hạn và bằng chứng

Không pentest, không thử chiếm quyền, không quét production hoặc gọi endpoint để tải thêm nội dung. Không kiểm toán toàn bộ XSS, dependency, infrastructure, tài khoản cửa hàng hoặc lịch sử Git. Skill không có reference SvelteKit riêng; đã dùng hướng dẫn JS frontend chung, đọc source backend hiện hành và tài liệu chính thức nền tảng.

Kết quả quét cục bộ: `.cache/clone-artifact-audit.json`. Không sửa code, dependency, dữ liệu, build, sync, deploy hoặc `tutam-main`.
