# Rà soát bản quyền Tu Tâm Mobile — 22/10/2026

## Kết luận và phạm vi

Chưa đủ căn cứ để kết luận toàn app vi phạm hoặc hoàn toàn sạch bản quyền. Có các rủi ro cụ thể cần xử lý trước khi phát hành tiếp. Bối cảnh app Phật pháp, miễn phí và phục vụ tu tập được tính đến: không đánh đồng kinh văn cổ với sách thương mại; cũng không mặc định mọi bản dịch, tranh Phật và bản thu âm đều được tự do phân phối.

Đã đọc cấu hình, mã liên quan, metadata giấy phép của 473 mục dependency trong package-lock.json (bao gồm công cụ phát triển và các gói theo nền tảng), dữ liệu thư viện và danh sách entry của tu-tap-android.apk. Kho dữ liệu hiện có 95 bài/sách trong catalog, 68 file chương Việt, 73 file chương Anh, 99 file trong static/covers và 20 video. Đây là số file/mục, không phải số tác phẩm độc lập.

Chưa kiểm chứng hợp đồng cho phép bên ngoài repository, quyền sở hữu từng tác phẩm, toàn bộ nội dung server/R2/Drive, dependency native Android/iOS bắc cầu hay mọi bundle thực thi trong APK/AAB. Chưa kiểm tra app-release.aab. Thiếu giấy phép trong repo không chứng minh chủ app chưa có phép. Không thay đổi mã, dữ liệu hay bản phát hành trong đợt rà soát này.

## Phát hiện ưu tiên

### 1. Sách đương đại và bản dịch: cần xác nhận quyền — ưu tiên cao

`src/lib/domain/online-only-policy.ts` nhận diện Muôn Kiếp Nhân Sinh tập 1–3 và Trở Về Từ Xứ Tuyết là nội dung hạn chế. Catalog ghi Nguyên Phong và với Muôn Kiếp Nhân Sinh có ghi quyền thuộc John Vũ/First News. Ghi nhận này là bằng chứng từ dữ liệu app, chưa phải xác minh độc lập chuỗi sở hữu quyền.

Trong source, cả bốn ID đều có file chương Việt và Anh:

| ID | File Việt (byte) | File Anh (byte) |
|---|---:|---:|
| tt_1781529439696 | 655014 | 495841 |
| tt_1781529470187 | 919120 | 715828 |
| tt_1781529533555 | 676595 | 523889 |
| tt_tro_ve_tu_xu_tuyet | 454886 | 337274 |

Trong APK được kiểm tra: catalog không chứa bốn ID này; không thấy bốn file chương Việt tương ứng; nhưng có `assets/public/offline-data/chapters-en/tt_tro_ve_tu_xu_tuyet.json` (337274 byte) cùng các bìa tương ứng. Không suy diễn rằng cả bốn sách đầy đủ đều nằm trong APK.

Đề xuất: kiểm tra văn bản cho phép phân phối số, đọc/nghe trực tuyến, đóng gói offline và dịch sang tiếng Anh. Nếu chưa có cơ sở quyền, tạm ngừng cung cấp nội dung đầy đủ liên quan và dùng liên kết tới kênh chính thức trong lúc xin phép. Chặn tải offline riêng lẻ không giải quyết quyền truyền đạt trực tuyến.

### 2. Build và tuyên bố bản quyền không khớp — đã xác nhận trong source

`scripts/build-mobile.mjs:17` ghi đóng gói tất cả sách, bao gồm Muôn Kiếp Nhân Sinh và Trở Về Xứ Tuyết; hai Set loại trừ ngay sau đó đang rỗng. Script sao chép chương Việt không bị loại trừ, nhưng dòng log sau đó lại khẳng định đã loại trừ hoàn toàn sách thương mại. Script có lọc chapters-en, trong khi APK hiện vẫn chứa file Anh nói trên: APK không phản ánh hoàn toàn cấu hình hiện tại.

`static/privacy-policy.html:238` và `src/routes/chinh-sach-bao-mat/+page.svelte:250` tuyên bố các tác phẩm hạn chế không bao giờ được đóng gói ngoại tuyến. Hiện không nên dùng tuyên bố này làm bằng chứng tuân thủ.

Đề xuất: thống nhất danh mục quyền với pipeline đóng gói, kiểm tra nội dung thực tế sau đóng gói cho cả APK/AAB và gói Anh tải về, sửa thông báo để phản ánh kết quả kiểm tra thực tế. Chỉ sửa bộ lọc vẫn chưa thay thế việc có quyền sử dụng.

### 3. CKEditor 5: điều kiện GPL/thương mại — ưu tiên cao

`package.json` có hai CKEditor build 41.4.2; `ProfessionalRichTextEditor.svelte:337` import trực tiếp build decoupled document. LICENSE.md của gói cài tại máy ghi GPL phiên bản 2 hoặc mới hơn. Lockfile có 64 mục GPL-2.0-or-later thuộc hệ CKEditor; đây không phải 64 vi phạm độc lập.

Chưa thấy bằng chứng giấy phép thương mại hoặc bộ hồ sơ thực hiện nghĩa vụ GPL trong phạm vi đã đọc. `private: true` trong package.json không chứng minh tình trạng pháp lý mã nguồn. Cần xác định mã nào thực sự được phân phối và giấy phép đã có trước khi kết luận vi phạm.

Đề xuất: xuất trình giấy phép thương mại nếu có; hoặc thực hiện nghĩa vụ GPL phù hợp với cách tích hợp/phân phối; hoặc thay CKEditor bằng editor có giấy phép phù hợp. Không nên nghĩ đổi tên component thành Tiptap là đã bỏ CKEditor.

### 4. Kinh cổ, bản dịch và chú giải: phân loại theo từng phiên bản

Metadata có bản soạn/dịch của HT. Thích Trí Quảng, HT. Thích Trí Tịnh, HT. Thích Thiền Tâm, chú giải của HT. Tuyên Hóa và nhiều tác giả khác. Kinh văn cổ có thể hết thời hạn bảo hộ, nhưng bản dịch, chú giải, biên soạn và thiết kế bìa cần xét riêng. Chưa đủ thông tin về từng ấn bản, thời hạn và văn bản cho phép để kết luận.

Đề xuất: ưu tiên giữ nội dung có tuyên bố cho phép ấn tống/phổ biến bao gồm hình thức sử dụng của app; lưu bản chụp hoặc URL điều khoản, tên dịch giả, nguồn ấn bản và phạm vi quyền. Cụm “được ấn tống” cần đọc nguyên văn điều kiện, không tự suy rộng thành quyền dịch tiếp hoặc làm sách nói.

### 5. Ảnh, video, nhạc, giọng đọc và bìa: hồ sơ nguồn chưa đầy đủ

Các nhóm cần lập hồ sơ: `assets/audio` (nhạc thiền, chú, tiếng mõ, ambient), `assets/images/le-phat`, `static/images`, `static/covers`, `static/videos`, `assets/branding` và nội dung trong catalog pháp thoại. Script resize/chuyển định dạng/tạo splash chỉ chứng minh xử lý kỹ thuật, không chứng minh nguồn ảnh đầu vào hoặc quyền tác giả.

Chưa thấy sổ nguồn tập trung đủ cho từng tài nguyên trong phạm vi rà soát. Không kết luận những tài nguyên này đều lấy trái phép. Với nội dung do chủ app tự tạo hoặc được người giảng cho phép, lưu bằng chứng sẽ giải quyết phần lớn khoảng trống.

Riêng `BuddhistDailyArtCard.svelte:101` đã ghi tác giả Ngô Trung, link nguồn Wikimedia, CC BY 3.0 và việc thu nhỏ. Đây là điểm tích cực; vẫn cần đối chiếu đúng ảnh/phiên bản và thông tin nguồn.

### 6. Thông báo thư viện bên thứ ba: cần hoàn thiện

Font Be Vietnam Pro có README nguồn và OFL 1.1, và license font có trong APK được kiểm tra. PDF.js và cmaps cũng có LICENSE trong APK. Chưa xác nhận đầy đủ mọi notice bắt buộc của toàn bộ thư viện runtime.

Lucide có điều kiện ISC; wrapper Simple Icons có MIT; file `tiptap-icon.svelte` khai báo port icon MIT từ upstream nhưng chú thích nguồn không tự thay thế toàn bộ notice cần giữ. Các logo thương hiệu còn cần xét hướng dẫn nhãn hiệu riêng khi dùng.

Lockfile cũng có các gói libvips/sharp mang LGPL. Chúng phục vụ xử lý ảnh theo các script đã đọc; chưa có bằng chứng chúng được đóng gói vào app, nên không coi sự xuất hiện trong lockfile là vi phạm hoặc nghĩa vụ mở mã toàn app.

## Hướng xử lý đề xuất

1. Trước bản phát hành kế tiếp: xác nhận quyền bốn sách hạn chế, sách nói tương ứng và bản Anh; xử lý CKEditor; kiểm tra cả APK/AAB và dữ liệu tải bổ sung; sửa tuyên bố không đúng thực tế.
2. Lập sổ quyền cho từng sách/ảnh/âm thanh/video: ID, tác giả, dịch giả/người biểu diễn, nguồn, chủ quyền, điều khoản, bằng chứng, quyền online/offline/dịch/chỉnh sửa, yêu cầu ghi công và thời hạn. Trạng thái gồm đã có phép, tự sở hữu, hết bảo hộ có căn cứ, hoặc chờ xác minh.
3. Với kinh sách Phật pháp: rà từng bản dịch/ấn bản và xin xác nhận từ đơn vị phát hành/đạo tràng nếu chưa rõ; không cần loại bỏ toàn bộ kinh sách chỉ vì chưa có license phần mềm.
4. Tạo THIRD_PARTY_NOTICES và mục Giấy phép trong app, đưa kèm giấy phép bắt buộc trong gói phát hành. Kiểm kê riêng dependency native bằng dependency report của Gradle và dữ liệu CocoaPods nếu phát hành iOS.
5. Dùng danh mục quyền làm nguồn quyết định xuất bản và đóng gói. Kiểm tra từ khóa hiện có trong scripts/audit-copyright.mjs chỉ là công cụ tìm ứng viên; không thể chứng nhận sạch bản quyền.

## Nguồn đối chiếu

- CKEditor: https://ckeditor.com/docs/ckeditor5/latest/getting-started/licensing/license-and-legal.html — đối chiếu thêm LICENSE.md của đúng gói 41.4.2 cài tại máy.
- WIPO FAQ: https://www.wipo.int/en/web/copyright/faq-copyright — quyền sử dụng và ngoại lệ phụ thuộc giấy phép/pháp luật áp dụng; phi lợi nhuận không tự tạo giấy phép.
- WIPO, Understanding Copyright and Related Rights: https://www.wipo.int/edocs/pubdocs/en/wipo_pub_909_2016.pdf — bản dịch và quyền đối với tác phẩm gốc.
- Tiptap UI: https://tiptap.dev/docs/ui-components/getting-started/overview — phân biệt component mã mở và tính năng trả phí.
- Văn bản hợp nhất Luật Sở hữu trí tuệ: https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/9/155-vbhn-vpqh.pdf — nguồn tham khảo pháp luật; báo cáo này chưa đưa ra kết luận pháp lý áp dụng cho từng tác phẩm.

Đây là rà soát kỹ thuật và hồ sơ quyền hiện có trong dự án, không phải chứng nhận pháp lý hoặc xác minh toàn bộ quyền của các bên ngoài repository.
