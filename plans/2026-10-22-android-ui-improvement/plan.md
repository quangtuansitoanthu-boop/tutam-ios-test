# Đề xuất cải tiến giao diện Android Tu Tập

Ngày: 22/10/2026. Trạng thái: đã triển khai và kiểm tra đợt giao diện theo chat; đã bắt đầu rà từng chức năng và lập đề xuất sửa tiếp. Xem báo cáo triển khai đi kèm.

Kết quả và giới hạn kiểm thử: [Báo cáo triển khai](./implementation-report.md).

### Điều chỉnh đã được người dùng yêu cầu trong lúc triển khai

- Theo yêu cầu cuối: lời chào, tên người dùng, cài đặt và thống kê → ảnh lịch và dải chọn ngày → trích dẫn hay → các phần khác. Đã bỏ thẻ tiếp tục trên trang chủ. Quyết định này thay thế các thứ tự đề xuất cũ bên dưới.
- Mỗi nhóm Tu tập / Kinh sách / Pháp thoại có đủ sáu ô. Bổ sung Ngọc Lịch Bửu Phiêu ở Kinh sách và Khai Thị — Quyển 1 ở Pháp thoại.
- Biểu tượng hành trì dùng minh họa SVG có màu, giữ ảnh tràng hạt được người dùng chấp nhận; thanh điều hướng phối màu theo mục.
- Toàn bộ thẻ hành trì và đồng hành ở tab Tu tập dùng nền chuyển sắc kín thẻ, mỗi chức năng một màu riêng, chữ trắng rõ nét; yêu cầu này thay thế đề xuất thẻ nền trung tính ở phần kế hoạch ban đầu.
- Bảng màu đã được tinh chỉnh dịu hơn và dùng chung cho màn bên trong; lịch dùng kính mờ sáng thay nền đen; khối kỷ niệm cá nhân tăng chữ và vùng bấm. Đã bổ sung kiểm tra nút Back/nút hành động không bị che hoặc chồng nhau trên mobile.
- Lịch tách cột thông tin và cột ảnh; nút đổi ảnh ở footer. Header Tu tập được đo chiều cao thực tế để chừa đủ khoảng, kể cả safe area. Các cải tiến dùng cache, dữ liệu đóng gói và không thêm polling D1.

Kế hoạch đi kèm: [Rà soát lỗi và hiệu năng Android](./stability-performance-plan.md). Ưu tiên baseline, bảo vệ dữ liệu và vòng đời Android trước khi thêm hiệu ứng giao diện.

## 1. Kết luận định hướng

Chọn hướng **Tĩnh tại hiện đại**: giữ nhận diện kem–vàng và hình ảnh Phật giáo, tăng khoảng thở, giảm cạnh tranh thị giác, làm rõ hành động chính. Hiệu ứng đẹp nằm ở phản hồi chạm, chuyển trạng thái và hoàn tất phiên hành trì.

Giữ kiến trúc SvelteKit + Capacitor. Chưa có cơ sở để chuyển sang framework khác chỉ để cải thiện hình thức. Giữ 5 tab hiện có: Trang chủ, Kinh sách, Tu tập, Pháp thoại, Cá nhân.

## 2. Phạm vi và độ tin cậy

- Đọc mã nguồn hiện tại của shell, trang chủ, điều hướng, thư viện, audio, native Back, haptics, token và tài liệu thiết kế.
- Đối chiếu kế hoạch trang chủ 21/10/2026 và ảnh cũ `plans/reports/ui-remediation-260905/mobile-light-tu-tap.png`. Ảnh tháng 9 chỉ là tham khảo lịch sử, không đại diện chính xác bản tháng 10.
- Thử mở local tại 390×844: trang trả 500; log có lỗi dependency optimizer không xử lý được `.svelte` trong Lucide/TanStack. Chưa điều tra nguyên nhân gốc vì phạm vi hiện tại là nghiên cứu và đề xuất.
- Chưa chạy APK trên thiết bị Android; chưa đo FPS, thời gian khởi động, TalkBack hoặc độ dễ dùng với người thật. Các rủi ro bố cục nêu dưới đây cần xác minh khi dựng prototype.
- Workspace có nhiều thay đổi sẵn có; đề xuất này không sửa source ứng dụng.

## 3. Phát hiện từ source

| Quan sát | Ý nghĩa | Đề xuất |
|---|---|---|
| `+page.svelte` xếp lời chào → lịch tuần → ảnh lịch → kệ Pháp Cú → cổng chức năng → nhắc nhở | Hành động hành trì nằm sau nhiều khối nội dung | Đưa tiếp tục hành trì và lối vào nhanh lên đầu; giữ lịch nghệ thuật ở phần sau |
| Kế hoạch 21/10 có thẻ tiếp tục nghe/đọc, nhưng phần render trang chủ đã đọc chưa gắn shelf tương ứng | Có khoảng cách giữa thiết kế dự kiến và trang hiện tại | Xác minh rồi bổ sung thẻ tiếp tục từ dữ liệu có thật |
| `CorePracticePortals.svelte` dùng tâm và 5 vệ tinh, nhãn khoảng 10.5–11.5px ở một số rule | Cần kiểm tra khả năng đọc, thứ tự đọc và thao tác ở màn hình nhỏ | Prototype lưới hành động có nhãn lớn; hình mandala làm điểm trang trí phụ |
| Home có vòng halo quay 30/45 giây và huy hiệu glow lặp | Nhiều nguồn chuyển động có thể tranh chú ý | Chỉ giữ một điểm nhấn động, dừng khi ngoài viewport hoặc app ẩn |
| Đã có token light/dark, skeleton và reduced motion ở shell | Nền tảng tốt để chuẩn hóa | Mở rộng hệ token, tái sử dụng hành vi hiện có |
| Một số component có màu hex, font/radius riêng; trang cá nhân có nhiều override `!important` | Khó giữ nhất quán khi chỉnh toàn app | Chuẩn hóa dần theo component, tránh rewrite CSS hàng loạt |
| Mini-player thuộc shared shell | Phù hợp nghe xuyên màn hình | Giữ ownership này, chuẩn hóa khoảng cách với bottom nav và bàn phím |
| `haptics.ts` hiện dùng `navigator.vibrate` | Chưa có bằng chứng phản hồi xúc giác nhất quán giữa thiết bị | Kiểm tra native haptics, có tùy chọn tắt; không rung mỗi thao tác cuộn |
| Native Back dò nhiều selector để đóng từng overlay | Thêm giao diện mới có nguy cơ sai thứ tự đóng | Thiết kế overlay stack chung, bổ sung theo từng bước và kiểm tra hồi quy |

## 4. Hình thức đề xuất

- Nền sáng dùng kem hiện có; card sáng sạch, viền nhẹ. Vàng dành cho lựa chọn và hành động chính. Màu tím tiếp tục nhận diện phiên thiền.
- Chế độ tối dùng nền nâu than theo token hiện tại; xác minh độ tương phản chữ phụ, icon và nút vàng bằng đo thực tế.
- Tiếp tục Be Vietnam Pro cho UI. Nội dung đọc giữ `--font-reader` và fallback hiện có; không thêm font thương hiệu khi chưa có quyết định sản phẩm.
- Thang chữ đề xuất: tiêu đề màn 24–28px, tiêu đề khối 18–20px, nội dung 15–17px, chú thích 12–13px. Tránh dùng nhãn nhỏ cho chức năng chính.
- Lề điện thoại 16–20px, hệ khoảng cách 4/8/12/16/24/32px. Card thông thường bo 16–20px; sheet bo phía trên 24px. Đây là token đề xuất, không thay đồng loạt các màn có hợp đồng hình thức riêng.
- Dùng Lucide hoặc SVG cùng một ngôn ngữ nét cho điều khiển; giữ tranh/tôn tượng ở vùng nội dung. Hạn chế trộn emoji, icon nét và icon 3D trong cùng một nhóm chức năng.
- Một màn có một hành động chính nổi bật. Nhóm nút phụ dùng nền dịu hoặc viền; tránh tô vàng mọi khối.

## 5. Cải tiến từng màn

### Trang chủ — mở app là biết làm gì

Thứ tự prototype đề xuất:

1. Lời chào gọn, ngày âm/dương và chuông thông báo.
2. Thẻ **Tiếp tục hành trì / đọc / nghe**: tên nội dung thật, vị trí đã lưu, một nút chính. Không có lịch sử thì hiện **Bắt đầu tu tập**.
3. Nhóm lối vào nhanh có nhãn rõ: Tụng kinh, Niệm Phật, Thiền, Lễ Phật; ánh xạ về luồng đang có, không tạo bản sao luồng nghiệp vụ.
4. Lịch tuần và lời nhắc liên quan hôm nay. Ngày đang chọn khác hôm nay phải có nhãn rõ và đường trở về hôm nay.
5. Một thẻ nghệ thuật Phật giáo kết hợp thông tin ngày; giữ tỷ lệ ảnh ổn định để tránh nhảy trang.
6. Kệ Pháp Cú và hướng dẫn có thể mở rộng.

Mục tiêu: ở viewport tham chiếu 390×844, người dùng thấy hành động chính mà chưa cần cuộn. Thẻ tiếp tục không che nhắc nhở quan trọng; điều chỉnh theo dữ liệu và cỡ chữ thực tế.

### Tu tập — giảm bước trước khi bắt đầu

- Đầu trang là thời khóa hoặc phiên gần nhất, một nút **Bắt đầu**; nhóm Thiền, Tràng hạt, Lễ Phật, Thanh tịnh tâm hiển thị rõ theo tính năng hiện có.
- Gợi ý buổi sáng/tối thu gọn mặc định khi danh sách dài, vẫn cho người dùng mở đầy đủ.
- Danh mục kinh/nghi thức giữ tìm kiếm và bộ lọc hiện có; ưu tiên nhãn mô tả dễ hiểu.
- Khi hành trì, giữ vùng đọc yên tĩnh, công cụ chính dễ với tay; công cụ nâng cao mở bằng sheet có nhãn. Không tự động ẩn công cụ khiến người dùng mất đường thoát.
- Giữ ghi nhận tự động và các lựa chọn âm thanh, đếm, cuộn, chương, cỡ chữ. Không thay các quy tắc phiên hoặc đưa form ghi nhận thủ công trở lại.
- Hoàn tất: một biểu tượng sen xuất hiện nhẹ, kết quả có thật và hai lựa chọn rõ: **Hoàn tất**, **Tiếp tục**. Không thêm điểm thưởng hoặc streak giả.

### Kinh sách và trình đọc

- Ô tìm kiếm nổi bật; hàng đọc tiếp trước danh mục; bộ lọc gọn, có trạng thái đang chọn và nút xóa lọc.
- Tách trạng thái **Có sẵn ngoại tuyến**, **Đang tải**, **Tải lỗi** bằng icon và chữ; phân biệt sách đóng gói sẵn với tải về theo khả năng dữ liệu.
- Card thống nhất tỷ lệ bìa, tên sách và tác giả; tiết chế badge để tránh nhiễu.
- Reader có thanh tiến độ nhẹ, mục lục, dấu trang, cỡ chữ/nền dễ tìm. Giữ cơ chế nhập trang PDF tường minh, không dùng slider dễ nhảy trang ngoài ý muốn.
- Ghi nhớ vị trí đọc; mở lại đúng trang/chương; xác minh cả PDF và nội dung chữ.

### Pháp thoại

- Phần đầu: đang nghe, nghe tiếp, đã tải; danh sách album có bố cục đồng nhất.
- Mini-player nằm ngay trên bottom nav; nút phát/tạm dừng có vùng chạm lớn. Chạm vùng tên/bìa mở player lớn, không khiến nút riêng bị kích hoạt nhầm.
- Player lớn ưu tiên bìa, tên bài, tiến độ và điều khiển; danh sách bài, tốc độ và hẹn giờ mở riêng khi cần.
- Giữ phát khi chuyển tab; kiểm tra khóa màn hình, tai nghe, gián đoạn cuộc gọi và phục hồi tiến độ trên Android thật.

### Cá nhân và tiến độ

- Chia nhóm rõ: Hành trình tu tập; Nội dung đã lưu; Nhắc nhở; Giao diện/đọc; Tài khoản.
- Đặt trích dẫn đã lưu, lịch sử và nội dung ngoại tuyến ở vị trí dễ tìm.
- Trình bày thành tựu ấm áp, giữ quy tắc và hào quang đã được tài liệu hóa; không thêm neon hoặc xoay vòng quanh avatar.
- Quyền thông báo xin ở lúc người dùng bật nhắc nhở; trước đó giải thích lợi ích bằng một câu.

## 6. Bộ hiệu ứng đề xuất

Các thời lượng sau là thông số khởi đầu cho prototype, cần chỉnh qua thử máy thật.

| Tình huống | Chuyển động | Thời lượng |
|---|---|---|
| Chạm nút/card | Scale nhẹ 1 → 0.98 → 1, đổi nền | 100–160ms |
| Đổi tab chính | Fade ngắn, giữ trạng thái và vị trí từng tab | 160–220ms |
| Mở màn chi tiết | Dịch 8–16px kết hợp fade, không bay xa | 220–280ms |
| Mở sheet | Đi từ đáy, scrim xuất hiện đồng bộ | 240–320ms |
| Lưu dấu trang | Icon đổi trạng thái + thông báo ngắn | 160–220ms |
| Xong phiên | Sen hiện lên một lần, kết quả ổn định | 400–600ms |
| Thiền | Nhịp thở chậm nếu chế độ đó cần, cho phép tắt | Theo nhịp đã chọn |

Ưu tiên `transform` và `opacity`. Hạn chế animation liên tục trên blur, shadow lớn, kích thước và vị trí bố cục. Không autoplay video nền hoặc nạp thư viện animation lớn khi CSS/Svelte đủ dùng. Reduced motion chuyển sang thay đổi trạng thái tức thì hoặc fade ngắn; không làm mất thông tin. Dừng animation khi app background. Kiểm tra hiệu ứng có gây đọc lại qua TalkBack hay không.

## 7. Android và khả năng sử dụng

- Vùng chạm mục tiêu ít nhất 48×48dp theo Android; với WebView cần đo quy đổi CSS pixel trên thiết bị, không mặc định dp luôn bằng px. Không mở rộng vùng chạm gây chồng lấn.
- Kiểm tra status bar, camera cutout, thanh cử chỉ và điều hướng 3 nút. `--app-safe-top` có fallback 32px trong source nên cần xác minh thực tế thay vì tăng padding theo cảm tính.
- Back đóng lớp trên cùng trước; đang tu tập phải giữ quy trình xác nhận hiện tại. Xem xét predictive back sau khi kiểm tra bridge và activity; không giả định một CSS transition đã tạo được predictive back native.
- Kiểm tra bàn phím ở tìm kiếm, ghi chú, lịch cá nhân: nút xác nhận luôn chạm được; mini-player và nav không che nội dung.
- TalkBack: thứ tự focus theo thứ tự thị giác, tên nút rõ, trạng thái được chọn được đọc, sheet giữ và trả focus đúng.
- Kiểm tra tăng cỡ chữ hệ thống, tiếng Anh dài hơn, tương phản và không chỉ dùng màu để truyền đạt trạng thái.

## 8. Lộ trình thực hiện

| Giai đoạn | Sản phẩm bàn giao | Điều kiện hoàn tất |
|---|---|---|
| 0. Chốt baseline | Chạy preview ổn định; chụp 5 tab, reader, phiên và player từ build hiện tại | Có ảnh light/dark, danh sách vấn đề tái hiện được, biết baseline APK |
| 1. Prototype | 2 phương án trang chủ: hành trì ưu tiên và lịch nghệ thuật ưu tiên; chọn một | So sánh ở màn nhỏ/cỡ chữ lớn; người dùng tìm được hành động chính |
| 2. Nền thiết kế | Token spacing/type/radius/motion; button/card/chip/sheet mẫu; sửa shell | Điều hướng, safe area, Back, focus và lớp nổi nhất quán |
| 3. Luồng chính | Trang chủ → Tu tập → bắt đầu → hoàn tất | Giữ dữ liệu phiên, công cụ và ghi nhận hiện có; thao tác ít bước |
| 4. Đọc và nghe | Kinh sách, reader, catalog và player | Đọc tiếp đúng vị trí; nghe xuyên tab; trạng thái offline rõ |
| 5. Cá nhân và hoàn thiện | Cá nhân/tiến độ, motion, i18n, dark mode | Kiểm tra Android thật và chốt ảnh trước/sau |

Không ước lượng lịch phát hành trước khi baseline chạy ổn định và chọn phạm vi prototype. Có thể phát hành theo từng giai đoạn thay vì đổi toàn app cùng lúc.

## 9. Tiêu chí nghiệm thu

- Từ trang chủ đến bắt đầu nội dung gần nhất không quá 2 thao tác trong điều kiện không cần đăng nhập/xác nhận bắt buộc; giữ các bước cần thiết bảo vệ phiên.
- 5 người dùng thử, gồm người ít quen công nghệ nếu tuyển được: ít nhất 4 người tự hoàn tất tìm kinh, bắt đầu hành trì, nghe tiếp và đổi cỡ chữ mà không cần chỉ vị trí. Đây là mục tiêu kiểm thử, chưa có kết quả.
- Không tràn ngang tại 360/390/412 CSS px; kiểm tra landscape và cỡ chữ lớn trên Android, không chỉ screenshot desktop.
- Không có nút chính bị che khi mini-player, bàn phím hoặc sheet mở; nội dung cuối trang cuộn tới được.
- Kiểm tra tương phản WCAG AA: chữ thường 4.5:1, chữ lớn 3:1; đo theo cặp màu thực tế.
- Đo frame trên một máy Android tầm trung cụ thể, mục tiêu animation mượt theo refresh rate thiết bị; không kết luận FPS bằng cảm giác hoặc desktop preview.
- So sánh khởi động, bộ nhớ và kích thước build với baseline; hiệu ứng không thêm request mạng bắt buộc vào thao tác chính.
- Chạy `npm run check` và test liên quan thay đổi; kiểm tra hồi quy reader, audio, native Back, offline, đăng nhập và dữ liệu tu tập. Không cần sửa backend cho thay đổi thuần hình thức.

## 10. File triển khai chính

- `src/lib/styles/{tokens,master-shell,global,library}.css`: nền thiết kế và shell.
- `src/lib/components/layout/{MasterShell,SiteHeader,MobileBottomNav}.svelte`: điều hướng và lớp nổi.
- `src/routes/+page.svelte`, `src/lib/components/home/*`: trang chủ.
- `src/routes/tu-tap/+page.svelte`, `src/lib/components/practice/*`: hành trì.
- `src/routes/kinh-sach/+page.svelte`, `src/lib/components/reader/*`: thư viện và đọc.
- `src/lib/components/audio/{AudioCatalog,AudioMiniPlayer}.svelte`: nghe pháp.
- `src/routes/ca-nhan/+page.svelte`: cá nhân.
- `src/lib/browser/native-back-button.ts`, `src/lib/utils/haptics.ts`: tương tác Android.

## 11. Tài liệu đối chiếu

- Nội bộ: `docs/design-guidelines.md`; `plans/2026-10-21-homepage-ui-redesign/plan.md`.
- Android touch targets: https://support.google.com/accessibility/android/answer/7101858
- Android accessibility: https://developer.android.com/guide/topics/ui/accessibility/views/apps-views
- Predictive back: https://developer.android.com/design/ui/mobile/guides/patterns/predictive-back

Ưu tiên đầu tiên: ổn định preview, dựng prototype trang chủ và một luồng tu tập hoàn chỉnh để chốt phong cách trước khi lan ra toàn bộ app.
