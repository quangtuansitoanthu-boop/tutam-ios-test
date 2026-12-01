# Kế Hoạch Triển Khai Nâng Cấp Ứng Dụng — Tu tập Phật pháp

> **Dự án:** Ứng dụng Tu tập Phật pháp (Svelte 5 Runes, Capacitor 7, Cloudflare D1/R2)  
> **Ngày lập kế hoạch:** 07/11/2026 (Giờ Việt Nam)  
> **Trạng thái:** Đã được phép triển khai; người dùng bỏ bước duyệt UI tiếp theo, giữ giao diện/component hiện có. Đã kiểm tra local và sync Android/iOS; chưa deploy production/chưa phát hành.  

---

## I. TỔNG QUAN & BỐI CẢNH

Sau quá trình kiểm tra toàn diện ứng dụng với kết quả **100% PASS** (> 3.180 tests, 0 lỗi Svelte/TypeScript), kế hoạch này tổng hợp toàn bộ các quyết định thống nhất về các tính năng tu tập chuyên sâu, nội dung tác giả và tài liệu hướng dẫn cho **ứng dụng Tu tập Phật pháp**:

1. **Hạng mục 1:** Nhịp Mõ Tụng Tự Động Cho Chuỗi Hạt Niệm Phật (*Mindful Metronome / Auto Rhythm*).
2. **Hạng mục 2:** Sổ Quán Chiếu & Sám Hối Thiện Ác Hằng Ngày (*Daily Mindful Journal & Community Repentance* — gồm cơ chế Biệt danh ẩn danh và Lời cầu nguyện tiêu trừ nghiệp chướng).
3. **Hạng mục 3:** Khóa Lễ Hằng Ngày Liền Mạch (*Custom Daily Practice Routine* — có tùy chọn các bản Hồi Hướng mẫu và tùy chỉnh bài hồi hướng theo ý nguyện).
4. **Hạng mục 4:** Cập Nhật Giới Thiệu Tác Giả & Lời Tri Ân Sâu Sắc tại **Cá Nhân $\rightarrow$ Giới thiệu về tác giả** (*First-Person Author Biography & Heartfelt Tributes*).
5. **Hạng mục 5:** Cập Nhật & Bổ Sung Phần Hướng Dẫn Sử Dụng (*User Guide & Practice Documentation*).

*(Lưu ý: Tính năng Lễ Phật rảnh tay bằng cảm biến tiệm cận đã được lược bỏ theo yêu cầu).*

---

## II. CHI TIẾT CÁC HẠNG MỤC NÂNG CẤP

### 1. Hạng Mục 1: Nhịp Mõ Tụng Tự Động Cho Chuỗi Hạt (Mindful Metronome)

#### 1.1 Mục Đích & Tinh Thần Hành Trì
- Giúp hành giả có thể nhắm mắt chuyên tâm niệm Phật, quán tưởng danh hiệu Phật mà không bị phân tâm bởi thao tác chạm/vuốt màn hình.
- Rất hữu ích khi lần hạt lâu mỏi tay hoặc khi hành trì trong bóng tối tĩnh lặng.
- **Lời sách tấn tâm tu & Mục tiêu hành trì:** Đưa câu danh hiệu Phật/Bổn Tôn huân tập sâu dày vào tàng thức, chuyển từ "hữu niệm" sang "vô niệm mà niệm", đạt đến chỗ tâm Phật dung thông.

#### 1.2 Yêu Cầu Chức Năng
- Tích hợp trực tiếp vào màn hình Chuỗi Hạt Niệm Phật (`RosaryScreen.svelte`).
- Chuyển đổi linh hoạt giữa 2 chế độ:
  - **Chế độ Thủ công:** Chạm hạt / Vuốt hạt theo cách truyền thống.
  - **Chế độ Tự động gõ nhịp (Auto Metronome):** Máy tự động gõ mõ đều đặn.
- **Dòng thông điệp sách tấn tâm tu trên giao diện chế độ tự động:**
  > *"Chế độ nâng cao tự động gõ mõ, quý phật tử nhiếp tâm sâu sắc vào câu niệm phật, câu chú hoặc danh hiệu bổn tôn của quý vị vào tiềm thức để dễ bước vào cảnh giới "Bất niệm tự niệm""*
  *(Vị trí: Bố trí trang nhã ngay bên dưới cụm điều khiển nhịp mõ tự động, phông chữ mềm mại, tạo tâm thế thanh tịnh, định tĩnh cho hành giả).*
- **4 mức tốc độ gõ mõ linh hoạt theo nhịp thở & cách niệm:**
  - **Rất chậm (2 giây / 1 câu — 30 nhịp/phút):** Thích hợp niệm 6 chữ *"Nam Mô A Di Đà Phật"* chậm rãi, từng tiếng rõ ràng hoặc cho người lớn tuổi, người vừa niệm vừa quán tưởng sâu sắc.
  - **Chậm (1.5 giây / 1 câu — 40 nhịp/phút):** Thích hợp niệm 4 chữ *"A Di Đà Phật"* nhịp nhàng.
  - **Vừa (1 giây / 1 câu — 60 nhịp/phút):** Mỗi giây 1 tiếng mõ, nhịp độ phổ biến của các thời khóa đại chúng.
  - **Tinh tấn (0.75 giây / 1 câu — 80 nhịp/phút):** Thúc liễm thân tâm, tăng cường tỉnh giác, chống hôn trầm/buồn ngủ.
- Mỗi tiếng mõ gõ xuống:
  - Âm thanh mõ trầm ấm, tròn tiếng (kế thừa Web Audio API hiện có).
  - Rung phản hồi haptic nhẹ nhàng (trên thiết bị di động).
  - Hạt chuỗi tự động trôi qua tâm 1 nấc, số lượng niệm $+1$.
- **Tự động dừng chuẩn xác:** Khi hoàn thành đủ số hạt mục tiêu (108 hạt hoặc số chuỗi đã đặt), hệ thống tự động ngắt nhịp gõ, thỉnh 3 tiếng chuông ngân xả niệm và hiển thị màn hình hồi hướng công đức.

---

### 2. Hạng Mục 2: Sổ Quán Chiếu & Sám Hối Thiện Ác Hằng Ngày (Daily Mindful Journal, Repentance & Rejoicing in Merit)

#### 2.1 Mục Đích & Tinh Thần Hành Trì
- Thực hành lời dạy của Đức Phật: *"Chư ác mạc tác, chúng thiện phụng hành, tự tịnh kỳ ý"* (Không làm các việc ác, vâng làm các việc lành, giữ tâm ý thanh tịnh).
- Cuối ngày, hành giả dành 3-5 phút tĩnh lặng soi lại Ba Nghiệp (Thân - Khẩu - Ý): Dũng cảm nhìn nhận lỗi lầm để phát lồ sám hối dứt trừ, đồng thời ghi nhận việc thiện lành đã gieo tạo để tâm an lạc và nuôi dưỡng hạt giống bồ đề.
- **Ứng dụng hai hạnh nguyện thù thắng của Bồ Tát:**
  1. **Hạnh Phát Lồ Sám Hối:** Phơi bày lỗi lầm dưới danh xưng ẩn danh để tiêu trừ nghiệp chướng, đón nhận năng lượng chú nguyện hồi hướng từ đạo tràng cộng đồng.
  2. **Hạnh Tùy Hỷ Công Đức:** Chia sẻ những việc thiện lành đã làm (bố thí, trì chú, phóng sinh, phụng dưỡng cha mẹ, giúp đỡ người hoạn nạn...) để lan tỏa năng lượng từ bi, tạo thiện duyên cho toàn thể đạo hữu cùng khởi tâm tán thán, tùy hỷ công đức (trong kinh dạy: tâm tùy hỷ thiện sự của người khác hưởng trọn phần phước đức to lớn).

#### 2.2 Luồng Hoạt Động & Cơ Chế Biệt Danh Ẩn Danh (Nickname Onboarding)
1. **Khởi tạo biệt danh lần đầu vào mục Sổ Soi Tâm:**
   - Xuất hiện hộp thoại hướng dẫn: *"Đặt Biệt Danh Đồng Tu"*.
   - Thông báo minh bạch: *"Biệt danh này dùng để hiển thị khi bạn phát lồ sám hối, chia sẻ việc tốt hoặc gửi lời cầu nguyện/tùy hỷ lên cộng đồng. Mọi người sẽ hoàn toàn KHÔNG THẤY email hay tên thật của bạn. Bạn có thể sửa đổi bất cứ lúc nào."*
   - Gợi ý sẵn danh xưng trang nhã (*Diệu Âm, Phúc Trí, Người Con Phật, Đồng Tu...*) hoặc người dùng tự nhập tên riêng.
2. **Khả năng chỉnh sửa biệt danh linh hoạt:**
   - Ở đầu trang Sổ Soi Tâm, luôn có thanh hiển thị: `🪷 Biệt danh cộng đồng: [Tên của bạn] [✏️ Đổi]`.
   - Bấm `[✏️ Đổi]` để sửa tên bất kỳ lúc nào, lưu trữ cục bộ ngay lập tức.
3. **Bảo mật tuyệt đối (Zero PII - Không lộ email/tên thật):**
   - Mọi bài đăng sám hối, bài chia sẻ việc thiện và lời tương tác gửi lên cộng đồng chỉ mang duy nhất Biệt danh này.
   - Tuyệt đối không gửi email, không gửi họ tên tài khoản đăng nhập hay avatar cá nhân.

#### 2.3 Cấu Trúc Nội Dung Sổ Soi Tâm Cá Nhân & Lựa Chọn Chia Sẻ
- **Phần 1 — Nhìn Lại Lỗi Lầm & Sám Hối (Ác nghiệp cần chuyển hóa):**
  - Ghi nhận lỗi trong ngày: Khẩu nghiệp (nói dối, gắt gỏng, nói sau lưng), Thân nghiệp (nóng nảy, sát sinh vô tình), Ý nghiệp (tham lam, đố kỵ, sân giận...).
  - Đọc lời nguyện sám hối chân thành: *"Con xin chí thành phát lồ sám hối lỗi lầm hôm nay, nguyện từ nay về sau dứt hẳn không tái phạm..."*
  - **Lựa chọn:** `[ 🔒 Lưu riêng tư ]` hoặc `[ 🌐 Gửi lên cộng đồng để sám hối tiêu nghiệp ]`.
- **Phần 2 — Việc Thiện Lành Đã Làm (Thiện nghiệp cần phát huy & Tùy hỷ):**
  - Ghi nhận việc lành: Bố thí, nhẫn nhục, phóng sinh, trì tụng, phụng dưỡng cha mẹ, làm từ thiện, giúp đỡ người khó khăn...
  - Lời tùy hỷ & hồi hướng công đức đến khắp pháp giới chúng sinh.
  - **Lựa chọn:** `[ 🔒 Lưu riêng tư ]` hoặc `[ 🌸 Chia sẻ việc lành lên cộng đồng để đại chúng Tùy Hỷ Công Đức ]`.

#### 2.4 Hộp Thoại Xác Nhận Kèm Lời Dẫn Sách Tấn
- **Khi gửi bài Sám Hối lên cộng đồng:**
  > *"Khi gửi cộng đồng mọi người đều thấy được lỗi lầm của bạn và ẩn danh tên tài khoản việc đưa lên cộng đồng sám hối sẽ giúp lỗi lầm của bạn được tiêu trừ nghiệp chướng nhanh hơn."*
- **Khi chia sẻ Việc Thiện Lành lên cộng đồng:**
  > *"Khi chia sẻ việc thiện lành lên cộng đồng (với Biệt danh ẩn danh), đại chúng sẽ cùng bạn khởi tâm Tùy Hỷ Công Đức, lan tỏa năng lượng từ bi và giúp bạn cùng mọi người tăng trưởng phước huệ vô lượng."*

#### 2.5 Không Gian "Cộng Đồng Tu Học: Sám Hối & Tùy Hỷ Công Đức"
- **Bảng tin cộng đồng với 2 luồng nội dung thanh tịnh:**
  - **Tab 1: "Phát Lồ Sám Hối"** — Nơi hiển thị các bài sám hối tội lỗi ẩn danh:
    + Thẻ hiển thị: `🪷 [Biệt danh] • [Thời gian] • [Nội dung sám hối] • 📿 [Số lời cầu nguyện đã nhận]`.
    + Hành động: Bấm `[ 📿 Gửi lời cầu nguyện ]` để chú nguyện tiêu trừ nghiệp chướng cho đạo hữu (chỉ chọn mẫu Tam Bảo có sẵn, không nhập tự do).
  - **Tab 2: "Tùy Hỷ Thiện Lành"** — Nơi hiển thị các bài chia sẻ việc tốt, việc thiện sự đã làm:
    + Thẻ hiển thị: `🌸 [Biệt danh] • [Thời gian] • [Việc thiện lành] • 🪷 [Số lượt Tùy Hỷ Công Đức]`.
    + Hành động: Bấm `[ 🪷 Tùy Hỷ Công Đức ]` để tán thán (chọn mẫu tán thán: *"Nam Mô Hoan Hỷ Tạng Bồ Tát, tùy hỷ công đức lành của đạo hữu"*, *"Nguyện phước báu viên mãn, thiện căn tăng trưởng"* không nhập lời tùy hỷ tự do).
  - **Tab 3: "Bài của tôi"** — Lọc riêng toàn bộ các bài sám hối và bài việc tốt do chính người dùng gửi lên:
    + Xem lại toàn bộ lời cầu nguyện tiêu nghiệp mà đồng tu gửi cho mình.
    + Xem danh sách các đạo hữu đã hoan hỷ tán thán và bấm tùy hỷ công đức cho các việc thiện của mình.
- **Kiểm duyệt tự động & Không gian hòa hợp:**
  - Toàn bộ nội dung tương tác (lời cầu nguyện / lời tùy hỷ) đều qua bộ lọc kiểm duyệt từ ngữ nghiêm ngặt.
  - Tuyệt đối không cho phép bình luận tranh luận, công kích, mỉa mai hay phán xét, bảo đảm không gian luôn chan chứa năng lượng từ bi và thanh tịnh.

---

### 3. Hạng Mục 3: Khóa Lễ Hằng Ngày Liền Mạch (Custom Daily Practice Routine)

#### 3.1 Mục Đích & Tinh Thần Hành Trì
- Khi bước vào bàn thờ hoặc góc tu tập, hành giả thường công phu một chuỗi liên tục (Lễ Phật $\rightarrow$ Tọa thiền $\rightarrow$ Niệm Phật $\rightarrow$ Đọc bài Kệ Hồi Hướng).
- Hiện tại phải bấm thoát ra và mở từng công cụ riêng lẻ làm phân tán định tâm. Khóa lễ liền mạch kết nối tất cả thành một buổi công phu trọn vẹn.

#### 3.2 Yêu Cầu Chức Năng
- Cho phép người dùng chọn hoặc tạo thời khóa riêng (ví dụ: *Thời Khóa Sáng*, *Thời Khóa Tối*).
- Tùy chỉnh danh sách các bước hành trì:
  - Bước 1: Lễ Phật (chọn vị Phật, số lạy: 3, 12 hoặc 21 lạy).
  - Bước 2: Tọa thiền (cài đặt thời gian: 10, 15, 30 phút, nhạc chuông).
  - Bước 3: Niệm Phật (chọn danh hiệu, số chuỗi hoặc số hạt).
  - Bước 4: **Đọc Kệ Hồi Hướng (Có thể tùy chỉnh theo ý nguyện):**
    - **Cung cấp sẵn các bài Hồi hướng mẫu chuẩn mực:**
      1. *Mẫu 1: Bài Hồi Hướng trong Nghi thức Chú Đại Bi* (*"Nguyện đem công đức này, Trang nghiêm Phật Tịnh độ..."*).
      2. *Mẫu 2: Bài Hồi Hướng trong Nghi thức Chú Lăng Nghiêm* (*"Độ nhất thiết chúng sinh, Tương thử thâm tâm phụng trần sát, Thị tắc danh vi báo Phật ân..."*).
      3. *Mẫu 3: Bài Hồi Hướng trong Kinh Địa Tạng* (*"Nguyện tiêu tam chướng trừ phiền não, Nguyện đắc trí tuệ chân minh liễu, Phổ nguyện tội chướng tất tiêu trừ..."*).
    - **Tính năng Tùy Chỉnh Lời Hồi Hướng:**
      - Cho phép người dùng chỉnh sửa trực tiếp nội dung bài hồi hướng mẫu (ví dụ: điền thêm danh tánh cha mẹ cần cầu an, tên cửu huyền thất tổ hay hương linh cần cầu siêu, hoặc lời nguyện hồi hướng riêng của mình).
      - Cho phép tự viết bài hồi hướng hoàn toàn mới.
      - Ứng dụng tự động lưu lại bài hồi hướng tùy chỉnh này cho các thời khóa tiếp theo.
- Màn hình dẫn dắt toàn màn hình:
  - Thanh tiến trình hiển thị rõ ràng: `Bước 1/4` $\rightarrow$ `Bước 2/4`...
  - Khi hoàn thành bước hiện tại: Thỉnh 1 tiếng chuông ngân thanh tịnh, đếm ngược 5 giây chuẩn bị và tự động chuyển sang bước tiếp theo.
  - Cho phép người tu bấm `[ Tạm dừng ]` hoặc `[ Chuyển bước ]` nếu cần.
- Kết thúc: Ghi nhận 1 bản ghi công phu hoàn chỉnh vào tiến độ tu tập (ví dụ: *"Đã hoàn thành Thời Khóa Tối - 35 phút"*).

---

### 4. Hạng Mục 4: Cập Nhật Giới Thiệu Tác Giả & Lời Tri Ân Sâu Sắc

#### 4.1 Vị Trí Hiển Thị & Cơ Chế Hoạt Động
- **Vị trí hiển thị chính:** Mục **Cá Nhân $\rightarrow$ Giới thiệu về tác giả** (`/ca-nhan?tab=author`).
- **Vị trí phụ trợ:** Mục **Hướng Dẫn $\rightarrow$ Tác Giả** (`/huong-dan?phan=tu-hoc&muc=gioi-thieu-tac-gia`).
- **Nguồn dữ liệu:** Được định nghĩa tập trung tại `src/lib/content/guide-doctrinal-content.ts` (và bản tiếng Anh `guide-content.en.ts`). Trang `ca-nhan?tab=author` tự động nạp các đoạn văn và đường liên kết từ nguồn này.
- **Tên ứng dụng chính thức:** **"Ứng dụng Tu tập Phật pháp"** (không dùng tên "Tu Tâm").
- **Phong cách:** Chuyển văn phong sang ngôi thứ nhất (*"Tôi là cư sĩ Ngộ Quang Từ..."*), mở rộng tiểu sử sâu sắc hơn và bổ sung Lời Tri Ân trang trọng trên **1 đoạn văn bản liền mạch**; toàn bộ danh xưng kỹ thuật được chuẩn hóa dùng từ **"ứng dụng"** (thay cho từ "app").

#### 4.2 Chi Tiết Nội Dung Dự Kiến Cập Nhật
- **Phần 1 — Tiểu sử & Tâm nguyện (Ngôi thứ nhất, sâu sắc hơn):**
  > "Tôi là cư sĩ Ngộ Quang Từ (thường gọi là Quang Từ), là một người con Phật tại gia có nhân duyên sâu dày với Chánh pháp. Trên bước đường đời, tôi đã từng đi qua không ít những thăng trầm, biến cố dập dồn, nghịch cảnh và những thử thách tưởng chừng khó bề vượt khỏi. Chính trong những thời khắc tăm tối và bế tắc ấy, nhờ có duyên lành được diện kiến Chánh pháp nhiệm màu, tôi dần thấu suốt những chân lý sâu xa mà Đức Phật đã truyền trao, đặc biệt là niềm tin sâu sắc không thể lay chuyển vào quy luật nhân quả nghiệp báo. Theo sự chiêm nghiệm tự thân qua bao năm tháng tu học, tôi nhận ra đây chẳng phải là sự tình cờ trong một kiếp này, mà là sự tiếp nối của những thiện căn, thiện duyên đã được gieo trồng và huân tập qua vô lượng kiếp quá khứ.  
  > Trên con đường học Phật và hành trì, tôi luôn khắc cốt ghi tâm ân đức từ bi vô lượng của Đức Đại Nguyện Địa Tạng Vương Bồ Tát và Đức Đại Bi Quán Thế Âm Bồ Tát. Các Ngài đã dang tay che chở, soi sáng và dìu dắt tôi từng bước đi qua những đoạn đường gian khó, giúp tôi chuyển hóa nội tâm, hóa giải oan trái và đứng dậy từ những vấp ngã. Khởi sinh từ lòng chí thành tri ân Tam Bảo và chư Đại Bồ Tát, tôi đã phát khởi tâm nguyện sâu sắc: nguyện đem chút thân tâm hèn mọn này góp phần hoằng dương Chánh pháp, lan tỏa ánh sáng giác ngộ cùng những lời dạy quý báu của chư Phật, chư Tổ đến muôn nơi, gieo duyên lành cho những ai đang tìm kiếm con đường giải thoát khỏi khổ đau.  
  > Trước đây, tôi từng có duyên lành tham gia công tác hoằng pháp tại trang Ngọc Lịch Bửu Phiêu của cô Thạch Mỹ Nghi, miệt mài chia sẻ các bài học về nhân quả, thiện ác báo ứng, đạo hiếu làm con và phương pháp thực tế để chuyển hóa khổ đau trong đời sống gia đình, xã hội. Trong suốt quá trình chuyên tâm tu học và thực chứng tâm linh, tôi đã trải qua những chiêm nghiệm mầu nhiệm sâu sắc, càng củng cố niềm tin tuyệt đối vào quy luật nghiệp báo luân hồi và sự hiện hữu chân thật của các cảnh giới vô hình trong pháp giới.  
  > Thấu hiểu rằng trong thời đại công nghệ số đầy bộn bề và cám dỗ, con người rất dễ bị cuốn vào vòng xoáy lo toan, danh lợi, để rồi tâm trí bất an, cô đơn và lạc lõng; tôi đã ấp ủ và dốc trọn tâm lực xây dựng nên **ứng dụng Tu tập Phật pháp** này. Ứng dụng được thiết kế như một đạo tràng trực tuyến trang nghiêm và thanh tịnh, nơi bất kỳ ai, dù bận rộn hay ở nơi xa xôi không có điều kiện đến chùa, đều có thể mở điện thoại lên để công phu, lễ Phật, niệm Phật, tọa thiền, chép kinh và lắng nghe pháp âm. Ứng dụng được phát hành hoàn toàn miễn phí với tâm nguyện phụng sự vô vị lợi, không ngoài mục đích giúp đại chúng tin sâu nhân quả, đoạn trừ điều ác, siêng làm việc lành, chuyển hóa nghiệp lực và tìm lại sự an lạc nội tại."

- **Phần 2 — Lời Tri Ân Trang Trọng (Liền mạch 1 đoạn văn bản, chuẩn xác câu chữ và đầy đủ người đồng hành):**
  > "Để **ứng dụng Tu tập Phật pháp** có thể ra đời, hoàn thiện và phụng sự quý Phật tử như ngày hôm nay, tôi xin gửi lời tri ân sâu sắc và chân thành nhất đến vợ tôi là chị Ôn Nhật Nga đã luôn kề vai sát cánh, thấu hiểu, hy sinh và đồng hành hỗ trợ hết mình trong suốt quá trình tôi xây dựng ứng dụng; anh Nguyễn Anh Tuấn (Giám đốc Công ty Cổ phần SMOB - SMOB Joint Stock Company) đã tận tình hỗ trợ về mặt kỹ thuật chuyên sâu và tài trợ hạ tầng tải ứng dụng, giúp ứng dụng vận hành mượt mà, ổn định trên các thiết bị Apple (iOS/macOS/iPadOS); em Quang Chiến đã tận tâm hỗ trợ xây dựng và vận hành hệ thống backend server, bảo đảm hạ tầng máy chủ luôn thông suốt, an toàn; em Đỗ Chân Đức đã hoan hỷ phát tâm cung cấp bản quyền hai tác phẩm quý báu: 'Sứ Mệnh Độ Vong' và 'Sứ Mệnh Thầy Pháp' để bổ sung vào kho tàng kinh sách của ứng dụng; cùng toàn thể cộng đồng Phật tử và các đạo hữu gần xa đã nhiệt thành giúp test lỗi, đóng góp những ý kiến vô cùng quý báu trong quá trình phát triển. Tôi xin nguyện đem toàn bộ công đức xây dựng ứng dụng này hồi hướng cho khắp pháp giới chúng sinh đều sớm thâm nhập Phật pháp, tiêu trừ nghiệp chướng, phước huệ trang nghiêm. Kính chúc toàn thể quý vị cùng gia quyến luôn thân tâm an lạc, vạn sự cát tường, bồ đề tâm kiên cố và tinh tấn viên mãn trên con đường tu học giải thoát!"

- **Phần 3 — Kênh liên hệ:**
  > "Mọi thắc mắc liên quan đến ứng dụng hoặc các nội dung được chia sẻ trên ứng dụng, quý vị có thể liên hệ trực tiếp với tôi thông qua tài khoản Facebook hoặc nhắn tin qua Messenger được đính kèm bên dưới. Xin chân thành cảm ơn quý vị đã ghé thăm và đồng hành cùng **ứng dụng Tu tập Phật pháp**."  
  *(Kèm link Messenger `m.me/tranan.buhd` và Facebook `facebook.com/tranan.buhd`)*

---

### 5. Hạng Mục 5: Cập Nhật & Bổ Sung Phần Hướng Dẫn Sử Dụng (User Guide Documentation)

#### 5.1 Mục Đích & Vị Trí
- Cập nhật trực tiếp vào hệ thống Hướng Dẫn tại mục **Hướng Dẫn** (`/huong-dan`), được quản lý bởi `src/lib/content/guide-content.ts` (và bản tiếng Anh `guide-content.en.ts`).
- Giúp người dùng, đặc biệt là người mới cài ứng dụng hoặc người lớn tuổi, dễ dàng nắm bắt và sử dụng thành thạo các tính năng mới mà không bị bỡ ngỡ.

#### 5.2 Các Nội Dung Hướng Dẫn Cần Cập Nhật & Thêm Mới
1. **Cập nhật mục Hướng dẫn Tràng Hạt Ảo (`id: 'trang-hat-ao'`):**
   - Hướng dẫn cách bấm nút chuyển đổi giữa chế độ *Thủ công* và *Tự động gõ nhịp (Metronome)*.
   - Hướng dẫn cách chọn 4 mức tốc độ gõ mõ: 2s (Rất chậm), 1.5s (Chậm), 1s (Vừa), 0.75s (Tinh tấn).
   - Hướng dẫn thực hành theo lời sách tấn tâm tu: *"Chế độ nâng cao tự động gõ mõ, quý phật tử nhiếp tâm sâu sắc vào câu niệm phật, câu chú hoặc danh hiệu bổn tôn của quý vị vào tiềm thức để dễ bước vào cảnh giới "Bất niệm tự niệm""* — giải thích phương pháp buông xả tạp niệm, chuyên chú lắng nghe từng tiếng mõ để câu niệm tự nhiên tuôn chảy trong tâm thức.
   - Giải thích tính năng tự động đếm và chuông xả khi đạt 108 hạt.
2. **Bổ sung mục Hướng dẫn Sổ Quán Chiếu & Sám Hối - Tùy Hỷ Thiện Lành:**
   - Hướng dẫn ý nghĩa của việc dành 3-5 phút cuối ngày soi lại ba nghiệp Thân - Khẩu - Ý.
   - Hướng dẫn cách đặt **Biệt Danh Đồng Tu** và sửa đổi biệt danh; giải thích rõ về tính năng ẩn danh $100\%$, không lộ email và tên thật.
   - Hướng dẫn cách phát lồ sám hối lỗi lầm lên cộng đồng để đón nhận năng lượng chú nguyện tiêu nghiệp từ đạo tràng.
   - Hướng dẫn cách ghi nhận và chia sẻ **Việc Thiện Lành** lên cộng đồng để đại chúng cùng khởi tâm **Tùy Hỷ Công Đức**, nhân rộng phước huệ.
   - Hướng dẫn cách xem bảng tin cộng đồng, gửi lời cầu nguyện tiêu nghiệp cho đạo hữu sám hối, hoặc bấm nút Tùy Hỷ Công Đức tán thán việc lành.
3. **Bổ sung mục Hướng dẫn Khóa Lễ Hằng Ngày:**
   - Hướng dẫn tạo và sắp xếp thời khóa công phu liên hoàn (Lễ Phật $\rightarrow$ Tọa thiền $\rightarrow$ Niệm Phật $\rightarrow$ Hồi hướng).
   - Hướng dẫn cách chọn các bài Hồi Hướng mẫu (Chú Đại Bi, Chú Lăng Nghiêm, Kinh Địa Tạng) hoặc tự chỉnh sửa, thêm tên người thân để hồi hướng riêng.

---

## III. NGUYÊN TẮC KỸ THUẬT & NGÂN SÁCH CLOUDFLARE (D1 BUDGET)

1. **Ngân sách D1 & API Workers:**
   - Tính năng Nhịp mõ tự động, Khóa lễ liền mạch, Cập nhật tác giả & Hướng dẫn sử dụng: **0 HTTP API, 0 câu SQL D1, 0 chi phí lưu trữ server** (chạy thuần túy trên client/offline).
   - Tính năng Sổ Soi Tâm:
     - Chế độ lưu riêng tư: **0 HTTP API, 0 D1 SQL** (lưu an toàn trong IndexedDB/LocalStorage của thiết bị).
     - Chế độ gửi cộng đồng (Sám hối & Việc tốt) và tương tác (Cầu nguyện & Tùy hỷ): Sử dụng bảng D1 chuyên biệt, phân trang chặt chẽ `LIMIT 20`, câu lệnh prepared statement `.bind()` chống SQL injection, rate-limit chống spam (tối đa 1-2 bài/ngày/người).
2. **Quy chuẩn Giao diện (UI/UX) theo Design System:**
   - Toàn bộ màu sắc dùng biến CSS: `--bg`, `--card`, `--gold`, `--brown`, `--text`, `--border`.
   - Vùng chạm tương tác tối thiểu **$44 \times 44\text{px}$**.
   - Tôn trọng Safe Area: `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`.
   - Font chữ chuẩn: `--font-app` (Be Vietnam Pro) cho giao diện; `--font-reader` cho bài kệ tụng.
3. **Độ an toàn & Chống hồi quy (No Regression):**
   - Giữ nguyên toàn bộ contract và dữ liệu hiện tại của bản ứng dụng đã phát hành.
   - Các màn hình cũ (`RosaryScreen`, `LePhatScreen`, `MeditationScreen`) vẫn hoạt động độc lập bình thường.

---

## IV. LỘ TRÌNH THỰC HIỆN TỪNG BƯỚC

```mermaid
flowchart TD
    A["Giai đoạn 1: Cập nhật Giới thiệu Tác giả & Lời Tri Ân (Cá Nhân -> Tác Giả)"] --> B["Giai đoạn 2: Nhịp Mõ Tụng Tự Động (Rosary Metronome)"]
    B --> C["Giai đoạn 3: Sổ Quán Chiếu & Biệt Danh Ẩn Danh (Local Journal)"]
    C --> D["Giai đoạn 4: Bảng Tin Phát Lồ Sám Hối & Tùy Hỷ Thiện Lành (Community Feed)"]
    D --> E["Giai đoạn 5: Khóa Lễ Hằng Ngày Liền Mạch & Tùy Chỉnh Hồi Hướng"]
    E --> F["Giai đoạn 6: Cập Nhật & Bổ Sung Phần Hướng Dẫn Sử Dụng"]
    F --> G["Giai đoạn 7: Kiểm thử Gate Toàn Diện & Mobile Sync (Android/iOS)"]
```

---
*Tài liệu này là căn cứ kỹ thuật chính thức để triển khai các bước tiếp theo khi người dùng phê duyệt.*

## V. Quyết định bổ sung từ người dùng và bước triển khai

- Nhịp mõ Android/iOS phải tiếp tục phát và đếm khi khóa màn hình hoặc chuyển ứng dụng; chỉ dừng khi người dùng tạm dừng hoặc đạt số hạt mục tiêu. Cần native background audio, không dựa vào timer JavaScript. Gián đoạn audio do hệ điều hành cần thiết kế và kiểm chứng riêng; chưa cam kết hoạt động sau force-stop/process termination.
- Lời cầu nguyện và lời tùy hỷ chỉ dùng mẫu có sẵn. Bỏ nhập tự do và bộ lọc cho loại tương tác này; nội dung bài người dùng tự viết là phạm vi kiểm duyệt riêng.
- Giữ nguyên câu theo yêu cầu: “hoan hỷ tán thán việc thiện của người khác được hưởng trọn phần phước đức to lớn ngang bằng”.
- Mỗi lần chia sẻ chỉ gửi phần sám hối hoặc việc thiện đã chọn, không gửi kèm phần riêng tư khác.
- Không phát sinh HTTP/SQL cho UI và nhịp cục bộ; chi phí API ghi/đồng bộ tiến độ hiện có phải được hạch toán riêng. Community chưa có ngân sách SQL/rows được đo; không coi LIMIT 20 là bằng chứng rows_read=20.
- Bản duyệt tách biệt: docs/design-previews/practice-upgrade.html; ảnh mobile, desktop và cộng đồng tối trong cùng thư mục. Không lưu dữ liệu thật, không gọi API, không chứng minh audio nền native.
- Bản duyệt đề xuất một tương tác/người/bài, gỡ bài chính chủ có xác nhận; chưa coi các đề xuất là quyết định đã chốt. Mặc định đề xuất số hạt tự động ghi tiến độ như thủ công theo yêu cầu ban đầu mỗi nhịp +1; phần ghi nhận cần duyệt cùng bản xem trước.
- Chưa triển khai mã ứng dụng/API/service. Schema/migration, dependency mới và production/shared backend vẫn cần quyền riêng theo AGENTS.md; yêu cầu triển khai không tự cấp quyền các phạm vi này.
## VI. Ngân sách đồng bộ lời hồi hướng cá nhân — quyết định người dùng

- Lưu chỉnh sửa ngay trên thiết bị; không chờ server để sử dụng, không tự đồng bộ mỗi lần gõ/lưu/mở màn.
- Chỉ đưa lên server khi có thay đổi chưa được đồng bộ và đã qua tối thiểu 48 giờ kể từ lần đồng bộ thành công trước. Nếu chưa từng đồng bộ, tính cửa sổ đầu tiên từ lần thay đổi chưa đồng bộ đầu tiên.
- Không thay đổi nội dung thì 0 HTTP đồng bộ, 0 lượt D1, 0 SQL, 0 rows đọc/ghi. So sánh với nội dung đã đồng bộ để trường hợp sửa rồi hoàn tác không tạo request thừa.
- Chạy kiểm tra bằng trạng thái cục bộ khi app hoạt động/mở lại; không polling, không gọi API chỉ để hỏi có thay đổi không, không hứa chạy đúng giờ khi app đóng. Nhiều chỉnh sửa gộp thành trạng thái mới nhất trong một lần gửi, không tạo request từng lời/từng phím.
- Mốc 48 giờ chỉ cập nhật sau khi server xác nhận thành công. Lỗi mạng giữ bản cục bộ và thay đổi chờ gửi; retry có backoff, tránh mỗi lần render/resume tạo request lặp. Thay đổi phát sinh trong lúc gửi không được xóa nhầm dirty state.
- Principal scope: bản nháp/hàng đợi và metadata đồng bộ tách theo tài khoản; logout/đổi tài khoản chặn ghi muộn và không gửi dữ liệu của tài khoản trước sang tài khoản mới. Chưa đăng nhập giữ cục bộ, không gửi.
- Không tải lại từ server khi mở modal/chuyển tab. Đồng bộ khôi phục đa thiết bị, xung đột, xóa nội dung và kích thước payload phải dùng owner/contract hiện có nếu phù hợp; cần xác minh source trước triển khai, không tự thêm endpoint/schema.

| Hành động | API trước → sau | D1/SQL trước → sau | Rows đọc/ghi | Cache/invalidation | Bằng chứng |
|---|---|---|---|---|---|
| Sửa/lưu/mở lời hồi hướng | Local-only 0 → 0 | 0 → 0 | 0/0 server | Lưu local, đánh dấu thay đổi | Ngân sách thiết kế, chưa triển khai |
| Không có thay đổi, hoặc chưa đủ48giờ | 0 → 0 | 0 → 0 | 0/0 | So sánh local, không hỏi server | Ngân sách thiết kế |
| Có thay đổi và đủ48giờ, app đang hoạt động | 0 → tối đa1request logic/lô gửi thành công | Chưa xác định: gồm auth/middleware và SQL lưu | Chưa đo; không suy từ số bản ghi trả về | Gửi trạng thái mới nhất, cập nhật mốc sau ACK | Phải đo owner/API trước code; retry hạch toán riêng |

Nguyên tắc áp dụng các tính năng khác: ưu tiên local/cache, gộp request, phân trang và invalidation đúng phạm vi. Không áp dụng trì hoãn48giờ cho bài đăng cộng đồng/lời cầu nguyện mà người dùng chủ động gửi, hoặc thay đổi contract đồng bộ công phu hiện có khi chưa đối chiếu yêu cầu.

## VII. Mở rộng chính sách48giờ cho nội dung cá nhân

- Theo yêu cầu mới: mọi nội dung cá nhân cần đồng bộ trong phạm vi nâng cấp áp dụng local-first, chỉ gửi khi có thay đổi chưa đồng bộ và đủ48giờ; không thay đổi thì0request đồng bộ. Không chỉ riêng lời hồi hướng.
- Gom các loại nội dung đủ điều kiện vào cùng lượt đồng bộ nếu owner/contract hiện có cho phép, không mở request riêng cho từng màn/loại/item. Không reset cửa sổ do mỗi lần sửa; dùng mốc gửi thành công, lần đầu từ first-dirty. Metadata hoàn tất chỉ áp dụng đúng revision đã ACK.
- Quy tắc chống mất dữ liệu, principal scope, không polling, backoff và app-active tại mụcVI áp dụng tương tự. Không tự đưa nhật ký đã cam kết chỉ lưu riêng trên máy lên server; loại nội dung local-only vẫn0upload.
- Cách hiểu phạm vi đang dùng:48giờ áp dụng upload nội dung cá nhân, không chặn auth/bảo mật, tải dữ liệu server cần thiết hoặc thao tác chủ động đăng bài/gửi lời nguyện/xóa bài công khai. Nếu người dùng muốn trì hoãn cả các thao tác này phải chốt lại hành vi UI và hàng đợi trước code.
- Trước khi đổi lịch đồng bộ persisted hiện có ngoài tính năng mới, phải truy caller/contract và rủi ro mất dữ liệu/xung đột đa thiết bị. Không mặc nhiên thay endpoint hoặc cơ chế accepted practice logs, phiên xác thực, timer native hay tiến độ đã phát hành.
- Nội dung riêng tư nhạy cảm chỉ upload theo phạm vi người dùng chọn; yêu cầu tối ưu tần suất không tự cấp quyền mở rộng nội dung gửi lên server.

## VIII. Giới hạn tương tác cộng đồng — đã chốt

- Mỗi tài khoản chỉ tương tác1lần trên mỗi bài: bài sám hối nhận1lời động viên/cầu nguyện; bài việc thiện nhận1lượt tùy hỷ kèm lời mẫu. Không cho gửi lại bằng cách đổi mẫu, đổi biệt danh hoặc dùng thiết bị khác.
- Sau thành công, nút hiển thị “Đã gửi lời cầu nguyện” hoặc “Đã tùy hỷ”, vô hiệu hóa thao tác gửi thêm. Trong lúc request đang chạy chặn bấm lặp; mở bộ chọn không gọi API.
- Server xác định principal từ session, không tin authorId/principal client. Kiểm tra uniqueness phải nguyên tử để2request đồng thời không tăng số đếm/lưu tương tác2lần; không chỉ SELECT rồi INSERT không có bảo đảm cạnh tranh. Dùng owner/constraint hiện có nếu phù hợp; nếu cần schema/index mới phải trình riêng theo AGENTS11 trước khi sửa.
- Retry cùng tương tác không tạo bản ghi hoặc cộng số lần thứ2; DTO phải đủ cập nhật trạng thái/count mà không refetch bảng tin sau mutation. Hình thức trả lại kết quả cũ hoặc lỗi duplicate phải chốt theo contract hiện có khi triển khai.
-1lần xác nhận tương tác hợp lệ: mục tiêu1HTTP POST, không thêm GET chỉ để hỏi đã tương tác chưa; trạng thái viewer đã tương tác đi cùng dữ liệu feed/detail hiện có. Tổng SQL/D1/rows gồm auth/rate limit/ownership chưa đo, không coi1HTTP=1SQL.

## IX. Phạm vi đã triển khai và cách kiểm chứng

- UI thực trong /tu-tap: tab Tu tập / Sổ & Khóa lễ / Cộng đồng chia đều; bộ chọn RosarySelect hiện có. Nhật ký riêng principal-scoped, không nằm trong payload đồng bộ.
- Thời khóa: tạo/sắp xếp bước, chọn Phật từ dữ liệu hiện có, số lạy, thời gian/chuông thiền, niệm thủ công/tự động, hồi hướng trích đúng nguồn local và bản chỉnh riêng. Chuyển bước có5giây, pause/Back giữ luồng ghi cũ. Tổng kết thời khóa hiển thị riêng trong tiến độ, không cộng thêm số biến của các bước đã ghi.
- Tự động gõ mõ: finite audio chứa tiếng mõ offline+3chuông, chạy qua audio owner native hiện có, native position là nguồn đếm; không dùng JS timer để tạo hạt khi nền. Cache1slot tối đa32MiB, target quá dài bị từ chối rõ ràng. Khóa seek/skip/speed/repeat cho phiên mõ. Hoàn tất mở hồi hướng nguồn gốc trong ứng dụng; đổi principal/hủy tiến trình cũ chặn callback muộn.
- Android/iOS chỉ được đánh giá trong phạm vi source và kiểm thử có thể chạy; sourceguard/pureJava/browser không thay thế test khóa màn hình/cuộc gọi/battery/process trên thiết bị thật. iOS cần Xcode riêng.
- Đồng bộ cá nhân dùng0042vàCAS, dirty48giờ,0upload nếu không đổi, không polling; khôi phục từ máy chủ là hành động rõ ràng và không tự ghi đè bản local. Các accepted practice logs/evidence owners cũ giữ contract của bản đã phát hành; không gộp vào snapshot settings để tiết kiệm query.
- Cộng đồng dùng0041với2bảng đã được duyệt local. Lời mẫu allowlist và một tương tác/principal/bài do khóaDB bảo đảm. Nội dung bài do người dùng chủ động công khai, chính chủ/admin có thể gỡ; không tuyên bố có bộ lọc đảm bảo100% nội dung hòa ái.
- Migrations/backend mới chưa triển khai production. Source client mới xử lý backend chưa có bằng lỗi rõ ràng; cần migrate/deploy backend tương thích trước khi phát hành cho người dùng thật, theo phê duyệt production riêng.
- Bằng chứng và kết quả cuối xem docs/session-logs/2026-11-07_19-51-28_practice-upgrade-implementation.txt. Các số PASS ở đầu kế hoạch là lịch sử, không thay thế gate của mã mới.
