# Kế hoạch triển khai: Cảm Ứng Tâm Linh (Quan Âm Linh Xăm & Mộc Luân Chiêm Sát)

> **Trạng thái:** Chờ người dùng chốt 3 điểm mở và xác nhận triển khai.  
> **Ngày lập:** 26/11/2026 (`Asia/Ho_Chi_Minh`)  
> **Bản xem trước giao diện (Prototype):** [cam-ung-tam-linh-preview.html](file:///C:/Users/Admin/.gemini/antigravity/brain/9603819f-d56c-4db2-9cc5-0556f4798556/cam-ung-tam-linh-preview.html)

**Goal:** Bổ sung nhóm **Cảm ứng tâm linh** vào không gian **Tu Tập** với 2 mục riêng biệt hoàn toàn: **Quan Âm Linh Xăm** và **Mộc Luân Chiêm Sát**, hoạt động 100% offline trên Web, Android và iOS với ngân sách **0 HTTP API / 0 SQL D1**.

**Architecture:** Đặt 2 thẻ entry riêng biệt trong `PracticeCatalog.svelte` dẫn sang 2 route/màn hình độc lập (`/tu-tap/quan-am-linh-xam` và `/tu-tap/moc-luan-chiem-sat`, tương tự mô hình `/tu-tap/chep-kinh` và `/tu-tap/chep-danh-hieu`). Logic gieo quẻ thuần nằm tại `src/lib/domain/practice/divination.ts`, dữ liệu 100 quẻ & 189 câu đáp đóng gói tĩnh trong `src/lib/data/`, lịch sử gieo quẻ lưu cục bộ theo `principalStorage` (tách biệt theo tài khoản).

**Tech Stack:** Svelte 5 (Runes), SvelteKit 2, TypeScript strict, CSS tokens (`src/lib/styles/tokens.css`, `src/lib/styles/practice-theme.css`), Capacitor 7, Vitest.

---

## 1. Ràng buộc toàn cục (Global Constraints)

- **Tách riêng 2 mục:** *Quan Âm Linh Xăm* và *Mộc Luân Chiêm Sát* là **2 thẻ riêng ở Hub Tu Tập** và **2 màn hình hoàn toàn độc lập**, không gộp chung thanh chuyển tab bên trong màn gieo quẻ.
- **Svelte 5 & Kiến trúc:** Chỉ dùng Runes (`$state`, `$derived`, `$effect`, `$props`); không import trực tiếp `@capacitor/*` trong UI component (qua `$lib/browser/`); không import `$lib/server/*` ở client; không thêm dependency mới.
- **Chuẩn UI/UX & Mobile (`getdesign.md` + `AGENTS.md` mục 3b, 4.6):**
  - Toàn bộ màu sắc, font (`--font-app`, `--font-reader`), bo góc, bóng đổ lấy từ `src/lib/styles/tokens.css` và `src/lib/styles/practice-theme.css`; hỗ trợ đầy đủ **Light Mode** và **Dark Mode** (`data-theme="dark"`).
  - Tôn trọng safe area (`env(safe-area-inset-*)`), vùng chạm tối thiểu `44×44px`, không dùng `hover` làm tương tác duy nhất, xử lý nút Back cứng Android / lịch sử trình duyệt qua `goto()` / `history`, tôn trọng `prefers-reduced-motion`.
  - Hỗ trợ i18n (`vi` / `en` cho nhãn giao diện).
- **Quy tắc trình bày kinh văn, thơ & nghi thức (`AGENTS.md` mục 3b, 7b):**
  - Tiêu đề bài quẻ, nghi thức: **in đậm, căn giữa, VIẾT HOA TOÀN BỘ** (giữ đủ dấu tiếng Việt).
  - Khổ thơ xăm, câu kệ, lời đảnh lễ từng dòng: **căn giữa**, giữ đúng ngắt dòng.
  - Đoạn hướng dẫn, điển tích, lời giải thích: **căn đều hai bên**.
  - Mọi nội dung trong ngoặc đơn **in nghiêng cả dấu ngoặc**, ví dụ *(3 lần)*, *(1 lạy)*, *(1.000 biến)*.
  - Bỏ ký hiệu chuông `(C)`, không chèn link web vào nội dung kinh văn/nghi thức hiển thị.
  - Nguyên văn *Kinh Chiêm Sát Thiện Ác Nghiệp Báo* phải đối chiếu từ bản dịch Phật giáo uy tín, không tự bịa hoặc diễn ý thành nguyên văn.
- **Bảo vệ dự án `tutam-main`:** Chỉ đọc/làm việc trong phạm vi `tutam-mobile`, tuyệt đối không ghi/sửa `tutam-main`.

---

## 2. Thiết kế giao diện & Nội dung trên Hub Tu Tập

Trong `PracticeCatalog.svelte` (mục **Chế Độ Hành Trì**), bổ sung nhóm mới **"Cảm ứng tâm linh"** gồm 2 thẻ xếp lưới giống nhóm *Biên chép công đức* (1 cột trên mobile ~375px, 2 cột trên desktop), áp dụng hiệu ứng 3D Pha lê Tươi tại `src/lib/styles/practice-theme.css`:

1. **Thẻ 1 — Quan Âm Linh Xăm**
   - **Tiêu đề:** `Quan Âm Linh Xăm`
   - **Icon:** Thiết kế icon chuẩn đồng bộ phong cách Sắc Mộc Ánh Kim của Tu Tập (ống tre xăm vàng gỗ ấm với thẻ xăm đầu son & nét hoa sen — không dùng emoji).
   - **Mô tả (đã chốt theo góp ý người dùng):** `Xem các công việc thường ngày: xuất hành, đi xa, cầu tài, cầu con…`
   - **Đích điều hướng:** `/tu-tap/quan-am-linh-xam`
2. **Thẻ 2 — Mộc Luân Chiêm Sát**
   - **Tiêu đề:** `Mộc Luân Chiêm Sát`
   - **Icon:** Thiết kế icon chuẩn đồng bộ phong cách Sắc Mộc Ánh Kim của Tu Tập (cặp khối gỗ hương Mộc Luân vát chóp khắc nét nhũ vàng — không dùng emoji).
   - **Mô tả (chuẩn hóa theo *Kinh Chiêm Sát Thiện Ác Nghiệp Báo*):** `Kiểm chứng công phu tu tập, sám hối & soi xét nhân quả ba đời (việc đạo, an cư, bệnh tật, vãng sinh…)` *(không dùng ngôn ngữ bói toán thế tục như "đầu tư" trái với lời Kinh)*.
   - **Đích điều hướng:** `/tu-tap/moc-luan-chiem-sat`

---

## 3. Luồng hoạt động & Nghiệp vụ chi tiết

### 3.1. Màn hình 1: `QUAN ÂM LINH XĂM` (`/tu-tap/quan-am-linh-xam`)

- **Header cố định:** Nút `← Quay lại` (về `/tu-tap`), tiêu đề `QUAN ÂM LINH XĂM`, nút `❓ Hướng dẫn` (mở modal hướng dẫn riêng của Quan Âm Linh Xăm).
- **Vào thẳng giao diện gieo quẻ:**
  1. **Khối khấn nguyện ngắn (mặc định thu gọn, bấm để mở) & Dropdown chọn việc cần cầu (tùy chọn):**
     - Hiển thị lời niệm: *Nam mô Đại Từ Đại Bi, Tầm Thanh Cứu Khổ Cứu Nạn, Linh Cảm Ứng Quán Thế Âm Bồ Tát (3 lần).*
     - **Dropdown** liệt kê các việc thường ngày phổ biến để hành giả định tâm vào **1 việc duy nhất** trước khi lắc xăm (và tự tô nổi phương diện tương ứng trong phần *Thánh ý* khi trả quẻ):
       - *Gia đạo & Bình an*, *Công danh & Sự nghiệp*, *Cầu tài & Kinh doanh*, *Xuất hành & Đi xa*, *Hôn nhân & Tình duyên*, *Cầu tự (Cầu con)*, *Bệnh tật & Sức khỏe*, *Tìm người / Vật thất lạc*, *Kiện tụng & Tranh chấp*, *Hướng tu tập & Tự thân*, và *Việc khác (tự ghi chú)…* (chỉ hiện ô nhập tay khi chọn mục này).
  2. **Bước 1 — Lắc ống tre động & 1 thẻ quẻ rơi ra (100 thẻ):**
     - Hiển thị hình **ống tre 3D/SVG trực quan** (có đốt mắt tre, lòng miệng ống và bó thẻ xăm bên trong).
     - Nút chính `Thành tâm lắc ống tre` (`>= 44px`).
     - Khi bấm: ống tre **nghiêng lắc chậm rãi, khoan thai như thật** (~1.1–1.2s/nhịp trong ~2.2s) và bó thẻ xăm bên trong nhấp nhô chậm nhịp nhàng; kết thúc nhịp lắc sẽ có **đúng 1 thẻ quẻ khắc số (1–100) trồi lên và rơi chậm rãi ra ngoài ống tre** (~1.15s) rồi dừng nhẹ để hành giả thấy rõ số quẻ trước khi chuyển sang bước Xin keo âm dương (tôn trọng `prefers-reduced-motion: reduce`: bỏ animation lắc nhưng vẫn hiển thị thẻ quẻ rút ra rõ ràng).
  3. **Bước 2 — Xin keo âm dương xác chứng (Hoạt ảnh tung 2 đồng tiền cổ — gieo đủ 3 lần):**
     - Không hiển thị khung placeholder chữ `Keo 1 / Keo 2`; hiển thị **2 đồng tiền cổ lỗ vuông** (`Sấp = Âm` / `Ngửa = Dương`) cùng thanh tiến trình 3 lần (`Lần 1`, `Lần 2`, `Lần 3`).
     - Mỗi lần nhấn nút `Tung đồng tiền (Lần X / 3)`, **2 đồng tiền tung lên không trung xoay lật 3D và rơi chạm nền** (~1.2–1.3s, có bóng đổ co giãn; tôn trọng `prefers-reduced-motion: reduce`), thực hiện **đủ 3 lần**:
       - Ghi nhận kết quả từng lần (`Thánh keo` = 1 Sấp 1 Ngửa, `Âm keo` = 2 Sấp, `Tiếu keo` = 2 Ngửa).
       - Sau khi tung đủ 3 lần: nếu có ít nhất 1 lần **Thánh keo** → chuẩn y và chuyển sang lời giải quẻ; nếu 0/3 lần Thánh keo → **nút chính chuyển ngay thành `Gieo lại` (không khóa mờ nút)** để hành giả bấm lắc ống tre lại từ đầu (kèm tùy chọn xem tham khảo nếu muốn).
  4. **Bước 3 — Hiển thị kết quả giải quẻ (Thiết kế tinh gọn, thanh nhã theo phong cách Tu Tập):**
     - **Tâm điểm đầu phiếu:** Badge cấp độ (*Thượng Thượng / Thượng Cát / Trung Cát / Trung Bình / Hạ Bình / Hạ Hạ*) + Tiêu đề VIẾT HOA ĐẬM CĂN GIỮA (`QUẺ SỐ XX — TÊN QUẺ`) + Khối thơ xăm 4 câu **căn giữa** (`--font-reader`) đặt giữa 2 đường chỉ vàng mảnh (không đóng hộp nặng).
     - **Luận giải riêng cho việc đã chọn trong Dropdown:** Nếu người dùng có chọn việc (*Xuất hành, Cầu tài, Gia đạo, Cầu tự…*), đưa khối luận giải riêng lên ngay dưới thơ xăm (điểm nhấn viền trái vàng) và đánh dấu (`★`) phương diện tương ứng.
     - **Nội dung diễn giải tinh gọn (1 thẻ sạch chia bằng đường kẻ mảnh, tránh nhiều hộp con chồng chéo):**
       - **Phân tích mở rộng từ thơ xăm & Thánh ý:** Giải thích chi tiết từng câu/ẩn dụ trong 4 câu thơ xăm gắn với điển tích cổ và cấp độ quẻ.
       - **Điển tích cổ:** Đặt trong mục thu gọn (`<details>`) để trang đọc thoáng trên điện thoại.
       - **Chi tiết từng phương diện:** Bảng danh sách gọn 2 cột (`key` – `giải nghĩa đầy đủ`) thay vì lưới nhiều card rời rạc cho Gia đạo, Tự thân, Cầu tài, Hôn nhân, Cầu tự, Bệnh tật, Xuất hành, Kiện tụng/Tìm vật.
       - **Hướng tu tâm & chuyển hóa theo quẻ** + Thanh nút cuối cân bằng: `Lưu nhật ký` | `Gieo quẻ khác`.
- **Lịch sử cục bộ riêng:** Accordion thu gọn bên dưới hiển thị các quẻ Quan Âm đã lưu trên thiết bị.

### 3.2. Màn hình 2: `MỘC LUÂN CHIÊM SÁT` (`/tu-tap/moc-luan-chiem-sat`)

- **Header cố định:** Nút `← Quay lại` (về `/tu-tap`), tiêu đề `MỘC LUÂN CHIÊM SÁT`, nút `❓ Hướng dẫn` (mở modal hướng dẫn riêng của Mộc Luân Chiêm Sát), kèm thanh 3 bước: `1. Hành nghi thức` → `2. Gieo Mộc Luân` → `3. Kết quả 189`.
- **Giai đoạn 1 — Nghi Thức Hành Trì & Xác nhận (Bắt buộc trước khi gieo):**
  - Theo đúng nghi thức **Chiêm Luân Tướng Pháp** (nguồn tham khảo nội bộ: `phapduyen.com/chiem-luan-tuong-phap-nghi-thuc-thuc-hien-gieo-moc-luan/` — *không chèn URL vào nội dung hiển thị*):
    1. **Khởi lễ:** Cúng nước, dâng hương, xá, đảnh lễ Phật *(3 lễ)*, xá.
    2. **I. Đảnh lễ Tam Bảo & Bồ Tát Địa Tạng:** Đủ 4 phần *Chí tâm kính lễ* kèm đầy đủ lời phát nguyện (Chư Phật, Pháp Tạng, Hiền Thánh Tăng, Địa Tạng Bồ Tát), mỗi câu *(1 lễ)*.
    3. **II. Kệ & Văn quán tưởng cúng dường:** *(Quỳ gối, chắp tay)* bài kệ 8 câu *“Nghiêm trì hương hoa / Cúng dường như pháp…”* (căn giữa) + phần văn quán tưởng cúng dường mười phương Tam Bảo (căn đều hai bên, thu gọn được) → *Cúng dường xong, tất cả cung kính *(1 lễ)*.*
    4. **III. Nhất tâm ngưỡng cáo (Tác bạch):** Nguyên văn bài tác bạch mẫu + **khung nhập liệu nhiều dòng rộng rãi (`<textarea>`, `min-height: 96px`)** để hành giả ghi rõ sự việc cần thỉnh thị (tùy chọn).
    5. **IV. Xưng niệm Thánh hiệu & Lời thỉnh nguyện:** `NAM MÔ ĐỊA TẠNG BỒ TÁT MA HA TÁT` *(1.000 biến, hiển thị gọn 1 dòng trên mobile)* kèm nút đếm biến niệm hỗ trợ + lời thỉnh nguyện chuẩn kinh văn *(1 lễ, đứng lên, xá)*.
  - **Khối Xác nhận:** Checkbox *"Tôi xác nhận đã thành tâm hành đủ nghi thức đảnh lễ, cúng dường, tác bạch và trì niệm danh hiệu Bồ Tát Địa Tạng"* + nút `Xác nhận xong — Vào gieo Mộc Luân →` (chỉ mở khóa khi đã tick checkbox).
- **Giai đoạn 2 — Gieo Bộ Mộc Luân Thứ Ba (6 khối gỗ, 3 lần liên tiếp):**
  - Không chèn nút phụ `Xem lại nghi thức` trong màn đang gieo để giữ không gian tập trung, gọn gàng.
  - Cấu trúc **6 khối gỗ Mộc Luân (gỗ hương đỏ nâu, dáng khối lăng trụ 4 mặt bản dày, hai đầu vát chóp 2 cạnh có sống gờ nổi và khắc chữ Hán nhũ vàng `一` đến `十八` trực tiếp lên thân gỗ)** đặt trên khăn trải sạch (kèm chú thích số Ả Rập `1–18` / `Trống (0)` bên dưới để hành giả dễ đọc khi cộng tổng):
    - Thanh 1: `1, 2, 3, ∅ (0)`
    - Thanh 2: `4, 5, 6, ∅ (0)`
    - Thanh 3: `7, 8, 9, ∅ (0)`
    - Thanh 4: `10, 11, 12, ∅ (0)`
    - Thanh 5: `13, 14, 15, ∅ (0)`
    - Thanh 6: `16, 17, 18, ∅ (0)`
  - Khi bấm gieo: **6 thanh gỗ lăn xoay nhẹ nhàng trên khăn trải** (~1.05s, lệch pha tự nhiên, tôn trọng `prefers-reduced-motion: reduce`), hiển thị rõ mặt số khắc hoặc mặt trống trên từng thanh gỗ, điểm mỗi lần và tổng tích lũy (`0` đến `189`) sau 3 lần (`Lần 1/3`, `Lần 2/3`, `Lần 3/3`).
  - Nếu tổng 3 lần = `0` (*Vô sở hữu* — cả 3 lần toàn mặt trống): Hiện cảnh báo theo Kinh khuyên hành giả tĩnh tâm sám hối, lễ bái lại rồi mới gieo lượt mới.
- **Giai đoạn 3 — Kết quả tra cứu 189 câu đáp Kinh Chiêm Sát (Bắt buộc diễn giải đúng phân vùng Ba Đời trong Quyển Thượng):**
  - **Phân nhóm chuẩn trong Phần 189 Tướng Quả Báo Thiện Ác Ba Đời (`Quyển Thượng`):**
    - **Số `1 – 160` (`Đời hiện tại`):** Quả báo và sự việc thuộc đời hiện tại → diễn giải phải bám đúng hoàn cảnh, sở cầu, công phu tu tập, bệnh tật hoặc chướng duyên ngay trong hiện kiếp (không suy diễn sang tiền kiếp hay hậu kiếp).
    - **Số `161 – 171` (`Đời quá khứ`):** Nghiệp nhân và nguồn gốc từ đời quá khứ → diễn giải phải bám đúng cội nguồn tái sinh từ cõi nào / nhân tu tập nào đời trước để hành giả nhận diện túc căn và phát tâm sám hối hoặc trân trọng thiện duyên.
    - **Số `172 – 189` (`Đời tương lai`):** Quả báo và hướng chuyển sinh ở đời tương lai → diễn giải phải bám đúng kết quả sau khi xả báo thân và cảnh giới chuyển sinh vị lai, lấy công phu hiện tại làm nhân chuyển hóa.
  - **Ánh xạ 1-1 chính xác từng số `1..189` từ nguồn đã có trong repo:** Đã kiểm chứng toàn bộ **189/189 câu đáp nguyên văn Kinh + lời lược giảng của HT. Thích Mộng Tham** đang có sẵn trong `static/offline-data/chapters/tt_chiem_sat_thien_ac_nghiep_bao.json` (`Tập 8` và `Tập 9`), dùng làm nguồn chuẩn cho `src/lib/data/moc-luan-chiem-sat.json` (có đối chiếu thêm bản dịch Việt trên `phapduyen.com/kinh-dia-tang-chiem-sat-thien-ac-nghiep-bao/`). Tuyệt đối không dùng placeholder hay gán nhầm nội dung câu khác.
  - **Phân nhóm công dụng chuẩn theo *Kinh Chiêm Sát Thiện Ác Nghiệp Báo*:**
    - `1 – 49` (*Đời hiện tại · Công phu & Tu học*): Kiểm chứng tín tâm, giới thể, thiền định, kinh pháp, thiện hữu hay tà chướng.
    - `50 – 160` (*Đời hiện tại · Nhân duyên & Đời sống*): Thầy bạn, sinh kế, chỗ ở, xuất hành, bệnh tật, thuốc men & thọ mạng.
    - `161 – 171` (*Đời quá khứ*): Nguồn gốc tái sinh từ cõi nào / nhân tu tập nào đời trước.
    - `172 – 189` (*Đời tương lai*): Hướng chuyển sinh & đạo quả sau khi xả báo thân.
  - **Giao diện kết quả trang nghiêm & phân tích chuyên sâu (3 phần rành mạch):**
    - **Phần 1 — Phiếu kết quả:** Nền kem ấm nhẹ gồm badge phân vùng, số tướng (`TƯỚNG CHIÊM SÁT SỐ XX`), 3 chip điểm từng lần gieo (`Lần 1`, `Lần 2`, `Lần 3`) và khung Kinh văn nổi bật (**tuyệt đối không gắn chữ "minh họa"**, ghi rõ xuất xứ `Kinh Chiêm Sát Thiện Ác Nghiệp Báo · Quyển Thượng · Câu số XX / 189`).
    - **Đối chiếu với nội dung tác bạch đã nhập** (nếu người dùng có ghi ở bước Nghi thức, ưu tiên đặt ngay đầu phần luận giải với viền trái vàng).
    - **Phần 2 — Phân tích chuyên sâu gồm 3 mục có vạch nhấn vàng (không dùng emoji rối mắt):**
      1. **I. Lược giảng từ Kinh văn (HT. Thích Mộng Tham):** Trình bày **đầy đủ, dài và có chiều sâu** theo *Lược Giảng Kinh Chiêm Sát Thiện Ác Nghiệp Báo · Tập 8 & 9* (tuyệt đối không cắt ngắn còn 1 câu đơn lẻ), gồm đủ 3 đoạn tách dòng rõ ràng: *(a)* nguyên lời Hán–Việt + Việt dịch và trọn đoạn giảng trực tiếp của Hòa thượng tại câu số `XX` (gồm cả đoạn tiếp nối nếu có); *(b)* đoạn giảng mở rộng trong cùng cụm chủ đề liền kề khi Hòa thượng gộp giảng vắn tắt (như các cụm `95–98`, `123–131`, `161–171`, `172–189`); và *(c)* lời căn dặn kết phần 189 tướng của Hòa thượng về lễ Chiêm Sát Sám & trì danh hiệu Đức Địa Tạng Bồ Tát (chuyển hóa từ chẳng cát tường thành cát tường hoặc giữ tâm tương ứng tăng trưởng trí huệ).
      2. **II. Phân tích chuyên sâu & Ứng dụng tu học:** Luận giải dài, chi tiết theo 7 cụm chuyên đề thực tế của 189 tướng (`1–12` căn cơ & tín tâm; `13–49` pháp tu & thầy bạn; `50–102` sở cầu & sinh kế; `103–135` chỗ ở, đi xa & mộng triệu; `136–160` bệnh tật & thọ mạng; `161–171` túc nhân đời quá khứ; `172–189` hướng chuyển sinh đời tương lai), kèm khung riêng *Điều nên giữ & Điều cần thận trọng*.
      3. **III. Pháp hành trì, Sám hối & Hoàn mãn:** Hướng dẫn thực hành cụ thể (tụng kinh, trì danh hiệu, sám hối, giữ ngũ giới & thập thiện, đảnh lễ tạ ơn) + Thanh nút cuối cân đối (mobile: hàng 1 `Gieo lượt mới` toàn chiều rộng, hàng 2 chia đôi `Lưu nhật ký` | `Xem nghi thức`; desktop: 3 nút ngang đều nhau).
- **Lịch sử cục bộ riêng:** Accordion thu gọn bên dưới hiển thị các lượt Mộc Luân đã lưu trên thiết bị.

---

## 4. Kiến trúc file & Ngân sách Cloudflare D1

### 4.1. Danh sách file dự kiến

| Vai trò | Đường dẫn dự kiến |
|---|---|
| Domain thuần (logic quay xăm, xin keo, 6 luân × 3 lần, tra cứu) | `src/lib/domain/practice/divination.ts` |
| Dữ liệu offline 100 quẻ Quan Âm Linh Xăm | `src/lib/data/quan-am-linh-xam.json` |
| Dữ liệu offline 189 câu đáp & nghi thức Mộc Luân | `src/lib/data/moc-luan-chiem-sat.json` |
| Lưu trữ lịch sử cục bộ theo `principalStorage` | `src/lib/browser/divination-storage.ts` (kèm khai báo key tại `src/lib/browser/storage-contract.ts`) |
| I18n cho 2 màn hình & 2 thẻ Hub | `src/lib/i18n/divination-ui.ts`, `src/lib/i18n/practice-entry-cards.ts` |
| Component UI dùng lại | `src/lib/components/practice/divination/QuanAmDivinationScreen.svelte` |
| Component UI dùng lại | `src/lib/components/practice/divination/MocLuanDivinationScreen.svelte` |
| Component modal hướng dẫn & lịch sử | `src/lib/components/practice/divination/DivinationGuideDialog.svelte`, `DivinationHistoryPanel.svelte` |
| 2 Route độc lập | `src/routes/tu-tap/quan-am-linh-xam/+page.svelte` & `+page.ts` |
| 2 Route độc lập | `src/routes/tu-tap/moc-luan-chiem-sat/+page.svelte` & `+page.ts` |
| Điểm vào tại Hub & Theme thẻ | `src/lib/components/practice/catalog/PracticeCatalog.svelte`, `src/lib/styles/practice-theme.css` |
| Unit tests | `tests/unit/practice-divination.test.ts` |

### 4.2. Ngân sách Backend Cloudflare (`AGENTS.md` mục 5c)

| Hành động | API trước → sau | SQL trước → sau | Rows đọc/ghi | Cache / Invalidation | Bằng chứng |
|---|---|---|---|---|---|
| Mở Hub Tu Tập (hiển thị thêm 2 thẻ) | 0 → 0 mới | 0 → 0 mới | 0 / 0 | Dùng bundle tĩnh hiện có | Đánh giá thiết kế |
| Vào `/tu-tap/quan-am-linh-xam` | 0 → 0 | 0 → 0 | 0 / 0 | Dữ liệu JSON đóng gói trong app | Đánh giá thiết kế |
| Vào `/tu-tap/moc-luan-chiem-sat` | 0 → 0 | 0 → 0 | 0 / 0 | Dữ liệu JSON đóng gói trong app | Đánh giá thiết kế |
| Lắc xăm / Xin keo / Gieo Mộc Luân | 0 → 0 | 0 → 0 | 0 / 0 | Tính toán 100% phía client | Đánh giá thiết kế |
| Mở modal Hướng dẫn | 0 → 0 | 0 → 0 | 0 / 0 | Văn bản i18n/JSON tại chỗ | Đánh giá thiết kế |
| Lưu / Xem / Xóa lịch sử trên máy | 0 → 0 | 0 → 0 | 0 / 0 | `principalStorage` (tách theo tài khoản) | Đánh giá thiết kế |

> **Kết luận ngân sách:** Toàn bộ tính năng giai đoạn 1 tăng **0 HTTP request API, 0 lượt gọi D1, 0 câu SQL, 0 rows đọc/ghi**.

---

## 5. Rủi ro & Điểm cần kiểm soát (Review Focus)

1. **Tách biệt dữ liệu theo tài khoản (`principalStorage`):** Đổi tài khoản hoặc đăng xuất không được lộ lịch sử gieo quẻ của tài khoản trước; giữ giới hạn số bản ghi lưu (ví dụ tối đa 50 bản ghi gần nhất mỗi mục) để tránh tràn `localStorage`.
2. **Xác nhận nghi thức Mộc Luân & Điều hướng Back:** Khi đã xác nhận nghi thức và đang gieo dở Lần 1/3 hoặc Lần 2/3, nhấn nút Back hoặc rời trang phải xử lý an toàn, không crash hoặc kẹt focus modal Hướng dẫn.
3. **Trường hợp biên toán học của Mộc Luân:** Tổng 6 thanh × 3 lần luôn nằm trong `[0, 189]`; trường hợp `0` (cả 3 lần đều ra 6 mặt trống) phải chặn tra cứu và hiển thị thông báo sám hối theo Kinh, không hiển thị quẻ lỗi/undefined.
4. **Tính toàn vẹn 100 quẻ & 189 câu đáp:** Có test tự động kiểm tra đủ 100 ID liên tục `1..100` cho Quan Âm Linh Xăm và đủ 189 ID liên tục `1..189` cho Mộc Luân Chiêm Sát, không rỗng trường bắt buộc.
5. **Tương thích Web SSR + Capacitor SPA + Light/Dark:** Không truy cập `window`/`localStorage` khi SSR; hiển thị vừa vặn ở màn `375px` không tràn ngang; chạy `npm run build:mobile` để đồng bộ vào cả `android/` và `ios/`.

---

## 6. Ba điểm chờ người dùng chốt trước khi code

- [ ] **Điểm 1 — Nguồn dữ liệu 100 quẻ Quan Âm & 189 câu đáp Kinh Chiêm Sát:** Dùng bộ văn bản đối chiếu từ nguồn kinh điển/Phật học uy tín (đóng gói offline trong `src/lib/data/`) hay bạn có file văn bản riêng muốn cung cấp?
- [ ] **Điểm 2 — Xin keo âm dương ở Quan Âm Linh Xăm:** Bắt buộc phải xin được *Thánh keo* (tối đa 3 lần) mới xem quẻ, hay giữ thêm nút *"Xem lời giải ngay (bỏ qua keo)"* như bản mẫu?
- [ ] **Điểm 3 — Phạm vi Mộc Luân Chiêm Sát:** Giai đoạn 1 làm trọn vẹn **Bộ Thứ Ba (6 luân — 189 câu đáp)** trước, hay làm luôn cả **Bộ Thứ Nhất (10 luân Thập Nghiệp)** và **Bộ Thứ Hai (3 luân Thân–Khẩu–Ý nặng nhẹ)**?

---

## 7. Lộ trình triển khai & Kiểm thử (Sau khi chốt)

- [ ] **Bước 1 — Đối chiếu & chuẩn hóa dữ liệu (`src/lib/data/`):** Nạp đủ 100 quẻ Quan Âm Linh Xăm và 189 câu đáp *Kinh Chiêm Sát Thiện Ác Nghiệp Báo* kèm kiểm tra định dạng trình bày kinh văn (viết hoa tiêu đề, căn giữa thơ/kệ, in nghiêng ngoặc đơn, không `(C)`, không link).
- [ ] **Bước 2 — TDD Domain Logic (`src/lib/domain/practice/divination.ts` & `tests/unit/practice-divination.test.ts`):** Viết test fail trước cho: rút 1–100, quy tắc xin keo tối đa 3 lần, cấu trúc 6 thanh Mộc Luân (`1..18` + `0`), tổng 3 lần (`0..189`), trường hợp tổng `0`, phân nhóm `1–160 / 161–171 / 172–189`, kiểm tra đủ 100 & 189 bản ghi; sau đó viết code pass test.
- [ ] **Bước 3 — Storage & I18n (`divination-storage.ts`, `storage-contract.ts`, `divination-ui.ts`):** Đảm bảo scope theo `principal`, xử lý lỗi storage đầy/hỏng an toàn.
- [ ] **Bước 4 — UI Components & 2 Route độc lập (`/tu-tap/quan-am-linh-xam`, `/tu-tap/moc-luan-chiem-sat`):** Xây dựng giao diện bám sát prototype đã duyệt, modal Hướng dẫn có focus trap / Escape / nút đóng `>= 44px`, tích hợp 2 thẻ vào `PracticeCatalog.svelte` + CSS 3D Pha lê Tươi ở `practice-theme.css`.
- [ ] **Bước 5 — Xác minh & Đồng bộ Native:**
  - Chạy `npx vitest run --config tests/unit/vitest.config.ts tests/unit/practice-divination.test.ts`.
  - Chạy `npm run check` và `npm test` (core gate theo ma trận rủi ro mục 8 `GEMINI.md`).
  - Kiểm tra trực quan mobile (`375px`) & desktop ở Light/Dark mode, kiểm tra Back & giữ nguyên luồng Tu Tập cũ.
  - Chạy `npm run build:mobile` tại `D:\CA NHAN\A.WEB_HP\tutam-mobile` để đồng bộ vào `android/app/src/main/assets/public/` và `ios/App/App/public/`.
  - Cập nhật nhật ký phiên tại `docs/session-logs/`.
