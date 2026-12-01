# Kế hoạch Chuẩn Hóa & Cải Tiến Giao Diện Toàn Diện (Đồng Đều, Hài Hòa & Khắc Phục Dark Mode)

> **Ngày cập nhật:** 06/11/2026 (Giờ Việt Nam)
> **Nền tảng mục tiêu:** Web, Android, iOS (Capacitor 7)
> **Quy chuẩn nguồn:** `getdesign.md`, `tokens.css`, `AGENTS.md` (Rule 0, 3b, 4, 4.8, 12), `docs/capacitor-widget-research.md`
> **Tiêu chí tối thượng:** Đồng đều, hài hòa và bảo toàn contract, dữ liệu, luồng cũ bằng baseline và kiểm tra theo rủi ro; không cam kết tuyệt đối không có lỗi.

> **Phạm vi hiện hành:** Giữ bố cục cũ theo quyết định người dùng; xem mục9 để biết trạng thái từng đợt. Các ý tưởng header/chips/sheet/widget và control mới trong phần lộ trình ban đầu không còn là đầu việc chờ triển khai.

---

> [!IMPORTANT]
> ### NGUYÊN TẮC BẤT DI BẤT DỊCH TRONG TOÀN BỘ KẾ HOẠCH
> 1. **BẢO TOÀN TÍNH ỔN ĐỊNH & HOẠT ĐỘNG BÌNH THƯỜNG CỦA MỌI CHỨC NĂNG:**
>    - Mọi cải tiến giao diện **TUYỆT ĐỐI KHÔNG ĐƯỢC LÀM MẤT TÍNH ỔN ĐỊNH** hoặc ảnh hưởng đến hoạt động bình thường của các chức năng hiện có trên app (đọc sách, bookmark, lưu tiến độ offline, trích dẫn câu kệ, phát audio nền, đếm hạt/gõ mõ, chép kinh/danh hiệu, sám hối, lịch nhắc nhở và deep link).
>    - Giữ nguyên toàn bộ contracts, API endpoints, logic lưu trữ (`storage`), và cơ chế đồng bộ nền.
> 2. **LÀM ĐÂU KIỂM TRA ĐÓ — CÓ LỖI FIX NGAY TẠI CHỖ (Fix on the spot):**
>    - Sau khi hoàn thành **từng phần giao diện nhỏ**, bắt buộc phải chạy lệnh kiểm tra thực tế ngay lập tức trong terminal (`npm run check`, unit/component tests liên quan).
>    - Nếu phát hiện lỗi cú pháp, type error, warning mới hoặc sai lệch hành vi do thay đổi: **PHẢI DỪNG LẠI TÌM NGUYÊN NHÂN GỐC VÀ SỬA NGAY LẬP TỨC**. Tuyệt đối không để dồn lỗi sang phần sau.
>    - Sau mỗi phần sửa code hoàn tất, chạy `npm run build:mobile` để đồng bộ native Android & iOS theo AGENTS.md mục 5. Lượt chỉ cập nhật tài liệu không cần build/sync.
> 3. **DUYỆT VÀ XÁC MINH TRƯỚC TRIỂN KHAI:** Lập baseline và ngân sách API/D1; thay đổi UX cần mockup mobile/desktop cùng các trạng thái và xác nhận rõ trước code theo mục 3b. Duyệt kế hoạch chưa phải duyệt UI. Warning/lỗi ngoài phạm vi phải đối chiếu baseline và ghi riêng, không tự sửa lan.

---

## 1. Khung Tiêu Chuẩn Đồng Bộ Toàn Ứng Dụng (Consistency Framework)

Toàn bộ ứng dụng và các bề mặt mở rộng (App Widgets) tham khảo **6 Quy Chuẩn Đồng Bộ** dưới đây. Các mô tả hiện trạng ngoài Chép kinh còn cần baseline/runtime xác nhận; không coi là kết luận audit toàn app. Khi có khác biệt, kết quả rà bổ sung tại mục 5–6 được ưu tiên:

| Thành phần | Hiện trạng thiếu đồng bộ | Quy chuẩn đồng bộ mới |
|---|---|---|
| **Chế độ Tối (Dark Mode)** | Reader (`em`), PracticeSession (`h1-h3`) và Tiếp tục đọc có rủi ro màu tối. Ghost Chép kinh nằm trên giấy sáng nhưng quá nhạt, đường kẻ bị ảnh hưởng theme app. | Ghép màu chữ/nền theo bề mặt thực, đo sau opacity; không đổi mọi chữ thành sáng theo theme app. Chữ thường mục tiêu ít nhất 4.5:1; giấy/ghost theo mục 5. |
| **Header Trang (Hero Header)** | Pháp Thoại có Eyebrow + Deco icon; Kinh Sách chỉ có dòng chữ đơn lẻ; Tu Tập bắt đầu ngay bằng danh mục. | **Header 3 tầng cho trang khám phá khi phù hợp**, không áp máy móc vào màn đọc/công cụ: Eyebrow nhỏ thanh mảnh -> Tiêu đề trang trọng có điểm nhấn -> Mô tả an lạc ngắn gọn. |
| **Thanh Tìm Kiếm & Bộ Lọc** | Kinh Sách giấu bộ lọc trong dropdown thẻ select; Pháp thoại dùng nút chữ dài; các nút xóa từ khóa `✕` khác nhau. | **Chuẩn hóa Toolbar**: Ô tìm kiếm bo tròn kèm nút xóa ✕ chuẩn -> Nút Top 10 đồng bộ -> Dải **Filter Chips** cuộn ngang 1-chạm đồng phong cách. |
| **Hộp Thoại Phụ (Modals/Drawers)** | Kinh Sách dùng `<details>` đẩy trang; Pháp Bảo dùng Modal giữa màn hình; Tu Tập & PDF dùng Bottom Sheet. | **Dialog responsive**: duyệt bottom sheet mobile và bố cục phù hợp desktop, giữ owner focus/Back/scroll lock; kính/motion theo token, có fallback và reduced motion. |
| **Thông Báo Rỗng (Empty States)** | Pháp Thoại & Tu Tập có nút bấm *"Xóa từ khóa / Đặt lại"*; Kinh Sách không có nút nào, người dùng bị kẹt. | **Chuẩn hóa Empty State**: Biểu tượng minh họa trang nhã + Lời thông báo an ủi + **Nút CTA "Đặt lại bộ lọc / Xem tất cả"** 1-chạm. |
| **Widget Màn Hình Chính (Native)** | Số ngày âm quá to (80sp) lấn át ngày chay/vía; Widget Tu Tập thiếu tiến độ thực; Widget Audio trống trải. | **Chuẩn hóa Widget**: Bố cục cân đối, ưu tiên thông tin Trai giới/Ngày vía nổi bật; phản chiếu dữ liệu thực; đúng tone màu sa-frăng và nền kem/than. |

---

## 2. Chi Tiết Lộ Trình Triển Khai Theo Từng Đợt (Kèm Ràng Buộc Kiểm Tra Cuốn Chiếu)

---

### 🔴 ĐỢT 0: Khắc Phục Triệt Để Lỗi Màu Chữ Khó Nhìn Trong Dark Mode (Ưu Tiên Cấp Bách)

> **Mục tiêu:** Giải quyết dứt điểm phản ánh của người dùng về việc một số chữ trong giao diện đọc sách, tu tập bị tối màu/khó nhìn khi bật chế độ tối (`data-theme="dark"` hoặc `data-bg="dark"`).

#### Các điểm lỗi gốc rễ và giải pháp sửa tối giản (Root Cause & Fixes):

1. **Trình đọc sách (`src/lib/components/library/ReaderBoundary.svelte`):**
   - *Nguyên nhân:* Dòng 1885 định nghĩa:
     ```css
     :global([data-theme='dark']) .reader-content :global(em),
     :global(.bg-dark) .reader-content :global(em),
     .reader-modal.bg-dark .reader-content :global(em) {
       color: var(--gold-light, #fbbf24) !important;
     }
     ```
     Trong chế độ tối, `--gold-light` được định nghĩa là màu nền nâu đen `#221c13` / `#2a2318`. Do biến tồn tại nên fallback `#fbbf24` bị bỏ qua, khiến toàn bộ chữ in nghiêng `<em>` (chú thích, trích dẫn kinh điển, số lần tụng niệm trong ngoặc đơn) biến thành màu đen kịt trên nền tối `#15120d` (gần như tàng hình).
   - *Bản sửa đã triển khai:* Dùng mực của nền giấy đang chọn, tránh dùng token nền làm màu chữ:
     ```css
     color: var(--text) !important;
     ```

2. **Màn hình thời khóa Tu tập (`src/lib/components/practice/reader/PracticeSession.svelte`):**
   - *Nguyên nhân:* Dòng 195 hardcode màu tiêu đề đoạn kinh/bài chú:
     ```css
     .ttp-content :global(h1), .ttp-content :global(h2), .ttp-content :global(h3) {
       margin: 1.1em 0 .4em !important;
       color: #6b4c2a;
       font-size: clamp(16px, 3vw, 20px);
     }
     ```
     Khi chọn nền tối (`data-bg='dark'`), tiêu đề không được override mà vẫn giữ nguyên màu nâu sẫm `#6b4c2a` trên nền `#15120d`, độ tương phản < 2:1.
   - *Bản sửa:* Bổ sung override chuẩn xác cho `data-bg='dark'`:
     ```css
     .tt-practice[data-bg='dark'] .ttp-content :global(h1),
     .tt-practice[data-bg='dark'] .ttp-content :global(h2),
     .tt-practice[data-bg='dark'] .ttp-content :global(h3) {
       color: var(--gold, #d4a84b) !important;
     }
     .tt-practice[data-bg='dark'] .ttp-content :global(em) {
       color: var(--gold2, #e8bc6a);
     }
     ```

3. **Chữ mờ Chép kinh — chẩn đoán cập nhật sau rà runtime:**
   - Owner: `src/lib/components/RichCopyEditor.svelte`, `src/routes/tu-tap/chep-kinh/+page.svelte`, `src/lib/browser/copying-layout.ts`, `src/lib/styles/tokens.css`.
   - Giấy trắng/kem/xám vẫn sáng khi app tối; mực là `#1c1a15`, ghost opacity `.28`. Tương phản tính từ màu runtime lần lượt khoảng **1.84:1 / 1.82:1 / 1.81:1**; đây là phép tính màu tổng hợp, không phải đo pixel thiết bị.
   - Đường kẻ dùng `--border` của theme app: runtime tối là `rgb(58,50,38)`, sáng là `rgb(221,216,204)`. Trên giấy sáng, theme tối khiến đường kẻ nổi hơn chữ mẫu.
   - **Bỏ phương án đổi `--copy-paper-ink` thành trắng trong dark root.** Giữ giấy sáng/mực đậm; thử chữ mẫu rõ hơn và đường kẻ theo giấy, độc lập theme app. Giá trị cuối cần xem trước và duyệt; không tự thêm màu ngoài hệ thống.
   - Không đổi font, line-height, padding, scrollbar, renderer hoặc cách tính trang chỉ để tăng độ rõ; giữ lớp đường kẻ dưới ghost, ghost dưới chữ gõ và ẩn đúng phần ghost đã gõ.
   - **Chép danh hiệu là luồng riêng:** `src/lib/components/practice/name-copying/NameCopying.svelte` dùng `input::placeholder` với `--muted`, không dùng RichCopyEditor. Rà riêng placeholder/nền input; chưa kết luận cùng lỗi ghost. Xem mục 5.

4. **Kiểm tra cặp màu thẻ Tu tập và lịch trước khi đổi token:**
   - Source `practice-theme.css` có nhiều thẻ nền pastel sáng; `BuddhistDailyArtCard.svelte` giữ nền lịch sáng ngay trong app tối. Chưa có override dark không tự chứng minh màu mực sai.
   - **Hủy đề xuất đổi hàng loạt các biến mực này sang trắng.** Đo trên bề mặt cụ thể, gồm đầu/cuối gradient và chữ phụ. Chỉ sửa cặp đã xác nhận lỗi; giữ cặp nền sáng/mực đậm còn phù hợp. Không áp bảng màu mới ngoài bản duyệt.

5. **Dòng thông báo trạng thái Tiếp tục đọc (`ContinueReadingShelf.svelte` & `PracticeContinueReadingShelf.svelte`):**
   - *Nguyên nhân:* Dòng thông báo trạng thái `.continue-notice` và `.tt-continue-notice` bị hardcoded `color: #76540d;` (nâu tối), chìm đen hoàn toàn trên nền modal tối.
   - *Bản sửa đã triển khai:* Dùng `color: var(--text2);` theo theme ở cả hai kệ đọc tiếp, không dùng muted cho thông báo cần đọc rõ.

- **Ràng buộc an toàn & Chống hồi quy:**
  * Giữ nguyên 100% logic chế độ đọc sáng (`data-bg='cream'`, `data-bg='white'`) và các thuật toán tính layout chữ chép kinh.
- **Kiểm tra ngay lập tức:**
  * Chạy `npm run test:unit tests/unit/reader/`.
  * Chạy `npm run test:unit tests/unit/practice/`.
  * Chạy `npm run check`.
  * Xác nhận không có lỗi -> Chạy `npm run build:mobile` để sync native.

---

### 🔴 ĐỢT 1: Cải Tiến Cốt Lõi Màn Hình Kho Kinh Sách (`/kinh-sach`)

> **Mục tiêu:** Tạo trải nghiệm khám phá sách thông suốt, đồng bộ với Pháp Thoại và Tu Tập.

#### Nội dung triển khai:
1. **Nâng cấp Header Trang 3 tầng:**
   - Eyebrow: `KHO KINH ĐIỂN & SÁCH KHUYẾN THIỆN`
   - Tiêu đề chính: `Kho Kinh Sách`
   - Lời tựa an lạc: `Tuyển tập kinh điển, truyện nhân quả và sách đạo mở rộng thiện căn.`
   - Biểu tượng trang trí thanh thoát: `📖`
2. **Dải Filter Chips cuộn ngang 1-chạm:**
   - Thay thế dropdown `select` cũ bằng dải chips cuộn ngang:
     `[ ✨ Tất cả (12) ]  [ 📚 Sách khuyến thiện (5) ]  [ ⚖️ Chuyện nhân quả (4) ]  [ 🌿 Khác (3) ]`
3. **Thư viện cá nhân dạng Bottom Sheet trượt mượt mà:**
   - Chuyển phần "Thư viện của bạn" từ `<details>` thô ráp sang nút bấm tinh tế `[ 🔖 Thư viện của bạn (2) ]`.
   - Khi bấm, Bottom Sheet mở từ dưới lên với hiệu ứng làm mờ kính `backdrop-filter: blur(12px)`.
4. **Nút "Đặt lại bộ lọc" trong Empty State:**
   - Khi tìm kiếm không có kết quả, hiển thị nút `[ 🔄 Xem tất cả sách ]` 1-chạm.

- **Ràng buộc an toàn & Chống hồi quy:**
  * Giữ nguyên 100% logic mở bài viết (`openArticle`), phân trang, đọc dở (`ContinueReadingShelf`), xóa lịch sử đọc, và trình đọc toàn màn hình `ReaderBoundary`.
  * Không làm mất hoặc gián đoạn các query TanStack Query `articlesQuery`.
- **Kiểm tra ngay lập tức:**
  * Chạy `npm run test:unit tests/component/phap-bao/phap-bao-components.test.ts`.
  * Chạy `npm run check`.
  * Nếu có lỗi -> **Fix ngay tại chỗ** -> Chạy `npm run build:mobile`.

---

### 🔴 ĐỢT 2: Đồng Bộ Pháp Thoại & Không Gian Tu Tập (`/phap-thoai`, `/tu-tap`)

> **Mục tiêu:** Tinh gọn thao tác trên điện thoại nhỏ, tránh che khuất bởi trình phát âm thanh và tối ưu không gian chép kinh.

#### Nội dung triển khai:
1. **Rút gọn nút Bộ lọc Pháp Thoại:**
   - Rút gọn nút *"Tìm kiếm và bộ lọc"* thành icon phễu `[ ⚙ Bộ lọc ]` (có chấm báo số lượng lọc đang áp dụng).
   - Mở rộng chiều ngang cho ô tìm kiếm giúp nhập liệu thoải mái hơn.
2. **Chống che khuất bởi Mini Audio Player:**
   - Tự động cộng khoảng đệm an toàn (`padding-bottom: calc(...)`) cho danh sách khi thanh phát audio mini đang hoạt động, đảm bảo bài giảng cuối cùng không bị che lấp.
3. **Hoàn thiện chế độ gõ hiện có trong Chép kinh:**
   - Đã có `visualViewport`, `keyboard-open`, thu gọn nội dung và theo caret. Chỉ sửa khoảng thiếu tái hiện được; không tạo chế độ/lifecycle/listener song song. Giữ đủ chỗ gõ và vùng chạm 44px khi bàn phím mở, xoay ngang, chữ lớn.
   - Dọn sạch selector CSS thừa `.back`, `button.back`.
4. **Làm mượt hiệu ứng Thời khóa đề xuất (`PracticeRecommendations`):**
   - Sử dụng CSS transitions trượt êm ái khi thu gọn hoặc mở rộng thời khóa tu tập.

- **Ràng buộc an toàn & Chống hồi quy:**
  * Giữ nguyên 100% luồng phát audio nền (Capacitor/Web Audio), trình phát mini nổi, tua audio, hẹn giờ tắt và đồng bộ tiến độ.
  * Trong Chép Kinh: Giữ nguyên 100% logic tự động lưu (`workspace.flushLocal`), chuyển câu, đếm biến hoàn thành và phông chữ chép kinh.
- **Kiểm tra ngay lập tức:**
  * Chạy unit tests audio và copying.
  * Chạy `npm run check`.
  * Nếu có lỗi -> **Fix ngay tại chỗ** -> Chạy `npm run build:mobile`.

---

### 🔴 ĐỢT 3: Tối Ưu Giao Diện Widget Màn Hình Chính (Android RemoteViews & iOS WidgetKit)

> **Mục tiêu:** Đưa thông tin thiết yếu nhất lên màn hình chính điện thoại, trực quan, tôn nghiêm và đúng tone màu Tu Tâm.

#### Nội dung triển khai (Tuân thủ nghiêm ngặt AGENTS.md mục 4.8):
- Các con số/cỡ chữ dưới đây là ý tưởng chờ duyệt, không phải dữ liệu/kích thước đã nghiệm thu. Phải duyệt **Small/Medium/Large**, sáng/tối, có/thiếu/dữ liệu cũ. Android xét kích thước launcher thực; iOS xét family và availability.
- `buildPracticeWidgetSnapshot()` trong `src/lib/browser/practice-widget.ts` hiện để tiến độ từng công cụ `null`: dữ liệu tổng không đồng nghĩa công phu hôm nay. Chỉ hiển thị số danh hiệu/biến khi xác định đúng nguồn ngày/timezone/principal. Nếu cần đổi DTO/service thì tách phụ thuộc và trình duyệt; chưa có dữ liệu dùng lối vào hữu ích, không tạo số 0 hay số minh họa.
- Large cần bố cục riêng, tận dụng implementation hiện có; không kéo giãn Medium. Điều khiển audio giữ owner native và fallback mở app. Kiểm tra process death, qua ngày, nhiều instance, đổi tài khoản, cold/warm deep link; HTTP phát media/mở app hạch toán riêng.
1. **Widget Lịch Phật Giáo (`BuddhistCalendarWidget`):**
   - *Cỡ Nhỏ (Small - 2×2):* Giảm số ngày âm về cỡ cân đối (~48-52sp), font serif trang trọng; đưa **Huy hiệu Trai giới / Ngày Vía** (Ví dụ: `🪷 NGÀY RẰM • THẬP TRAI`) lên vị trí nổi bật có viền vàng sen dịu mắt; ngày dương ở góc trên rõ ràng.
   - *Cỡ Vừa (Medium - 4×2):* Bố cục 2 cột cân đối: Lịch âm dương bên trái; Chi tiết Ngày Vía, Trai kỳ, Thọ Khang Bảo Giám và đếm ngược sự kiện bên phải. Tăng font phụ lên 12sp để người lớn tuổi đọc rõ.
2. **Widget Tu Tập Hằng Ngày (`PracticeWidget`):**
   - *Cỡ Nhỏ (Small - 2×2):* Hiển thị số công phu thực tế hôm nay (ví dụ: `1.080` danh hiệu Phật, hoặc `3` biến kinh) kèm hoa sen nở và chuỗi ngày tinh tấn `🔥 7 ngày`. Nếu chưa tu tập: hiện lời nhắc nhẹ nhàng kèm nút vào 1-chạm `[ 📿 Lần chuỗi niệm Phật ]`.
   - *Cỡ Vừa (Medium - 4×2):* Tóm tắt tiến độ công phu các mục bên trái; 4 phím tắt công phu (Niệm Phật, Trì chú, Chép kinh, Sám hối) bên phải dạng thẻ nổi thanh lịch viền sa-frăng `--gold`.
3. **Widget Pháp Thoại Audio (`DharmaAudioWidget`):**
   - *Cỡ Nhỏ (Small - 2×2):* Tên bài giảng, giảng sư, thanh tiến độ thực và nút Play/Pause sắc nét.
   - *Cỡ Vừa (Medium - 4×2):* Bìa album bo tròn 14px, tên bài pháp, giảng sư, thanh thời gian `12:35 / 45:00` và cụm điều khiển chuẩn (Tua lùi 15s, Play/Pause, Tua tới 15s).

- **Ràng buộc an toàn & Chống hồi quy:**
  * Giữ nguyên cơ chế snapshot native, lifecycle barrier, và hợp đồng deep link (`vn.quangtu.tutam://...`).
  * Tuyệt đối không thêm request mạng hay query D1 (Rule 4.8: tăng 0 HTTP, 0 D1).
- **Kiểm tra ngay lập tức:**
  * Chạy các test layout native widget (`PracticeWidgetSizingTest.java`, `BuddhistCalendarWidgetSelectionTest.java`, v.v.).
  * Chạy `npm run check`.
  * Nếu phát hiện lỗi co ép hay sai lệch kích thước -> **Fix ngay tại chỗ** -> Chạy `npm run build:mobile`.

---

### 🔴 ĐỢT 4: Hoàn Thiện Đồng Bộ Header 3 Tầng & Cài Đặt Cá Nhân

> **Mục tiêu:** Tạo nên sự nhất quán tuyệt đối về nhận diện hình ảnh và hoàn thiện các chi tiết vi mô (micro-interactions).

#### Nội dung triển khai:
1. **Thống nhất Page Header 3 tầng:** Đồng bộ typography/khoảng cách ở các trang chính theo bản duyệt; số tầng header tùy nhiệm vụ màn hình, không ép mọi trang có cùng chiều cao.
2. **Hiệu ứng xoay mượt cho `SettingsSection`:** Thay ký tự text thô `›` bằng icon SVG mũi tên `ChevronRight`, xoay 90 độ mượt mà khi mở rộng phần cài đặt.
3. **Dọn dẹp mã CSS mồ côi:** Loại bỏ các class `.cn-install-stat-*` và selector không còn dùng để tối ưu hóa bundle.

- **Ràng buộc an toàn & Chống hồi quy:**
  * Giữ nguyên 100% logic cài đặt đọc (cỡ chữ, font chữ, màu giấy), cài đặt theme, và luồng đăng nhập/đăng xuất tài khoản.
- **Kiểm tra ngay lập tức & Nghiệm thu toàn diện:**
  * Chạy `npm run check`.
  * Chạy core gate `npm test` (đã gồm check/build); `npm run test:unit` chỉ là một phần, không đại diện toàn bộ core gate.
  * Chạy `npm run build:mobile` lần cuối.

---

## 3. Quy Trình Kiểm Thử Cuốn Chiếu & Kế Hoạch Rollback An Toàn

```mermaid
flowchart TD
    A[Bắt đầu đợt: baseline và ngân sách] --> P[Mockup và duyệt UX khi đổi trải nghiệm]
    P --> B[Sửa tối thiểu theo bản duyệt]
    B --> C[Chạy Kiểm Tra Ngay: npm run check + test:unit]
    C -->|Có Lỗi| D[DỪNG LẠI: Điều tra Root Cause & Sửa Ngay]
    D --> C
    C -->|Đạt kiểm tra liên quan| K[Core gate npm test]
    K -->|Đạt| E[Chạy npm run build:mobile]
    E --> F[Đồng bộ Web vào android/ và ios/ assets]
    F --> G[Xác minh trên Thiết bị / Màn hình Thật]
    G -->|Đạt chuẩn| H[Chuyển sang Đợt Tiếp Theo]
```

### Kế hoạch Rollback An Toàn:
- Ghi baseline/diff từng đợt, giữ WIP của người dùng và phiên khác. Không tự commit/push trong lượt rà soát.
- Hoàn tác có chọn lọc đúng patch của nhiệm vụ; nếu đã commit thì revert có kiểm tra xung đột. Không dùng `git checkout` rộng/reset ghi đè WIP. Rollback code không tự phục hồi dữ liệu; kiểm tra gate và sync native sau hoàn tác code.

---

## 4. Tiêu Chuẩn Nghiệm Thu & Đánh Giá Cuối Cùng

Một đợt chỉ được coi là hoàn tất khi thỏa mãn đầy đủ 5 điều kiện:
1. Gate liên quan và core gate `npm test` đạt; E2E/native theo rủi ro. Không lặp check/build khi core đã đạt và không có thay đổi mới.
2. `npm run check`: 0 lỗi typecheck/compiler từ SvelteKit và TypeScript.
3. Kiểm tra cặp màu thực sau opacity, theme app × nền đọc/chép riêng; chữ thường mục tiêu ít nhất 4.5:1. Chữ mờ và đường kẻ áp mục 5; không kết luận đạt từ tên token.
4. Kiểm tra 360–375px và desktop, chữ lớn, Việt/Anh, reduced motion, focus/Back và loading/empty/error/offline. Ghi phạm vi, giới hạn; resize trình duyệt không thay kiểm chứng bàn phím native.
5. `npm run build:mobile`: Biên dịch tĩnh thành công và tự động đồng bộ đầy đủ vào thư mục native `android/app/src/main/assets/public/` và `ios/App/App/public/`.

---

## 5. Bổ sung sau rà soát Chép kinh ngày 06/11/2026

**Trạng thái cập nhật:** người dùng đã duyệt bản xem trước Chép kinh (ghost 62%, đường kẻ theo giấy) và xác nhận Bookerly mặc định. Đã sửa hai owner CSS/token; core gate và build:mobile/sync Android+iOS đạt. Đã xem bundle vừa sync ở desktop/375px sáng+tối, giữ Bookerly; chưa xác minh trên thiết bị native thật. Các mục khác vẫn là đề xuất chờ duyệt UI tương ứng. Nhật ký bằng chứng: `docs/session-logs/2026-11-06_10-58-07_copying-ghost-audit.txt`. Runtime `:4173` của main ở lượt trước không dùng làm bằng chứng cho mobile.

### 5.1. Ưu tiên sửa và phạm vi cần giữ

| Mức | Phát hiện / hành động | Bằng chứng và giới hạn |
|---|---|---|
| P0 | Tăng độ rõ chữ mẫu, giữ phân biệt chữ đã gõ; thử phương án đạt ít nhất 4.5:1 sau opacity trên từng giấy và trình duyệt trước khi chốt | Ghost opacity `.28`, tương phản tính 1.81–1.84:1. Không chốt opacity mới bằng suy đoán; xem rõ nét mảnh/dấu tiếng Việt |
| P0 | Đường kẻ dùng màu phù hợp giấy, không kế thừa viền tối của app | Cùng giấy sáng nhưng đường kẻ đổi từ `rgb(221,216,204)` sang `rgb(58,50,38)` theo theme. Ưu tiên chữ hơn đường kẻ, không bỏ kẻ/đổi spacing chưa duyệt |
| P1 | Giữ khớp chữ mẫu/chữ gõ khi đổi font, cỡ chữ, dòng, chiều rộng và cuộn | Đã quan sát Bookerly 20px, prefix `LỜI`, 375px và desktop; chưa đủ 5 font, IME/WebKit/thiết bị thật |
| P1 | Bật/tắt ghost, mở lại kinh mẫu, chia trang/cuộn liên tục giữ draft, selection, tiến độ và tự lưu | Dùng `toggleGhostMode`, `ghostRuns`, `editingContext`, renderer hiện có. Hành vi gõ tiến theo canonical đang có phải giữ, không tự đổi thành cơ chế sửa chính tả trong đợt giao diện |
| P1 | Giữ chiều cao gõ, safe area, vùng chạm, caret khi bàn phím mở | Đã xem 375×430 nhưng không mô phỏng touch/IME thật. CSS cuối file override 44px; rút lại kết luận vùng chạm 28–36px từ các khai báo phía trước. Đo bounds thực trước khi sửa |
| P1 | Kiểm tra riêng placeholder Chép danh hiệu, chữ phụ trên giấy và highlight đọc để chép | Chép danh hiệu dùng `input::placeholder`, không dùng ghost. Kiểm tra nền thực, disabled/focus; chưa có kết luận runtime đủ phạm vi |
| P2 | Dọn `.back`/`button.back` compiler báo unused trong đúng owner | Không dọn toàn repo; cảnh báo không chứng minh lỗi hành vi |

Không thêm thanh chỉnh độ mờ, chế độ giấy tối, font hoặc cấu hình mới nếu chưa được yêu cầu. Tái dùng token phù hợp; nếu thiếu token ngữ nghĩa cho ghost/đường kẻ giấy, trình rõ giá trị/ánh xạ trong bản duyệt và chỉ định nghĩa tại `tokens.css`. Mọi thay đổi giấy/mực phải giữ cặp tương phản của cả ba màu giấy.

### 5.2. Ma trận xác minh trước nghiệm thu

- App sáng/tối × giấy trắng/kem/xám × ghost bật/tắt, cùng nội dung và viewport để so sánh. Lượt rà đã xem ba giấy ở app tối và giấy xám ở app sáng, chưa hoàn tất toàn ma trận.
- 360/375px và desktop, dọc/ngang, cỡ chữ 14–40px và 5 font có sẵn; đợi font tải xong. Đo màu/opacity, tràn ngang, padding/line-height và sai lệch glyph; không chỉ kiểm tra phần tử tồn tại.
- Bản rỗng, prefix đúng, draft sai/khác canonical, sửa giữa câu, chọn/xóa, undo/redo, xuống dòng, đoạn dài/cuộn cuối. Đổi font/cỡ chữ không đổi dữ liệu đã lưu.
- IME tiếng Việt, NFC/NFD, composing khi bật/tắt ghost, mất focus, nền/quay lại, bàn phím thật Android/iOS. Không coi jsdom/viewport thấp là native pass.
- Giữ định dạng kệ/văn xuôi, tiêu đề và chỉ dẫn trong ngoặc theo quy tắc nội dung; ghi khác biệt theo owner, không tự thay kinh văn hoặc thuật toán hoàn thành trong đợt đổi màu.
- Local/offline, reload, chuyển đoạn/phẩm, chia trang, hoàn thành, đổi principal. Đổi ghost/giấy/font không phát sinh cloud save/request mới; chỉ gửi bản chép khi thao tác hiện có yêu cầu và được phép.

### 5.3. Dùng lại kiểm tra hiện có

- Unit `copying-ghost-format.test.ts`, `copying-typed-format.test.ts`, `copying-rich-text.test.ts` trong `tests/unit/practice/`: **27/27 pass** ở lượt rà.
- `tests/component/practice/copying-editor.browser.spec.ts`: **14 pass, 16 skipped** khi lọc sửa/xóa/undo/composition/ghost; đây là jsdom chọn lọc, không phải toàn suite browser pass.
- Dùng lại test geometry/font/wrap/scroll và lớp đường kẻ trong cùng suite; WebKit opt-in `COPYING_GEOMETRY_WEBKIT=1` **chưa chạy**. Geometry pass không chứng minh dễ đọc; khi sửa bổ sung kiểm tra màu sau opacity trên giấy/theme ở chỗ còn thiếu.
- E2E hiện có: `tests/e2e/copying-layout.spec.ts`, `copying-touch-targets.spec.ts`, `copying-preparation.spec.ts`, helper `runtime-helpers.ts`. Đã đọc, **chưa chạy trong lượt rà**; không tạo test trùng. Đã có test ghost tự thu mẫu, đổi font, z-index và khớp glyph.
- Sau sửa code chạy gate liên quan, `npm test`, `npm run build:mobile` tuần tự; ghi ảnh runtime, kết quả thật và phần native còn thiếu. Lượt chỉ cập nhật tài liệu không chạy build/sync.

## 6. Ngân sách dữ liệu và các khoảng rà soát còn thiếu

Bảng là **mục tiêu tăng thêm**, không phải số đo tổng hệ thống. Trước từng đợt code phải điền baseline UI → API → auth → service/repository → D1 theo AGENTS.md mục 5c; tách HTTP, lượt D1, SQL, rows và payload. Không suy rows quét từ số item trả về.

| Hành động | API trước → sau | SQL trước → sau | Rows đọc/ghi | Cache/invalidation | Bằng chứng |
|---|---|---|---|---|---|
| Đổi giấy/theme/ghost/font, mở tùy chọn | Chưa đo → giữ nguyên, tăng 0 | Chưa đo → tăng 0 | Tăng 0/0 theo thiết kế | Giữ local preference; không invalidate server state | Source; cần ghi request runtime khi code |
| Đổi header/toolbar/dialog | Chưa đo → tăng 0 | Chưa đo → tăng 0 | Tăng 0/0 theo thiết kế | Dùng root QueryClient/key/principal và dữ liệu hiện có | Không fetch thêm khi mount/mở modal |
| Hiển thị/resize/theme widget | Chưa đo → tăng 0 | Chưa đo → tăng 0 | Tăng 0/0 | Dedupe snapshot theo owner; không polling/fetch theo instance | Audio HTTP và mở deep link hạch toán riêng |
| Lưu bản chép/tải bản cloud/đổi tài khoản | Chưa đo → giữ contract | Chưa đo → chưa chốt | Chưa đo | Giữ principal, flush/invalidation đúng owner | Đo luồng liên quan trước code; không thêm tự lưu cloud |

Các bề mặt cần rà tiếp để kế hoạch bao phủ app; **chưa coi đã audit trực quan hoặc có lỗi xác nhận**:

- Trang chủ/lịch/nhắc nhở: qua ngày, thông báo/quyền bị từ chối, CTA và nội dung offline.
- Reader/PDF/trích dẫn: theme app × giấy riêng, highlight/selection, bookmark, resume, zoom, xuất ảnh; giữ annotation/progress contract. Các màu sửa gợi ý ở Đợt 0 cũng phải kiểm tra trên nền thực trước áp dụng.
- Pháp thoại/audio/video/tải xuống: mini-player không che item cuối, loading/lỗi/retry/offline và tiến độ tải; phân biệt cache/offline với streaming, dùng owner padding hiện có trước khi cộng thêm.
- Tiến độ/cộng đồng, Cá nhân/tài khoản/thông báo: khách/đăng nhập/hết phiên/đổi tài khoản; không lộ dữ liệu principal cũ. `SettingsSection` giữ nội dung mounted khi đóng để bảo toàn draft/lifecycle.
- Header ba tầng chỉ dùng nơi phù hợp như trang khám phá; màn đọc/công cụ ưu tiên nội dung. Bottom sheet phù hợp mobile, desktop duyệt bố cục riêng; giữ owner `modal-dialog.ts`, focus trap, Escape/Android Back, trả focus, scroll lock. Không áp một hình thức cho mọi bề mặt.
- Loading, empty do lọc, lỗi mạng, offline, thiếu quyền cần hành động phục hồi riêng. Việt/Anh, chữ lớn, keyboard focus, reduced motion phải nằm trong bản duyệt; không thêm animation/ảnh/font chỉ để trang trí.
- Widget Large có thiết kế riêng và đủ trạng thái. Thiếu dữ liệu dùng CTA hữu ích, không giả số/biểu đồ. Không coi build web/core hoặc sync asset là bằng chứng widget native đúng; ghi thiếu Xcode/thiết bị thật.

**Thứ tự đề xuất:** lỗi đọc chữ/đường kẻ giấy → thao tác/caret/bàn phím → nội dung bị player che và trạng thái phục hồi → header/toolbar → widget sau khi chốt nguồn dữ liệu. Không tự mở rộng thành tính năng mới hoặc sửa backend/dữ liệu dùng chung. Chỉ đóng gói APK/AAB/IPA khi được yêu cầu rõ.

## 7. Nâng iOS tối thiểu lên 15 — đầu việc đã được yêu cầu

- **Quyết định:** người dùng yêu cầu đưa nâng iOS tối thiểu lên **15.0** vào kế hoạch ngày 06/11/2026. Hiện mới lập kế hoạch, chưa thay cấu hình native. Không nâng major Capacitor hoặc plugin để thực hiện việc này.
- **Baseline source:** `ios/App/Podfile` đặt `platform :ios, '14.0'`; project/app/widget Debug và Release trong `ios/App/App.xcodeproj/project.pbxproj` đang có target 14.0. Target UI test riêng là 17.0 do API kiểm thử, không hạ về 15 máy móc. Podspec Capacitor 7 cài trong node_modules có minimum 14.0; không sửa dependency/generated Pods để đồng nhất con số.
- **Phân biệt chính sách và mức hỗ trợ:** Apple hiện công bố app upload target iOS 13 trở lên từ 09/09/2026, SDK iOS 26/Xcode 26 từ 28/04/2026. Trang submitting công bố từ **tháng 4/2027** cần SDK iOS 27 trở lên và target iOS 15 trở lên. SDK dùng build khác mức iOS tối thiểu chạy app; kiểm tra lại chính sách/toolchain vào ngày phát hành. Nguồn đối chiếu 06/11/2026: [Upcoming Requirements](https://developer.apple.com/news/upcoming-requirements/), [Submitting](https://developer.apple.com/app-store/submitting/).
- **Phạm vi khi triển khai:** đọc toàn bộ target/config và consumer/test liên quan, nâng Podfile và minimum app/widget Debug/Release lên 15.0; kiểm tra entitlements, availability/fallback và CocoaPods trên Mac. Giữ appId, signing, session/deep link/storage và snapshot widget. Không sửa tutam-main hoặc backend dùng chung.
- **Tương thích:** bản mới sẽ không cài/cập nhật trên iOS 14; không xóa dữ liệu của bản app đang cài. Các tính năng WidgetKit/AppIntent yêu cầu iOS cao hơn 15 vẫn giữ availability check và fallback; nâng minimum không cho phép bỏ tất cả guard.
- **Web và kiểm thử:** không tự nâng browser floor của web. `vite.config.ts` đang đặt Safari 14 là browser target dùng chung; chỉ sửa khi có lý do riêng, không đổi theo native minimum máy móc. Kiểm tra khởi động, đăng nhập/đăng xuất, đọc/chép kinh Bookerly, offline/persisted draft, audio nền, quyền/thông báo, deep link cold/warm và widget trên iOS 15 cùng iOS mới; chạy các gate web/mobile và sync hai nền tảng theo mục 5.
- **Nghiệm thu:** kiểm tra cấu hình nhất quán, CocoaPods resolve và build/launch simulator hoặc thiết bị iOS 15 trên Mac; ghi rõ chưa xác minh khi thiếu Xcode/iPhone. Không coi Windows build web/cap sync là native iOS build pass. Đóng gói IPA hoặc gửi App Store chỉ khi được yêu cầu riêng.
- **Ngân sách:** thay deployment target không thêm HTTP API, lượt D1, SQL, rows hay payload; cache/invalidation giữ owner hiện có. Hoàn tác có chọn lọc cấu hình của nhiệm vụ và sync lại, không đụng WIP/dữ liệu người dùng.

## 8. Rà bổ sung và thứ tự triển khai sau đó — 06/11/2026

Người dùng yêu cầu tạm gác Apple/quyền nội dung, rà lỗi app trước rồi triển khai kế hoạch. Apple Review và nâng minimum iOS 15 là đầu việc riêng; không tự gửi lại duyệt hoặc đổi cấu hình native trong lượt rà lỗi này.

### 8.1. Kết quả rà UI có bằng chứng

Bản xem là web bundle Android đã sync, chạy trong trình duyệt ở 375×812, app tối, khách. API bị chặn có chủ đích để xem trạng thái phục hồi; **không chứng minh catalog offline trên thiết bị native bị hỏng**. Nguồn: nhật ký `2026-11-06_12-23-23_additional-ui-audit.txt` trong `docs/session-logs/`.

| Ưu tiên | Phát hiện | Hướng xử lý trong kế hoạch |
|---|---|---|
| P1 | Nút Thử lại Kho sách cao 21.14px, Pháp thoại 22.39px | Nâng vùng chạm ít nhất 44×44px, giữ handler/refetch cũ; tăng 0 API/SQL ngoài thao tác retry hiện có |
| P1 | Pháp thoại hiển thị 0 album dù lỗi tải | Không diễn giải chưa tải được thành thư viện trống; chỉ hiện count khi có dữ liệu để tính. Không thêm lookup/badge request |
| P1 | Từ Cá nhân, Sách đang đọc dẫn tới `/kinh-sach`, nhưng Thư viện của bạn vẫn đóng | Chuẩn bị duyệt luồng mở đúng phần đọc dở bằng owner hiện có; không tạo kho progress hoặc endpoint mới |
| P2 | Tu tập đặt nhiều banner/hướng dẫn trước công cụ; tại trạng thái đo, Thiền định ở y≈1382px, Chép kinh y≈1785px | Duyệt bố cục ưu tiên tiếp tục hành trì/công cụ, giữ hướng dẫn dễ tìm. Không tự ẩn chức năng hoặc thêm header đẩy nội dung xuống |
| P2 | Trang chủ lời mời đăng nhập và khối giới thiệu chiếm nhiều chiều cao đầu màn | Duyệt cách trình bày gọn, vẫn giữ ý nghĩa và lối đăng nhập/Để sau. Không đổi thời hạn lưu lựa chọn nếu chưa duyệt hành vi |
| P2 | Cài đặt giao diện/cỡ chữ nằm sau nhiều khối nhắc nhở | Duyệt cách đưa người dùng tới đúng nhóm hoặc sắp nhóm dễ tìm; giữ SettingsSection mounted và draft. Không thêm ô tìm kiếm/cấu hình mới chỉ để giải quyết việc sắp xếp |

### 8.2. Baseline chức năng và nguyên tắc thực hiện

- Lượt E2E local-only với dữ liệu seed riêng: **54/54 pass**, gồm lỗi xóa tài khoản/đăng xuất, audio liên tục, offline với bridge mô phỏng, initial reader links, bản chép/runs/phân tách principal, lịch và dialog. Không thay native/plugin/device test hoặc production test.
- Lượt thử dùng web prebuilt sau mobile build không vào được client; đã dừng và chạy lại với web build mới. Không ghi timeout output lệch target thành lỗi app. Không chạy song song build/test/sync toàn dự án.
- Thực hiện trước lỗi chữ đọc/khả năng phục hồi đã xác nhận, giữ API/storage/logic cũ. Các thay đổi thứ bậc nội dung, header/chips/dialog/widget mới cần bản xem trước mobile/desktop và xác nhận theo mục 3b trước code.
- Mỗi nhóm sửa code: kiểm tra domain/E2E liên quan, core gate, sync Android/iOS theo mục 5; ghi kết quả thật vào nhật ký. Chưa có thiết bị adb kết nối, không có Xcode/iPhone trên máy hiện tại; giới hạn native phải ghi rõ.

### 8.3. Đã triển khai nhóm sửa lỗi đọc và phục hồi tải

- Đã sửa màu chữ nghiêng trong ReaderBoundary theo token chữ của nền giấy; PracticeSession giữ chữ nghiêng theo nội dung và tiêu đề vàng trên giấy tối. Giữ nguyên nội dung, renderer, font và lựa chọn nền hiện có.
- Thông báo ở hai kệ đọc tiếp dùng token text2 thay màu nâu cố định. Nút Thử lại Kho sách/Pháp thoại tối thiểu 44×44px. Pháp thoại không hiện 0 album khi tải lỗi và chưa có dữ liệu.
- Kiểm tra: npm test pass toàn bộ core gate; 5/5 E2E bổ sung pass về tương phản và phục hồi tải. Baseline chức năng 54/54 pass trước nhóm sửa. npm run build:mobile pass, đã sync Android và iOS; SHA-256 manifest và bootstrap cả hai pass. Windows thiếu CocoaPods/Xcode; chưa test thiết bị thật, chưa tạo APK/IPA hoặc phát hành.
- Ngân sách UI thuần túy: tăng 0 HTTP/API/D1/SQL/rows/payload; retry giữ thao tác và request hiện có. Không đổi API, storage, cache, principal, snapshot hay dữ liệu offline của người dùng.
- Bước tiếp: duyệt bản bố cục Kho Kinh Sách cụ thể (mobile/desktop, sáng/tối, có dữ liệu/trống/lỗi), sau đó mới code nhóm bố cục theo mục3b. Các phần UI còn lại và minimum iOS15 vẫn chưa triển khai. Không coi nhóm sửa lỗi này là hoàn thành toàn bộ kế hoạch.

### 8.4. Quyết định giữ bố cục cũ — 06/11/2026

- Người dùng yêu cầu giữ bố cục như bản cũ. Không triển khai phương án bố cục Kho Kinh Sách vừa trình; không chuyển thư viện cá nhân sang sheet/dialog hoặc sắp xếp header/chips theo bản xem trước đó.
- Các đề xuất thay đổi bố cục/thứ bậc nội dung ở các đợt trước chưa được áp dụng; tiếp tục giữ bố cục hiện tại. Chỉ thực hiện sửa lỗi và cải thiện độ rõ chữ/vùng thao tác trong bố cục cũ theo phạm vi đã chốt. Nếu cần thay đổi bố cục về sau, trình duyệt riêng.
- Giữ các sửa lỗi đã hoàn thành ở mục8.3 và sửa chữ mờ Chép kinh/Bookerly đã duyệt. Không hoàn tác các sửa lỗi này chỉ vì bỏ phương án bố cục mới. Minimum iOS15 vẫn là đầu việc riêng trong kế hoạch.

## 9. Triển khai phần còn lại theo quyết định giữ bố cục cũ — 06/11/2026

Yêu cầu mới: triển khai toàn bộ phần còn lại, đồng thời giữ quyết định mục8.4. Bảng này là phạm vi hiện hành, ưu tiên hơn các ý tưởng bố cục tại đợt1–4. Không coi các phương án đã bỏ là hạng mục chờ triển khai.

| Nhóm | Xử lý trong phạm vi hiện hành |
|---|---|
| Đợt0: chữ đọc/chép và thông báo | Đã sửa tại mục5 và8.3; tiếp tục kiểm tra hồi quy. Reader em thực tế dùng token chữ theo giấy, không dùng gold-light/gold2 làm màu chữ trên mọi nền; Practice em kế thừa mực giấy; thông báo dùng text2 |
| Đợt1: header/chips/thư viện bottom sheet/CTA mới | Bỏ phương án thiết kế mới theo yêu cầu giữ bản cũ; giữ header, dropdown, details, ô tìm và nút xóa hiện có. Không thêm bố cục hoặc control mới từ bản duyệt bị từ chối |
| Đợt2: mini player che danh sách | Đã sửa trong source: đo chiều cao bar/restore hiện có qua ResizeObserver có cleanup; shell dành đúng chỗ trên mọi route gồm Pháp thoại, không tạo player/state/audio owner thứ hai |
| Đợt2: Chép kinh/bàn phím | CSS cuối owner đã đảm bảo44px khi bàn phím mở; giữ nguyên, dùng lại E2E keyboard/touch/layout/font/draft. Xóa selector back/button.back đã xác nhận không còn markup sử dụng |
| Đợt2: Thời khóa đề xuất | Giữ modal/bố cục và hành vi đóng/mở cũ; thêm chuyển động xuất hiện bằng token hiện có, tắt khi reduced motion. Không thêm timer/lifecycle hoặc request |
| Đợt2: nút lọc và chiều ngang toolbar | Giữ bản cũ theo quyết định không đổi bố cục |
| Đợt3: native widget | Giữ toàn bộ bố cục/native owner/snapshot hiện có; các ý tưởng thiết kế Small/Medium/Large mới được bỏ khỏi phạm vi hiện hành, không thêm dữ liệu minh họa/progress hoặc control audio mới |
| Đợt4: settings | Giữ details và nội dung mounted, thay ký tự mũi tên bằng ChevronRight đã có, xoay bằng motion token và hỗ trợ reduced motion. Xóa đúng nhóm CSS cn-install-stat không còn markup; không sắp lại nhóm cài đặt hoặc header |
| Rà bổ sung: Sách đang đọc | Sửa link Cá nhân đến /kinh-sach#reading-library, mở details hiện có bằng page URL, giữ quyền đóng thủ công và trạng thái mặc định đóng khi vào Kho sách bình thường. Không thêm màn hình hoặc endpoint |
| iOS15 | Đã đổi Podfile và6cấu hình project/app/widget14.0 thành15.0. Giữ2cấu hình UItest17.0, các availability/fallback, plugin minimum và browser targetSafari14. Không đổi ID/signing/entitlements/dependency |

Ngân sách tăng thêm cho render, đổi theme, mở/đóng nhóm và điều hướng hash: **0HTTP API /0lượtD1 /0SQL /0rows_read /0rows_written /0payload**. Cache/invalidation giữ nguyên. Đây là phân tích source, không phải số đo tổng request của hệ thống; tải trang/catalog/media và retry hiện có vẫn theo contract cũ.

Trạng thái kiểm tra tại lúc ghi: check0lỗi/94warning12file (baseline104warning13file), core gate đang chạy; chưa ghi hoàn tất cho E2E/sync của nhóm này. Cần Xcode/CocoaPods và thiết bị iOS15 để nghiệm thu native; Windows sync không thay thế các bước đó. Apple Review/quyền nội dung vẫn tạm gác; không gửi duyệt/phát hành.

### 9.1. Kết quả bàn giao phần mã và đồng bộ

- **Đã triển khai các mục mã còn lại trong phạm vi giữ bố cục cũ tại mục9.** Bổ sung sửa placeholder Chép danh hiệu dùng text2/opacity1: baseline runtime sáng3.93:1 chưa đạt, test sau sửa đạt>=4.5:1 ở sáng/tối. Không đổi font/layout, cách gõ, bộ kiểm tra dấu hoặc storage. Mở thư viện dùng bind:open để giữ thao tác đóng/mở thủ công khi lọc; hash chỉ điều khiển khi đích URL thay đổi.
- **Core:** npm test với COPYING_GEOMETRY_WEBKIT=1 cuối cùng exit0; check0lỗi/94warning12file so với baseline104warning13file; unit2390pass1skip, component176pass bao gồm geometry Chromium/WebKit. Test geometry chỉ tăng timeout lên20s khi chủ động chạy hai engine, giữ5s mặc định và nguyên ngưỡng sai lệch0.5px. Không có svelte-autofixer khả dụng; dùng check/build/test thay thế.
- **E2E:** 68ca đã có kết quả pass trên source cuối qua hai nhóm54+14; audio navigation/khoảng trống/thu nhỏ/resize cũng pass ba cấu hình còn lại (mobile sáng/tối và desktop tối) qua nhóm2+1. Ca mở Tu tập chạy riêng thêm3lần pass. Không mô tả đây là một lượt68/68 hoặc71/71 liên tục: có lần local trả500 và một lần Wrangler thoát bất thường trước khi app mount. Trace lần sau xác nhận chunkJavaScript500 và lỗi ProxyController/Miniflare, đã giữ bằng chứng; nguyên nhân lượt500 đầu chưa chứng minh. Không suy thành lỗi production hoặc native, không sửa app/giảm assertion để che lỗi runtime.
- **Build/sync:** npm run build:mobile exit0; Android818tài nguyên, bootstrap1e8kgts; iOS810tài nguyên, bootstrap1bouxyp; kiểm tra SHA-256/bootstrap cả hai pass. Sau sync Podfile15.0, sáu cấu hình project/app/widget15.0, hai UItest17.0 còn nguyên. Không tạo APK/AAB/IPA, commit/push hoặc deploy/gửi App Store.
- **Chi phí:** UI tăng0request API/D1/SQL/rows/payload theo phân tích source; cache/invalidation giữ nguyên. Script đồng bộ nội dung build đã dùng2HTTPGET/565590bytes theo cơ chế cũ, changedArticles0,48talks,0ghi server; số D1/SQL/rows ở phía nguồn build không đo, không gọi tổng chi phí build là0.
- **Giới hạn còn lại:** chưa có thiết bị adb kết nối; thiếu CocoaPods/Xcode nên pod install/native iOS build và chạy iOS15/thiết bị thật chưa xác minh. Cần nghiệm thu native trên Mac/thiết bị trước phát hành; theo dõi sự cố runtime local như nhật ký. Không còn phần thiết kế mới chờ code trong phạm vi giữ bố cục cũ; các ý tưởng đã bỏ không được tự áp lại.
- **Nhật ký:** docs/session-logs/2026-11-06_13-46-55_complete-plan-existing-layout.txt. Skill capacitor-testing được dùng cho lựa chọn tầng kiểm tra; không cài dependency/skill mới hoặc tác động tutam-main/backend production.

## 10. Triển khai rà soát tính năng toàn app — 06/11/2026

Người dùng đã yêu cầu triển khai toàn bộ F01–F15 trong nhật ký rà soát 20:29, ưu tiên ngày lễ cá nhân → đồng bộ → offline và giữ bố cục cũ. Các trạng thái mới, mở nguồn trích dẫn và nhãn widget đã có bản xem trước tách biệt tại `feature-status-review.html`; người dùng xác nhận “Duyệt toàn bộ, triển khai theo bản xem trước”. Không áp dụng lại các thiết kế đã bỏ tại mục 9.

| Nhóm | Phạm vi triển khai được duyệt |
|---|---|
| F01–F04 · Ngày lễ | Validation chung cho Trang chủ và Cài đặt; hộp thoại chỉ đúng trường thiếu/sai và trả focus; ngày mặc định theo thiết bị; bản nháp chỉ lưu khi hợp lệ; giữ draft chỉ chọn ngày và quy đổi Âm/Dương hai chiều đúng biên năm |
| F05 · Đồng bộ công phu | Một outbox owner dùng chung; trạng thái số thao tác đang chờ/đang gửi/lỗi, thử lại hoặc đăng nhập đúng trường hợp; giữ thao tác bị từ chối, không bỏ đầu hàng đợi hoặc mở rộng cơ chế nhận dữ liệu khách hiện có |
| F06–F09 · Offline | Chặn kết quả badge PDF của principal cũ; danh sách PDF đọc metadata không băm toàn bộ blob; tải audio kiểm tra quota, giữ bài tải xong; trích dẫn dùng catalog/cache offline, phân biệt nguồn chưa xác minh |
| F10 · Nguồn trích dẫn | Link có annotation ID, dùng locator thật trong cache principal hiện tại để mở đúng chương/đoạn/trang; thiếu hoặc không khớp thì mở nguồn thông thường và báo rõ; không giả tiến độ đọc |
| F11–F13 · Khởi động/phiên/PWA | Cho phép thử cập nhật PWA lại sau khi hủy reload; phân biệt tài khoản đã xác minh và hồ sơ nhớ trên máy; web SSR dùng phiên server, native giữ SPA và không gọi root `__data.json` |
| F14 · Nhắc lễ | Phản hồi theo kết quả thực: quy tắc bền vững Android, batch/giới hạn iOS, thiếu quyền hoặc web không hỗ trợ; giữ contract kết quả cũ |
| F15 · Widget | Nhãn VI/EN theo locale trong snapshot bổ sung, snapshot cũ fallback VI; giữ bố cục/kích thước/control và deep link hiện có |

Tiến độ và kết quả gate cuối của nhóm này được ghi tại `docs/session-logs/2026-11-06_20-58-51_implement-feature-audit.txt`. Khi chưa có kết quả cuối trong nhật ký, không coi cả nhóm đã nghiệm thu. Cần kiểm tra native trên thiết bị/Mac cho widget, quyền, lịch thông báo và iOS 15; bản xem trước HTML, web test và cap sync không thay thế kiểm tra đó. Apple Review/quyền nội dung tiếp tục tạm gác, không phát hành hoặc tạo APK/IPA trong nhiệm vụ này.

### 10.1. Bàn giao mã và đồng bộ

- Đã triển khai mã F01–F15 theo phạm vi trên, giữ bố cục cũ và font Bookerly. Bổ sung sửa tràn ngang thông tin tài khoản: email dài xuống dòng trong cột, dùng `break-word` cho cả iOS 15 cũ. Không khóa zoom hoặc che nội dung để giấu tràn.
- Core `npm test` đạt: check 0 lỗi/94 cảnh báo; unit 2.431 pass/1 skip, component 186 pass (hình học Chromium/WebKit giữ ngưỡng 0,5px và timeout 20s), các nhóm auth/API/server/PWA/jobs/deployment/worker đạt. Chế độ kiểm tra hai engine chạy component tuần tự để tránh tranh CPU; không hạ assertion.
- E2E cuối 28/28 pass trên bản build cuối, gồm ngày lễ cả hai entry, dữ liệu riêng/tài khoản, offline, trích dẫn active/orphan, xoay PDF, audio liên tục và WebKit 320px/375px qua hai vòng đăng nhập Apple–đăng xuất. SDK/HTTP Apple trong ca kiểm tra được mock, không coi là đã thử Apple ID hoặc iPhone thật.
- `npm run build:mobile` hoàn tất và sync hai nền tảng: Android 817 tài nguyên/bootstrap `uwcru9`; iOS 809 tài nguyên/bootstrap `1tmk05y`; SHA-256/bootstrap đều đạt. Kiểm tra WebKit trực tiếp trên hai thư mục public đã sync: mỗi gói mở lạnh 4 route khi API không khả dụng, không gọi `__data.json`, không lỗi JS chưa xử lý hoặc tràn ngang trong phạm vi kiểm tra.
- Giới hạn: không có thiết bị adb kết nối; CocoaPods/Xcode vắng trên Windows nên pod install, compile/launch iOS 15 và widget/quyền/thông báo/audio nền trên thiết bị thật chưa xác minh. Nhãn nội dung widget VI/EN đã triển khai; PNG gallery và metadata tĩnh picker/AppIntent iOS vẫn tiếng Việt. Bản nháp inline ngày lễ chưa lưu không bền qua unmount/đổi route. Chính sách nhận dữ liệu khách cũ tại Tu tập được giữ nguyên, root mới không tự nhận hoặc mở rộng việc gộp.
- Skill `capacitor-testing` được dùng; không có `svelte-autofixer`, đã dùng check/build và kiểm tra liên quan. Không tạo APK/AAB/IPA, commit/push/deploy, sửa tutam-main hoặc dữ liệu production. Chi tiết, ngân sách và các lượt kiểm tra trước khi sửa: `docs/session-logs/2026-11-06_20-58-51_implement-feature-audit.txt`.

### 10.2. Rà tràn ngang iOS/WebKit — 07/11/2026

- Đã sửa các lỗi được tái hiện: thông báo lỗi đăng nhập dài; tên/email trong hộp thoại tài khoản và tên trên thanh quản trị; nhãn chọn thiền khi tăng cỡ chữ; địa chỉ email trong chính sách riêng tư; chủ đề, tiêu đề và tên bài Pháp thoại dài. Bổ sung sửa thanh điều hướng Safari xoay ngang 844px bị đẩy nút ra ngoài; nhóm nút desktop này vốn đã ẩn trên native. Giữ bố cục khi đủ chỗ, nội dung, Bookerly và luồng đăng nhập/audio hiện có; không che tràn bằng khóa zoom hoặc overflow toàn trang.
- Core cuối đạt (`.cache/ios-landscape-core.log`); E2E cuối 15/15 đạt (`.cache/ios-final-all15.log`). Sáu cấu hình 320/375/390/430/844px, VI/EN, sáng/tối và cỡ chữ tới 1,2: mỗi cấu hình 38 lượt màn hình/trạng thái, tổng 684 phép kiểm tra hình học; có chép kinh/danh hiệu và kiểm tra sau đăng xuất–đăng nhập lại. Thêm ca tài khoản dài, quản trị, hộp thoại có dữ liệu, đọc sách/PDF và Pháp thoại dài. Apple SDK được mock; WebKit không thay thế iPhone thật.
- `npm run build:mobile` đạt, sync Android 817 tài nguyên/bootstrap `1h4dacf` và iOS 809 tài nguyên/bootstrap `wyhxsr`; SHA-256/bootstrap đều đạt. CSS thuần túy tăng 0 request API/D1/SQL/rows, giữ session/API/storage/offline contract. Công đoạn đồng bộ nội dung hiện có dùng 2 GET, 565.590 byte, 0 bài thay đổi, 48 Pháp thoại, 0 lần ghi server.
- Chưa compile/launch trên Xcode hoặc kiểm tra iPhone/iOS 15 thật; Windows thiếu CocoaPods/Xcode. Không tạo bản cài, phát hành, commit/push/deploy hoặc sửa tutam-main. Nhật ký chi tiết và giới hạn: `docs/session-logs/2026-11-06_22-33-47_ios-horizontal-ui-audit.txt`.

### 10.3. Rà chức năng và giao diện chi tiết — 07/11/2026

- Đã sửa lỗi tái hiện: ghi trùng công phu chép danh hiệu khi lưu draft thất bại; vòng mới sau reset bị chặn; ghi đè outbox hỏng; xác nhận xóa ngày lễ sau đổi tài khoản và lỗi storage không được thông báo; xuất audio dù đã hủy; cache Pháp thoại riêng không được dọn khi phiên đã xác minh. Giữ dữ liệu chưa xác minh khi khởi động offline, contract và storage keys cũ; epoch tùy chọn nằm trong draft cũ, không thêm nút reset mới.
- Sửa API trình duyệt cũ ở các luồng tải/offline, phiên quản trị khi mở trực tiếp và GET hàng đợi trùng; banner đồng bộ/PWA che mini player; public HTML không được cache offline. Shell từ cache được đánh dấu để không coi phiên khách cũ là đăng xuất đã xác minh. Giữ bố cục cũ và Bookerly.
- Phiên kiểm chứng phối hợp sửa ba vùng chạm ngày lễ lên tối thiểu 44px và bỏ CSS không dùng; check cuối 0 lỗi/0 cảnh báo. 8 E2E và 12 tổ hợp Chromium/WebKit, 320/375/1440px, sáng/tối đạt; có viewport cao 300px, lưu/đóng/mở draft, không tràn ngang. Probe chuột Safari trả focus khác bàn phím là hành vi cũ đã đối chiếu kích thước cũ; giữ riêng bằng chứng, không báo mọi loại focus đều đạt.
- Core npm test cuối đạt: unit 2.467 pass/1 skip, component 191 pass; migration, parity, auth, API, server, PWA, jobs, deployment, worker đạt. Component Chromium/WebKit giữ ngưỡng hình học và timeout hiện có.
- E2E toàn bộ đã chạy 708 ca: 688 pass, 16 fail, 4 skip; không coi lượt này là toàn xanh. Sau sửa source/fixture, 46 ca hồi quy trên artifact cuối: 39 đạt lượt đầu, 7 còn lại đạt qua các lượt kiểm lại 5 + 1 + 1; không thêm retry/skip hoặc tăng timeout ca cũ. Gồm chép danh hiệu sau reset, đổi principal, cold offline → online → đăng xuất thật, audio/tụng mẫu, đọc và WebKit sau đăng xuất–đăng nhập lại. Apple/native SDK là fixture, không phải iPhone thật.
- Ngân sách: UI thuần tăng 0 API/D1/SQL/rows; không đổi SQL hoặc thêm polling. Queue quản trị một GET mỗi tab/page chưa cache, cache hit 0; middleware/rows quét chưa đo. PWA offline thử xác minh phiên một lần thất bại tầng mạng, 0 D1; web online có phiên SSR đã xác minh giữ 0 GET phiên khi mount. Không gọi tổng chi phí mọi nhánh bằng 0.
- npm run build:mobile đạt, sync Android 817 tài nguyên/bootstrap 4hjx10; iOS 809 tài nguyên/bootstrap 196fopo, SHA-256/bootstrap đều đạt. Đồng bộ nội dung 2 GET/565.590 byte, 0 bài thay đổi, 48 Pháp thoại, 0 ghi server; SQL/rows phía nguồn chưa đo. Không tạo APK/AAB/IPA.
- Chưa chạy iPhone/iOS 15 thật, Xcode, CocoaPods hoặc native widget/quyền/thông báo/audio nền; không hứa toàn app hết lỗi. Không sửa tutam-main, deploy, commit/push hay dữ liệu production. Skill capacitor-testing đã dùng; thiếu svelte-autofixer, dùng check/build và kiểm tra liên quan. Nhật ký: docs/session-logs/2026-11-07_09-37-19_full-functional-ui-audit.txt.
