# Kế hoạch chuẩn hóa từ ngữ, văn phong và bổ sung nội dung phần Tìm hiểu (Lễ Phật)

> **Dành cho triển khai:** Thực hiện theo từng pha (lập chuẩn từ điển thuật ngữ → nghiên cứu & xác minh truyện linh ứng trên Internet → cập nhật test TDD → biên tập `buddha-profiles.json` / `buddhas.json` → kiểm tra và đồng bộ mobile). Không tự ý thay đổi nguyên văn kinh điển đã ghim hash trong `tests/unit/practice/buddha-profiles.test.ts`.

**Mục tiêu:** Chuẩn hóa toàn bộ thuật ngữ Phật học, chính tả, danh xưng và văn phong trong phần **Tìm hiểu** của công cụ **Lễ Phật** (14 vị Phật và Bồ Tát), đồng thời bổ sung nội dung giáo lý chuyên sâu theo từng vị và các câu chuyện cảm ứng/linh ứng có nguồn gốc xác thực từ Internet và kinh tạng truyền thống.

**Phạm vi dữ liệu & kiến trúc:**
- Nguồn dữ liệu chính: `src/lib/data/buddha-profiles.json` (14 hồ sơ × 6 mục/vị) và `src/lib/data/buddhas.json` (danh sách 14 vị, danh hiệu xưng niệm, mô tả ngắn).
- Giao diện & i18n liên quan: `src/lib/i18n/buddha-profile-ui.ts`, `src/lib/components/practice/le-phat/BuddhaProfileDialog.svelte`, `src/lib/components/practice/le-phat/LePhatScreen.svelte`.
- Kiểm thử hiện có: `tests/unit/practice/buddha-profiles.test.ts` (11 test cases hiện đang PASS).
- **Ngân sách D1 & mạng:** **0 HTTP request, 0 lượt gọi D1, 0 SQL** (dữ liệu đóng gói cục bộ trong app bundle và bản build offline Capacitor).

---

## 1. Hiện trạng qua kiểm tra trực tiếp

Qua đối chiếu `src/lib/data/buddhas.json`, `src/lib/data/buddha-profiles.json`, `src/lib/i18n/buddha-profile-ui.ts`, `BuddhaProfileDialog.svelte` và `tests/unit/practice/buddha-profiles.test.ts`:

### 1.1. Bất nhất về danh xưng & thuật ngữ
1. **Lệch tên giữa `buddhas.json` và `buddha-profiles.json` ở 4 vị:**
   - `duoc-su`: `"Đức Phật Dược Sư"` (`buddhas.json`) vs `"Đức Phật Dược Sư Lưu Ly Quang Như Lai"` (`buddha-profiles.json`).
   - `di-lac`: `"Di Lặc Tôn Phật"` (`buddhas.json`) vs `"Bồ-tát Di Lặc"` (`buddha-profiles.json`).
   - `nhat-quang`: `"Nhật Quang Biến Chiếu Bồ Tát"` (`buddhas.json`) vs `"Nhật Quang Bồ Tát"` (`buddha-profiles.json`).
   - `nguyet-quang`: `"Nguyệt Quang Biến Chiếu Bồ Tát"` (`buddhas.json`) vs `"Nguyệt Quang Bồ Tát"` (`buddha-profiles.json`).
2. **Lệch danh hiệu `Tỳ Lô Giá Na` / `Tỳ Lô Xá Na`:**
   - `buddhas.json` dùng `"Nam Mô Thanh Tịnh Pháp Thân Tỳ Lô Giá Na Phật"`.
   - `buddha-profiles.json` mục `name-benefits` của `ty-lo-gia-na` viết `"Nam mô Thanh Tịnh Pháp Thân Tỳ Lô Xá Na Phật"` (đang được ghim trong `tests/unit/practice/buddha-profiles.test.ts:36`).
3. **Bất nhất chính tả & cách viết thuật ngữ Phật học trong văn bản biên tập (ngoài trích dẫn nguyên văn):**
   - Cách viết hoa/gạch nối: `Bồ Tát` vs `Bồ-tát` vs `Bồ tát`; `Bồ-đề` vs `Bồ Đề` vs `bồ-đề`; `Niết-bàn` vs `Niết Bàn`; `Đà-la-ni` vs `Đà La Ni` vs `đà-la-ni`; `Nam Mô` vs `Nam mô`; `Tam Bảo` vs `Tam bảo`; `Chánh pháp` vs `chánh pháp`.
   - Từ Hán-Việt song hành chưa thống nhất trong phần diễn giải: `chúng sinh` vs `chúng sanh`, `vãng sinh` vs `vãng sanh`, `trí tuệ` vs `trí huệ`, `Thanh văn` vs `Thinh Văn`, `nhất tâm` vs `một lòng`.
   - Tiêu đề mục chưa đồng bộ giữa 14 hồ sơ và `sectionLabels` trong `buddha-profile-ui.ts` (`Phát tâm ban đầu` / `Nhân duyên phát tâm` vs `Phát nguyện ban đầu`; `Công đức niệm danh hiệu` vs `Lợi ích xưng niệm`; `Đại nguyện` vs `Đại nguyện và công hạnh`; `Thần chú và đà-la-ni` vs `Thần chú và đà-la-ni liên quan`).
   - 3 vị (`thich-ca-mau-ni`, `ty-lo-gia-na`, `hu-khong-tang`) chưa có dòng chuẩn hóa câu xưng niệm ở cuối mục 4 theo cùng mẫu hoặc cần thống nhất quy tắc rõ ràng (hiện được ngoại lệ riêng ở `buddha-profiles.test.ts:26-28`).

### 1.2. Lỗi chính tả, văn phong & vấn đề trích nguồn
1. **Lỗi chính tả nghiêm trọng cần sửa ngay:**
   - `thich-ca-mau-ni` (mục `su-tich-cam-ung`): viết nhầm `"Đề-bà-đạt-đa vì dâm tâm muốn đoạt quyền lãnh đạo Tăng đoàn"` → phải sửa thành **`dã tâm`**.
   - `van-thu-su-loi` (mục `su-tich-cam-ung`): lặp từ `"thân hình tiều tụy tiều tụy"`.
   - `hu-khong-tang` (mục `su-tich-cam-ung`, `notes`): lẫn ký tự Hán-Nhật `"Kōbō Daishi Gyō状"`.
2. **Văn phong chưa chuẩn mực Phật học:**
   - Nhiều đoạn ở mục `su-tich-cam-ung` dùng văn phong giật gân, tả cảnh máu mủ/bạo lực thái quá hoặc khẩu ngữ hiện đại (ví dụ: `"xông đến mổ túi bụi"`, `"chạy thục mạng"`, `"rơi lệ sụp lạy"`, `"bùn lầy hàng chục mét"`, `"phát ban độc rồi lở loét hoại tử chảy máu mủ hôi tanh"`). Cần biên tập lại theo văn phong Phật giáo trang nghiêm, từ hòa, sáng rõ, mạch lạc.
3. **Nguồn truyện cảm ứng cần kiểm chứng lại trên Internet:**
   - Một số tên sách/truyện đang ghi trong `buddha-profiles.json` có dấu hiệu không chuẩn xác hoặc chưa đối chiếu được nguồn văn bản thực (ví dụ: `"Dược Sư Cảm Ứng Dị Thảo"`, `"Dược Sư Diên Thọ Cảm Ứng Lục"`, `"Kinh Quán Dược Vương Dược Thượng Cảm Ứng Lục"`, `"Quán Âm Từ Hỷ Cảm Ứng Ký"`, `"Hư Không Tạng Bồ Tát Thần Chú Kinh Cảm Ứng Ký"`, `"Tịnh Độ Cảm Ứng Ký"`...). Cần tra cứu Internet để kiểm chứng từng truyện: truyện nào có thật trong kinh tạng/cảm ứng lục uy tín thì chuẩn hóa đúng tên sách và chi tiết; truyện nào không có nguồn xác thực thì thay thế bằng câu chuyện linh ứng có thật, nổi tiếng, tra cứu được rõ ràng.

### 1.3. Các mục còn mỏng nội dung cần bổ sung theo từng vị
- Mức độ chi tiết giữa 14 vị hiện không đều:
  - Nhóm còn mỏng ở mục 1–4 (chỉ 2–3 đoạn ngắn): `ty-lo-gia-na`, `duoc-su`, `di-lac`, `hu-khong-tang`, `nhat-quang`, `nguyet-quang`.
  - Nhóm cần đào sâu thêm nét đặc thù giáo lý, hình tượng biểu pháp, công hạnh thực tập và câu chuyện linh ứng: cả 14 vị.
- **Lưu ý hiển thị UI (`BuddhaProfileDialog.svelte`):**
  - Hiện component này bỏ qua `section.notes` (không render ra giao diện) và mọi `<p>` đều `text-align: justify` nên các đoạn kệ xuống dòng bằng `\n` (ở `thich-ca-mau-ni`, `van-thu-su-loi`, `quan-the-am`) bị dồn thành một dòng khi hiển thị. Nếu muốn sửa CSS/component để căn giữa bài kệ theo `GEMINI.md` mục 4.4 hoặc hiển thị `section.notes`, cần trình người dùng duyệt UI trước khi sửa code Svelte (hoặc giữ nguyên UI nếu chỉ cập nhật nội dung JSON).

---

## 2. Quy chuẩn thống nhất trước khi biên tập (Checklist từ ngữ & văn phong)

Áp dụng cho toàn bộ phần văn xuôi biên tập (giữ nguyên 100% nguyên văn kinh điển trích dẫn trực tiếp đã có trong app):

| Hạng mục | Quy chuẩn thống nhất | Ngoại lệ bắt buộc |
|---|---|---|
| Danh xưng Phật / Bồ Tát | Thống nhất `Đức Phật ...` và `... Bồ Tát` (viết hoa `Bồ Tát`, không dùng `Bồ-tát`, `Bồ tát`) ở `name` và văn bản diễn giải | Nguyên văn trích kinh (HT Thích Trí Tịnh, HT Thích Trí Quảng, bản Tịnh Độ) giữ nguyên bản gốc |
| Cặp tên `buddhas.json` ↔ `buddha-profiles.json` | Đồng bộ tên hiển thị chính xác giữa danh sách chọn vị và tiêu đề hộp thoại Tìm hiểu (chốt rõ giữ tên ngắn ở thẻ chọn hay tên đầy đủ, đồng nhất cả 2 file hoặc map rõ ràng) | Kiểm tra hiển thị trên carousel mobile ~375px không bị tràn/rớt dòng xấu |
| Thuật ngữ Hán-Việt phổ thông | Văn diễn giải thống nhất: `chúng sinh`, `vãng sinh`, `sinh tử`, `Tam bảo`, `Chánh pháp`, `trí tuệ`, `Bồ-đề`, `Niết-bàn`, `Đà-la-ni`, `A-la-hán`, `Ba-la-mật`, `Sa-môn` | Nguyên văn kinh cổ giữ `chúng sanh`, `trí huệ`, `vãng sanh` đúng bản dịch gốc |
| Danh hiệu xưng niệm | Thống nhất viết hoa `Nam Mô ...` đồng bộ với `buddhas.json`; giải quyết sai khác `Tỳ Lô Giá Na` vs `Tỳ Lô Xá Na` (nêu rõ giải thích 2 cách phiên âm ở mục Công đức, giữ thống nhất câu niệm chính) | Cập nhật test `buddha-profiles.test.ts` tương xứng khi chốt câu xưng niệm chuẩn |
| Văn phong | Trang nghiêm, thuần Việt Phật học, sáng rõ, tránh từ ngữ giật gân/thô tục/cảm thán thái quá; không dùng `...` hoặc `…`, không chèn URL, bỏ ký hiệu `(C)` | Chú thích nguồn chỉ ghi tên tác phẩm, quyển/phẩm, dịch giả uy tín |
| Định dạng ngoặc đơn | Mọi nội dung trong `(...)` tự động in nghiêng bởi `BuddhaProfileDialog.svelte` — chỉ dùng ngoặc đơn cho chú thích Phạn ngữ, năm lịch sử, tên phẩm/quyển, hoặc chỉ dẫn ngắn gọn | Không lồng ngoặc trong ngoặc |

---

## 3. Kế hoạch nội dung bổ sung chi tiết cho từng vị (14 vị)

### Nhóm 1: Ngũ Phương / Tam Thân & Tịnh Độ / Lưu Ly

1. **`thich-ca-mau-ni` — Đức Phật Thích Ca Mâu Ni**
   - *Chuẩn hóa & sửa lỗi:* Sửa `"dâm tâm"` → `"dã tâm"` trong tích Voi say Nalagiri; rà soát thống nhất `chúng sinh` / `Tam bảo` trong văn diễn giải (giữ nguyên trích dẫn Pháp Hoa phẩm 2, Tứ Hoằng Thệ Nguyện).
   - *Bổ sung nội dung:* Làm rõ **Bát tướng thành đạo** (đủ 8 tướng thay vì chỉ liệt kê 6 trong ghi chú), bổ sung giáo lý cốt lõi (Tứ Diệu Đế, Bát Chánh Đạo, Duyên khởi) và ý nghĩa thực hành Giới - Định - Tuệ tại gia.
   - *Truyện linh ứng (tìm & đối chiếu Internet):* Giữ và chuẩn hóa văn phong tích **Aṅgulimāla (Vô Não)** (Trung Bộ 86), **Voi say Nalagiri** (Luật tạng Cullavagga), **Thiền sư Khương Tăng Hội cầu Xá-lợi** (Lương Cao Tăng Truyện q.1); xem xét bổ sung thêm 1 tích ứng nghiệm nổi tiếng trong kinh sử (ví dụ: tích Ngài Huyền Trang / Pháp Hiển chiêm bái thánh tích Bồ-đề Đạo Tràng hoặc tích đảnh lễ Xá-lợi Phật).

2. **`a-di-da` — Đức Phật A Di Đà**
   - *Chuẩn hóa:* Giữ nguyên tuyệt đối 24 nhóm / 48 đại nguyện (SHA-256 đã ghim trong test). Rà soát các mục còn lại đồng bộ `vãng sinh`, `Bồ Tát`, `Chánh pháp`.
   - *Bổ sung nội dung:* Bổ sung phân tích ý nghĩa **Tam Thánh Tây Phương**, sự tương quan giữa **Tự lực và Tha lực**, giải thích **Cửu phẩm liên hoa** (Thượng/Trung/Hạ phẩm) và phương pháp **Thập niệm ký số** của Ngài Ấn Quang để người mới dễ thực hành.
   - *Truyện linh ứng (tìm & đối chiếu Internet):* Giữ và tinh chỉnh văn phong tích **Sơ Tổ Huệ Viễn** (Lương Cao Tăng Truyện q.6), kiểm chứng lại chi tiết tích **Trương Chung Quỳ** (Tịnh Độ Thánh Hiền Lục) và tìm bổ sung thêm 1 tích vãng sinh xác thực (như trường hợp ghi chép trong *Tịnh Độ Thánh Hiền Lục* hoặc *Ấn Quang Đại Sư Văn Sao* đã được đối chiếu trên Internet).

3. **`ty-lo-gia-na` — Đức Phật Tỳ Lô Giá Na**
   - *Chuẩn hóa:* Giải quyết thống nhất `Tỳ Lô Giá Na` vs `Tỳ Lô Xá Na` (giải thích rõ sự khác biệt thuật ngữ giữa Pháp Thân Tỳ Lô Giá Na và Báo Thân Lô Xá Na theo Kinh Hoa Nghiêm & Kinh Phạm Võng). Bổ sung hướng dẫn câu xưng niệm đồng nhất với `buddhas.json`.
   - *Bổ sung nội dung:* Mở rộng mục **Đại nguyện** và **Công đức niệm danh hiệu** (hiện rất mỏng, chỉ 2 đoạn/mục): bổ sung ý nghĩa **Thập Huyền Môn**, cảnh giới **Trùng Trùng Duyên Khởi** của Hoa Nghiêm, và cách quán chiếu **"Tâm, Phật, Chúng sinh tam vô sai biệt"** trong đời sống.
   - *Truyện linh ứng (tìm & đối chiếu Internet):* Kiểm chứng lại tích **Thiền sư Minh Huệ (Myōe Shōnin) và Quang Minh Sa** (*Kōmyō Shingon* — tra nguồn Nhật Bản/Phật học chính xác về tên tài liệu & chi tiết); thay thế hoặc kiểm chứng tích vùng Toganoo; tìm thêm tích cảm ứng liên quan Kinh Hoa Nghiêm / Đại Nhật Như Lai (như tích **Ngài Pháp Tạng / Đỗ Thuận** hoặc cảm ứng **Quang Minh Chân Ngôn** có nguồn sử liệu rõ ràng).

4. **`duoc-su` — Đức Phật Dược Sư**
   - *Chuẩn hóa:* Đồng nhất tên giữa `buddhas.json` và `buddha-profiles.json`. Giữ nguyên tuyệt đối 12 đại nguyện của Trưởng lão HT Thích Trí Quảng (SHA-256 đã ghim trong test).
   - *Bổ sung nội dung:* Bổ sung chi tiết **Thất Phật Dược Sư** (bối cảnh Đông Phương Tịnh Lưu Ly), ý nghĩa **12 Đại Tướng Dược Xoa** và **nghi thức 49 ngọn đèn / ngũ sắc thần phan** theo đúng tinh thần giải nạn trong *Kinh Dược Sư* (giải thích tránh mê tín dị đoan, nhấn mạnh y khoa + tâm từ + giữ giới).
   - *Truyện linh ứng (tìm & đối chiếu Internet):* Rà soát và **thay thế các nguồn không xác thực** (`Dược Sư Cảm Ứng Lục`, `Kinh Dược Sư Cảm Ứng Lịch Đại Thực Lục` với các đoạn mô tả bệnh tật quá rùng rợn). Tìm trên Internet các truyện cảm ứng trì tụng *Kinh Dược Sư* có nguồn xác thực (ví dụ từ các tập *Dược Sư Kinh Cảm Ứng*, *Ấn Quang Đại Sư Văn Sao*, *Hoằng Nhất Đại Sư* giảng giải).

### Nhóm 2: Bốn vị Đại Bồ Tát Tứ Đại Danh Sơn

5. **`quan-the-am` — Quán Thế Âm Bồ Tát**
   - *Chuẩn hóa:* Giữ nguyên văn trích *Phẩm Phổ Môn* và *10 lời nguyện Kinh Đại Bi* (được test bảo vệ). Đồng bộ `Quán Thế Âm` / `Quán Tự Tại`.
   - *Bổ sung nội dung:* Bổ sung **Nhĩ Căn Viên Thông** (*Kinh Thủ Lăng Nghiêm*, quyển 6 — *Phản văn văn tự tính, tính thành vô thượng đạo*), giải thích ý nghĩa **Thiên Thủ Thiên Nhãn** (nghìn mắt soi thấy, nghìn tay cứu giúp) và hạnh **Thí Vô Úy** trong gia đình/công việc.
   - *Truyện linh ứng (tìm & đối chiếu Internet):* Kiểm chứng **truyện Lưu Bá Hưng** trong *Tân Biên Quán Âm Linh Cảm Lục* và thay/kiểm chứng **truyện thư sinh họ Tào** (*Quán Âm Từ Hỷ Cảm Ứng Ký*); bổ sung thêm các tích nổi tiếng xác thực từ *Quán Âm Linh Cảm Lục* (như tích **Tôn Kính Đức** thoát đao hình nhờ Kinh Cao Vương Quán Thế Âm trong *Bắc Sử* / *Pháp Uyển Châu Lâm*, hoặc tích **Phổ Đà Sơn**).

6. **`dai-the-chi` — Đại Thế Chí Bồ Tát**
   - *Chuẩn hóa:* Giữ nguyên trích dẫn *Kinh Thủ Lăng Nghiêm* (được test bảo vệ). Thống nhất cách viết `Vô Sanh Pháp Nhẫn` / `Vô Sinh Pháp Nhẫn` trong phần diễn giải.
   - *Bổ sung nội dung:* Phân tích sâu pháp tu **"Đô nhiếp lục căn, tịnh niệm tương kế"** và hình ảnh **"Hương Quang Trang Nghiêm"** trong *Niệm Phật Viên Thông*; làm rõ vai trò song hành Trí Tuệ (Đại Thế Chí) và Từ Bi (Quán Thế Âm).
   - *Truyện linh ứng (tìm & đối chiếu Internet):* Kiểm chứng tích **Trương Hòa** & **mẹ Thiền sư Pháp Chiếu**; tìm bổ sung sự tích **Đại sư Ấn Quang** (Tổ thứ 13 Tịnh Độ Tông, được tôn kính là hóa thân Bồ Tát Đại Thế Chí — từ *Ấn Quang Đại Sư Vĩnh Tư Tập*) và các tích cảm ứng Niệm Phật Viên Thông có nguồn chính sử.

7. **`dia-tang-vuong` — Địa Tạng Vương Bồ Tát**
   - *Chuẩn hóa:* Giữ nguyên 4 đoạn nguyện verbatim từ `dia-tang-legacy.json` (được test bảo vệ). Rà soát thống nhất từ ngữ diễn giải.
   - *Bổ sung nội dung:* Bổ sung hành trạng **Ngài Kim Kiều Giác** (vương tử nước Tân La sang tu tại núi Cửu Hoa Sơn, được tôn xưng là hóa thân Địa Tạng Vương Bồ Tát) và giải thích sâu **chữ Hiếu trong đạo Phật** gắn với **tháng Bảy Vu Lan / siêu độ cửu huyền thất tổ** và chuyển hóa oán thân trái chủ theo Chánh pháp.
   - *Truyện linh ứng (tìm & đối chiếu Internet):* Kiểm chứng tích **Khang Độc Thính** & **thợ gốm Cửu Hoa Sơn** trong *Địa Tạng Bồ Tát Linh Cảm Lục* / *Cửu Hoa Sơn Chí*; tìm và bổ sung các tích xác thực nổi tiếng trong *Địa Tạng Bồ Tát Bổn Nguyện Linh Cảm Lục*.

8. **`van-thu-su-loi` — Văn Thù Sư Lợi Bồ Tát**
   - *Chuẩn hóa:* Sửa lỗi lặp chữ `"tiều tụy tiều tụy"`, chuẩn hóa thuật ngữ Bát-nhã, Tánh Không, Tam muội.
   - *Bổ sung nội dung:* Bổ sung tích **Bồ Tát Văn Thù vấn bệnh Cư sĩ Duy Ma Cật** (*Kinh Duy Ma Cật* — Nhất Thiết Trí & Bất Nhị Pháp Môn) và vai trò dẫn đạo **Thiện Tài Đồng Tử** trong *Kinh Hoa Nghiêm*; giải thích ý nghĩa 5 đỉnh Ngũ Đài Sơn.
   - *Truyện linh ứng (tìm & đối chiếu Internet):* Kiểm chứng tích **Tháp Phát Kế (Bần nữ khất trai)** trong *Ngũ Đài Sơn Chí* / *Thanh Lương Sơn Chí*, tích **Phật Đà Ba Lợi** hoặc **Hàn Sơn - Thập Đắc** gặp Bồ Tát Văn Thù ở Ngũ Đài Sơn (*Tống Cao Tăng Truyện* / *Phật Tổ Thống Ký*), thay thế/kiểm chứng tích Huệ Chiếu cho đúng sử liệu.

9. **`pho-hien` — Phổ Hiền Bồ Tát**
   - *Chuẩn hóa:* Giữ nguyên tuyệt đối 47 đoạn Mười Đại Hạnh Nguyện (SHA-256 đã ghim trong test). Rà soát chính tả phần tiểu sử, lợi ích, thần chú.
   - *Bổ sung nội dung:* Giải thích chiều sâu ứng dụng **Mười Đại Hạnh Nguyện Vương** cho người cư sĩ hiện đại (cách thực hành *Tùy hỷ công đức*, *Thỉnh chuyển pháp luân*, *Hằng thuận chúng sinh* trong gia đình và công sở) và ý nghĩa **Pháp Hoa Tam Muội** trong *Kinh Pháp Hoa phẩm 28*.
   - *Truyện linh ứng (tìm & đối chiếu Internet):* Kiểm chứng tích **Nam Nhạc Tuệ Tư** (*Tục Cao Tăng Truyện* / *Phật Tổ Thống Ký*), hiện tượng **Nga Mi Bảo Quang** (*Nga Mi Sơn Chí*), và tìm bổ sung tích cảm ứng trì tụng *Kinh Pháp Hoa* / *Phổ Hiền Hạnh Nguyện* từ nguồn lịch sử Phật giáo.

### Nhóm 3: Đức Phật Tương Lai & Các vị Đại Bồ Tát chuyên đức

10. **`di-lac` — Di Lặc Tôn Phật**
    - *Chuẩn hóa:* Sửa `"Bồ-tát Di Lặc"` thành `"Di Lặc Tôn Phật"` (hoặc thống nhất rõ với `buddhas.json`), sửa mọi `"Bồ-tát"` → `"Bồ Tát"`.
    - *Bổ sung nội dung:* Mở rộng mục **Đại nguyện** và **Công đức niệm danh hiệu** (hiện rất mỏng): bổ sung mô tả chi tiết **Long Hoa Tam Hội** (ý nghĩa 3 hội độ chúng sinh có duyên với Phật Thích Ca), **Tam Pháp Ấn** trong **Kinh Di Lặc Thượng Sanh / Hạ Sanh**, bài kệ **Bố Đại Hòa Thượng** và ý nghĩa tu tâm **Hoan Hỷ - Bao Dung - Hỷ Xả** (Tứ Vô Lượng Tâm).
    - *Truyện linh ứng (tìm & đối chiếu Internet):* Kiểm chứng tích **Bố Đại Hòa Thượng Khế Thử** (*Tống Cao Tăng Truyện* q.21), **Đại sư Huyền Trang** (*Đại Từ Ân Tự Tam Tạng Pháp Sư Truyện* q.10), **Trưởng lão Hư Vân** (biến cố Vân Môn trong *Hư Vân Niên Phổ*); bổ sung thêm tích **Vô Trước - Thế Thân** lên cung Đâu Suất thỉnh Bồ Tát Di Lặc thuyết *Du Già Sư Địa Luận* (sử liệu *Đại Đường Tây Vực Ký*).

11. **`duoc-vuong` — Dược Vương Bồ Tát**
    - *Chuẩn hóa:* Giữ nguyên trích dẫn phẩm Trì thứ 13 *Kinh Pháp Hoa* (được test bảo vệ). Thống nhất cách gọi tên phẩm, thuật ngữ.
    - *Bổ sung nội dung:* Bổ sung ý nghĩa sâu xa của hạnh **Nhất Thiết Chúng Sinh Hỷ Kiến đốt thân/cánh tay cúng dường** (*Kinh Pháp Hoa* phẩm 23 — nhấn mạnh nghĩa biểu pháp buông xả chấp thân, không khuyến khích tự hại thân xác), và sự phối hợp giữa **Dược Vương & Dược Thượng Bồ Tát**.
    - *Truyện linh ứng (tìm & đối chiếu Internet):* Kiểm chứng và **thay thế nguồn chưa xác thực** (`Kinh Quán Dược Vương Dược Thượng Cảm Ứng Lục` với Lý Quýnh; kiểm chứng tích Pháp sư Tăng Duệ trong *Pháp Hoa Truyền Ký* q.6). Tìm trên Internet các truyện cảm ứng trì tụng phẩm *Dược Vương Bồ Tát Bổn Sự* hoặc danh hiệu Bồ Tát Dược Vương từ nguồn *Pháp Hoa Kinh Truyền Ký*, *Tục Cao Tăng Truyện* hoặc *Pháp Uyển Châu Lâm*.

12. **`hu-khong-tang` — Hư Không Tạng Bồ Tát**
    - *Chuẩn hóa:* Bổ sung/thống nhất câu xưng niệm chuẩn hoặc giữ nhất quán với `buddhas.json` (`Nam Mô Hư Không Tạng Bồ Tát` vs `Nam mô Đại Bi Hư Không Tạng Bồ Tát`). Sửa lỗi ký tự `Gyō状` trong `notes`.
    - *Bổ sung nội dung:* Mở rộng mục **Phát tâm ban đầu**, **Đại nguyện** (hiện chỉ 2 đoạn) với nội dung **Phép Sám Hối và Tịnh Hóa năm căn tội nặng** trong *Kinh Hư Không Tạng Bồ Tát* (T405), ý nghĩa **Ngọc Như Ý & Bảo Kiếm** (Phước - Trí song tu), và cách tu **Cầu Văn Trì Pháp** đúng chánh niệm.
    - *Truyện linh ứng (tìm & đối chiếu Internet):* Kiểm chứng kỹ tích **Đại sư Không Hải (Kūkai)** tại hang Mikurodo (*Tam Giáo Chỉ Quy / Sangō Shiiki*); kiểm chứng hoặc thay thế tích **học tăng Đạo Tuyên** (`Hư Không Tạng Bồ Tát Thần Chú Kinh Cảm Ứng Ký` — tra cứu nguồn chính xác để tránh gán nhầm tên Luật tổ Đạo Tuyên).

13. **`nhat-quang` — Nhật Quang Biến Chiếu Bồ Tát**
    - *Chuẩn hóa:* Đồng nhất tên giữa `buddhas.json` và `buddha-profiles.json`. Rà soát văn phong song song với `nguyet-quang`.
    - *Bổ sung nội dung:* Mở rộng mục **Tiểu sử**, **Phát tâm**, **Đại nguyện** (hiện chỉ 2–3 đoạn rất ngắn): giải thích mối liên hệ giữa **Nhật Quang Biến Chiếu** và **Nhật Luân Tam Muội / Trí Tuệ Quang Minh** trong *Kinh Dược Sư* và *Kinh Đại Bi Tâm Đà La Ni*, ý nghĩa hộ trì hành giả trì chú Đại Bi (lời thệ phát trong *Đại Bi Tâm Đà La Ni Kinh*).
    - *Truyện linh ứng (tìm & đối chiếu Internet):* Kiểm chứng và **thay thế các nguồn không xác thực** (`Dược Sư Linh Cảm Ký` với Trịnh Đạo Quang, `Dược Sư Diên Thọ Cảm Ứng Lục` với thôn Lạc Bình). Tìm trên Internet các câu chuyện cảm ứng xác thực gắn với Nhật Quang Bồ Tát / Nhật Quang Bồ Tát Đà-la-ni trong *Đại Bi Tâm Đà La Ni* và pháp môn Dược Sư.

14. **`nguyet-quang` — Nguyệt Quang Biến Chiếu Bồ Tát**
    - *Chuẩn hóa:* Đồng nhất tên giữa `buddhas.json` và `buddha-profiles.json`.
    - *Bổ sung nội dung:* Mở rộng mục **Tiểu sử**, **Phát tâm**, **Đại nguyện** (hiện rất ngắn): giải thích ý nghĩa **Thanh Lương Nguyệt Quang** (ánh trăng mát dịu dập tắt nhiệt não tham sân si), vai trò song thủ **Nhật - Nguyệt** (Trí Tuệ - Từ Bi) trợ hóa Đức Phật Dược Sư, và lời thệ hộ trì người trì chú Đại Bi trong *Kinh Đại Bi Tâm Đà La Ni*.
    - *Truyện linh ứng (tìm & đối chiếu Internet):* Kiểm chứng và **thay thế các nguồn không xác thực** (`Dược Sư Cảm Ứng Dị Thảo` với Thẩm Uyển, `Phật Môn Cảm Ứng Truyện` với tướng quân họ Triệu). Tìm trên Internet các truyện cảm ứng xác thực về Nguyệt Quang Bồ Tát / Nguyệt Quang Bồ Tát Đà-la-ni (ví dụ trong *Kinh Nguyệt Quang Bồ Tát*, *Đại Bi Tâm Đà La Ni* hoặc các tập cảm ứng Dược Sư chính thống).

---

## 4. Lộ trình thực hiện theo từng bước (TDD & Kiểm soát chất lượng)

### Pha 1: Chốt quy ước thuật ngữ & Rà soát hiển thị (trước khi tìm/sửa dữ liệu)
1. **Chốt quyết định với người dùng về 3 điểm nhỏ:**
   - Cách đồng nhất tên ở 4 vị (`duoc-su`, `di-lac`, `nhat-quang`, `nguyet-quang`) và cách đọc `Tỳ Lô Giá Na` vs `Tỳ Lô Xá Na` ở câu xưng niệm.
   - Có muốn đồng thời chuẩn hóa UI nhỏ trong `BuddhaProfileDialog.svelte` (hiển thị `section.notes` và căn giữa đoạn thơ/kệ có `\n` theo `GEMINI.md` mục 4.4) hay **chỉ sửa nội dung dữ liệu**? *(Nếu sửa UI thì cần duyệt mockup theo mục 4.1 của `GEMINI.md` trước khi code.)*
   - Tiêu chí độ dài mỗi hồ sơ: số lượng câu chuyện linh ứng mục tiêu (ví dụ **2–3 câu chuyện xác thực mỗi vị**, tổng 28–42 truyện ngắn gọn, sâu sắc, đủ nguồn).

### Pha 2: Nghiên cứu Internet & Xác minh nguồn truyện linh ứng
1. Sử dụng công cụ tìm kiếm web tra cứu cho từng vị (chia theo 3 nhóm trên):
   - Đối chiếu lại các câu chuyện hiện có xem truyện nào có xuất xứ thực (tên tác phẩm, quyển/tập, nhân vật, triều đại).
   - Tìm bổ sung các câu chuyện linh ứng nổi tiếng, được cộng đồng Phật tử tin nhận rộng rãi (từ *Quán Âm Linh Cảm Lục*, *Tịnh Độ Thánh Hiền Lục*, *Ấn Quang Đại Sư Văn Sao*, *Cao Tăng Truyện*, *Pháp Hoa Truyền Ký*, *Địa Tạng Bồ Tát Linh Cảm Ký*, *Kinh tạng Pāli/Hán tạng*...).
   - Tuyệt đối không chép nguyên văn dài vi phạm bản quyền hay gán nhầm tên sách; viết lại bằng văn phong Phật học chuẩn mực, ghi rõ tên tác phẩm đối chiếu trong `notes` / `references` (không chèn URL vào JSON theo quy tắc hiện hành).

### Pha 3: Cập nhật Test (TDD — Red)
1. Mở rộng `tests/unit/practice/buddha-profiles.test.ts` với các kiểm tra mới:
   - Đồng bộ `profile.name` với `buddhas.json` theo quy ước đã chốt.
   - Cấm các lỗi chính tả / từ nhạy cảm đã phát hiện (`dâm tâm`, lặp từ `tiều tụy tiều tụy`, ký tự lạ như `Gyō状`, `(C)`).
   - Kiểm tra đồng nhất thuật ngữ ở văn xuôi ngoài trích dẫn kinh điển (ví dụ không trộn lẫn `Bồ-tát` / `Bồ tát`, không có `...` hay URL).
   - Kiểm tra mỗi vị có đủ số lượng truyện linh ứng tối thiểu trong `su-tich-cam-ung` và có phần chú thích nguồn tương ứng.
   - Giữ nguyên toàn bộ kiểm tra SHA-256 nguyên văn kinh điển hiện có (`a-di-da`, `pho-hien`, `duoc-su`, `dia-tang-vuong`, `quan-the-am`, `duoc-vuong`, `thich-ca-mau-ni`, `dai-the-chi`).
2. Chạy `npx vitest run --config tests/unit/vitest.config.ts tests/unit/practice/buddha-profiles.test.ts` để xác nhận các test mới FAIL trước khi sửa dữ liệu.

### Pha 4: Biên tập chuẩn hóa & Bổ sung nội dung (Green)
1. Cập nhật `src/lib/data/buddhas.json` (nếu cần đồng nhất tên/mô tả ngắn), `src/lib/i18n/buddha-profile-ui.ts` (nếu đồng bộ nhãn mục lục), và `src/lib/data/buddha-profiles.json` theo từng nhóm vị (chia làm 3 đợt để kiểm soát kỹ từng câu chữ).
2. Tự rà soát chéo toàn bộ JSON:
   - Kiểm tra lại sự mạch lạc, tôn kính, không trùng lặp ý giữa 6 mục của từng vị.
   - Đảm bảo không làm thay đổi bất kỳ ký tự nào trong các đoạn kinh nguyên văn đã ghim hash.

### Pha 5: Kiểm tra thực tế & Đồng bộ Native (Verification & Sync)
1. Chạy lại `npx vitest run --config tests/unit/vitest.config.ts tests/unit/practice/buddha-profiles.test.ts` → toàn bộ PASS.
2. Chạy `npm run check` (SvelteKit & TypeScript check) và `npm run test:unit`.
3. Chạy `npm run build` để kiểm tra build web và bundle offline.
4. Theo quy tắc mục 0.12 của `GEMINI.md`: chạy `npm run build:mobile` để đồng bộ mã nguồn web mới nhất sang `android/app/src/main/assets/public/` và `ios/App/App/public/`.
5. Ghi nhật ký bàn giao tại `docs/session-logs/` và báo cáo kết quả thực tế cho người dùng.

---

## 5. Rủi ro cần lưu ý khi triển khai
- **Vỡ test hash kinh điển:** Các test ở `tests/unit/practice/buddha-profiles.test.ts:47, 58, 75, 86, 145` kiểm tra chính xác từng ký tự/SHA-256 của trích dẫn kinh A Di Đà, Dược Sư, Phổ Hiền, Địa Tạng, Pháp Hoa, Thủ Lăng Nghiêm → tuyệt đối không tự ý sửa dấu câu hoặc chính tả bên trong các đoạn trích nguyên văn đó.
- **Kích thước bundle mobile:** Bổ sung nội dung cho 14 vị cần viết súc tích, giàu giá trị tu học (ước lượng tăng nhẹ ~30–60 KB JSON), tránh kể lan man quá dài làm nặng file tĩnh offline.
- **Độ xác thực của truyện linh ứng:** Không lấy các truyện truyền miệng vô căn cứ trên mạng xã hội; ưu tiên nguồn kinh điển, Cao Tăng Truyện, Tịnh Độ Thánh Hiền Lục, Quán Âm Linh Cảm Lục, các bản dịch/giảng giải của chư Tôn đức uy tín.
