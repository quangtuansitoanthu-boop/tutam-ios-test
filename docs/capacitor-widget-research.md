# Kinh nghiệm Capacitor và widget cho Tu Tập

Nghiên cứu ngày 2026-11-02, phạm vi đọc mã nguồn công khai và source mobile hiện tại; chưa chạy các app tham khảo, chưa sửa giao diện app. Số sao là ảnh chụp GitHub API lúc nghiên cứu, không phải thước đo chất lượng. Công cụ search/GitHub MCP không khả dụng; dùng HTTPS GitHub API/raw và tài liệu chính thức trực tiếp. Không cài dependency hay chạy script repo ngoài.

## Các nguồn đáng học

| Nguồn đã xác minh | Bằng chứng và mức phổ biến | Bài học áp dụng cho Tu Tập | Giới hạn |
|---|---|---|---|
| [Logseq](https://github.com/logseq/logseq) | Khoảng 45.451 sao; AGPL-3.0; commit `e7e9c97c7fcb9c95d1bea156124a12bb20eea053`. [package.json](https://github.com/logseq/logseq/blob/e7e9c97c7fcb9c95d1bea156124a12bb20eea053/package.json) xác nhận Capacitor 8, build/sync mobile và kiểm tra font iOS. | Tách pipeline mobile; kiểm tra asset/font native thay vì chỉ tin web build. [Widget shortcuts.swift](https://github.com/logseq/logseq/blob/e7e9c97c7fcb9c95d1bea156124a12bb20eea053/ios/App/shortcuts/shortcuts.swift) dùng WidgetKit/SwiftUI, timeline và Link mở nhanh ghi âm/ghi chú: widget có thể hữu ích nhờ thao tác trực tiếp, không cần dashboard số liệu. | Nhánh hiện tại có chuyển đổi DB/mobile alpha theo README; không đồng nhất với mọi bản phát hành. Không sao chép code AGPL vào dự án khi chưa đánh giá giấy phép. Không học các kích thước nút nhỏ hoặc Link lồng nhau một cách máy móc. |
| [Super Productivity](https://github.com/super-productivity/super-productivity) | Khoảng 23.341 sao; MIT; commit `199bf4bdef89eeee394eb9639ffa485b2a70ba8e`. [package.json](https://github.com/super-productivity/super-productivity/blob/199bf4bdef89eeee394eb9639ffa485b2a70ba8e/package.json) xác nhận Capacitor 8, build/sync Android/iOS. | [verify-android-shortcuts.test.js](https://github.com/super-productivity/super-productivity/blob/199bf4bdef89eeee394eb9639ffa485b2a70ba8e/tools/verify-android-shortcuts.test.js) đối chiếu XML → Activity → appUrlOpen → parser, gồm manifest, nhãn và icon. Áp dụng nguyên tắc kiểm tra contract liên kết widget, tránh nút không hoạt động dù native build pass. | Đây là launcher shortcut, không phải bằng chứng có home-screen widget tương đương. Không sao chép thao tác strip service worker hay build scripts vào SvelteKit. |
| [Ionic Conference App](https://github.com/ionic-team/ionic-conference-app) | Khoảng 3.586 sao; README/LICENSE công bố MIT; commit `2e8d4e86e7a277840e34caa42f7e09777e9cdd8e`. [package.json](https://github.com/ionic-team/ionic-conference-app/blob/2e8d4e86e7a277840e34caa42f7e09777e9cdd8e/package.json) xác nhận Capacitor 8. | Mẫu đối chiếu cách một codebase phục vụ web/Android/iOS và khai báo plugin chính thức. Dùng làm checklist tích hợp nền tảng, không làm chuẩn kiến trúc nghiệp vụ. | App mẫu Ionic/Angular, không phải sản phẩm Svelte hoặc mẫu widget. Chưa audit implementation sâu; không đề xuất thay framework. |

Nguồn bổ sung: [Capawesome capacitor-plugins](https://github.com/capawesome-team/capacitor-plugins), khoảng 498 sao: package root có verify web/Android/iOS riêng và chạy native tuần tự. Đây là bộ plugin, không phải app; README có cả gói Insiders, API metadata không có license toàn repo, phải xem license từng gói trước khi dùng. Chưa chọn hay cài plugin nào.

Đã loại [Standard Notes](https://github.com/standardnotes/app/blob/main/packages/mobile/package.json) khỏi danh sách app Capacitor vì package mobile đang dùng React Native. URL dự đoán `capgo/capacitor-widgets` trả 404, không dùng làm nguồn hoặc đề xuất dependency. Tên nổi tiếng không đủ để suy ra stack hay khả năng widget.

## Giới hạn native cần thiết kế theo

- [Android widget overview](https://developer.android.com/develop/ui/views/appwidgets/overview): widget phục vụ xem nhanh dữ liệu và chức năng chính. Với dự án hiện tại, tiếp tục RemoteViews; việc Android khuyến nghị Glance không tự cấp quyền thêm dependency hay viết lại widget.
- [Android advanced widgets](https://developer.android.com/develop/ui/views/appwidgets/advanced): cập nhật từng phần/toàn phần có chi phí khác nhau; `updatePeriodMillis` không nhận chu kỳ dưới 30 phút. WorkManager vẫn chịu giới hạn pin/hệ thống; không hứa refresh chính xác hoặc chạy timer JS khi app chết.
- [WidgetKit cập nhật](https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date): timeline mô tả các mốc dự đoán được, reload khi dữ liệu đổi. Ngân sách động, thường 40–70 refresh/ngày với widget hay được xem, không phải SLA hay lịch cố định. Không chuyển con số này thành polling mặc định. Tài liệu mới có khả năng mới hơn deployment target; phải kiểm tra SDK/availability trước khi áp dụng.
- [Apple HIG Widgets](https://developer.apple.com/design/human-interface-guidelines/widgets): thiết kế theo ngữ cảnh và từng family, nhìn nhanh hiểu, giữ nội dung/hành động trọng tâm và xét giao diện do người dùng tùy biến. Không biến widget thành trang app thu nhỏ.

## Đối chiếu source Tu Tập

Đã đọc owner `src/lib/browser/practice-widget.ts`, `buddhist-calendar-widget.ts`, `ios/App/CalendarWidget/PracticeWidget.swift`, `ios/App/Shared/DharmaAudioWidgetIntents.swift`, Android `PracticeWidgetProvider.java`, `practice_widget_small.xml`; đối chiếu bản đồ codebase và ownership Query/cache trong system-architecture. Dùng lại nhật ký main ngày 2026-11-02, không quét main lần nữa; phần đã rà hôm nay không có bài học widget mới phù hợp.

Các log `2026-11-01_16-01-54_native-home-widgets.txt` và `2026-11-01_18-05-24_widget-screenshots.txt` ghi nhận ba nhóm widget lịch/tu tập/audio, ba cỡ, Android thực đã chụp và lỗi Medium từng chọn nhầm Small. Đây là bằng chứng phiên trước; phiên nghiên cứu này không chạy lại native, không kết luận chất lượng hình ảnh hiện tại từ log.

Điểm đang đúng cần giữ: snapshot local, sync ở root, principal barrier, mở công cụ xác minh thay vì tự đánh dấu hoàn thành, player owner duy nhất. Lịch có timeline public; tránh thêm endpoint widget hoặc fetch theo instance.

Điểm yếu xác định từ code: `buildPracticeWidgetSnapshot()` luôn để `hasData=false`, phần trăm/tổng hoàn thành là null vì dữ liệu hiện có không phải bốn mục tiêu ngày. Small vẫn dành vòng 74dp cho trạng thái thiếu dữ liệu, chữ phụ Android 10–11sp/iOS 9–11pt; Medium/Large có nhiều shortcut nhưng ít thông tin khác biệt. Đây là cơ sở ưu tiên thiết kế lại; chưa phải audit tương phản/chữ lớn/hình ảnh trên thiết bị. Không được sửa bằng số liệu giả hoặc suy diễn breakdown toàn thời gian thành tiến độ hôm nay.

## Hướng cải thiện đề xuất, chưa duyệt UI

1. **Ưu tiên widget tu tập:** Small lấy một lối vào thực hành làm trọng tâm khi chưa có mục tiêu ngày; giảm phần trang trí rỗng. Medium cho mở nhanh các công cụ; Large chỉ thêm thông tin đã có thật và hữu ích. Việc chọn công cụ gần nhất hoặc cá nhân hóa chỉ được đưa vào sau khi xác minh owner dữ liệu và duyệt riêng, không tạo storage mới trong tác vụ này.
2. **Lịch:** ưu tiên ngày âm/dương và mốc sắp tới từ timeline hiện có, chữ đủ lớn; tránh nhiều badge và ảnh trang trí cạnh tranh với thông tin ngày. Luôn giữ deep link đúng ngày được chọn.
3. **Audio:** track đang nghe và nút điều khiển làm trọng tâm; chưa chọn track thì dẫn vào nghe pháp. Chỉ có resume khi owner đã có trạng thái phục hồi an toàn; không tải catalog/track hoặc giả thời lượng để lấp chỗ trống.

Trước triển khai, trình mockup mỗi cỡ và trạng thái (có/thiếu/cũ dữ liệu, light/dark), người dùng chọn rõ; sau đó mới sửa owner liên quan. Có thể giảm số widget/variant nếu ít giá trị nhưng phải xin phép trước khi xóa tính năng. Không đổi widget trong phiên nghiên cứu.

## Ngân sách và tiêu chí kiểm chứng khi triển khai

| Hành động | API trước → sau | SQL trước → sau | Rows đọc/ghi | Cache/invalidation | Bằng chứng |
|---|---|---|---|---|---|
| Chỉ cập nhật quy tắc/tài liệu phiên này | tăng 0 → 0 | tăng 0 → 0 | tăng 0/0 | không đổi runtime | diff chỉ tài liệu |
| Hiển thị/resize/theme widget theo đề xuất | tăng 0 → 0 | tăng 0 → 0 | tăng 0/0 | snapshot native hiện có; coalesce theo nội dung/principal | mục tiêu thiết kế, chưa đo lại native |
| Dữ liệu owner đổi/quay lại app | giữ request owner cũ, không thêm endpoint | giữ SQL cũ | chưa đo tổng rows | cập nhật snapshot liên quan; không refresh session riêng | cần test lifecycle/cache hit và miss |
| Chạm mở app/phát audio | giữ request luồng cũ, chưa đo tổng | giữ SQL luồng cũ, chưa đo | chưa đo | deep link/player owner | media/artwork HTTP tính riêng; không tuyên bố toàn luồng 0 HTTP |

Lượt gọi D1 và payload app không thay đổi trong phiên tài liệu. Payload snapshot khi triển khai cần đo riêng; không suy ra rows quét từ số item hiển thị. Không truy cập backend/production để nghiên cứu.

Gate widget: unit contract snapshot/old fields/principal/day rollover; kiểm tra resource → native intent → parser → route; native compile; ảnh từng cỡ và resize thật, nhiều instance, trạng thái trống/offline/qua ngày, cold/warm/process death và playback theo rủi ro. Android API31+ kiểm tra tập SizeF hợp lệ thay vì ghép min-width/min-height độc lập. iOS kiểm tra timeline, App Group, availability và build trên Mac; Windows không chứng minh được iPhone/widget extension hoạt động. Test web/core không thay thế native.

Quy tắc bắt buộc được đưa vào AGENTS.md mục 4.8. Các hướng bố cục trên là đề xuất để duyệt ở nhiệm vụ tiếp theo, chưa phải bản thiết kế đã chọn.
