# Kế hoạch sửa lại lời văn phân tích & hướng tu tâm Quan Âm Linh Xăm

> **Trạng thái:** Chờ người dùng duyệt giọng văn mẫu và chốt 3 điểm trước khi triển khai trên 100 quẻ.  
> **Ngày lập:** 27/11/2026 (`Asia/Ho_Chi_Minh`)  
> **Phạm vi:** `src/lib/data/quan-am-linh-xam.json` (100 quẻ) và bài kiểm tra chất lượng `tests/unit/practice/practice-divination.test.ts` (không đổi UI layout, không đổi API/storage/RNG).

---

## 1. Chẩn đoán vấn đề hiện tại (Từ dữ liệu thực tế)

Qua kiểm tra trực tiếp 100 quẻ trong `src/lib/data/quan-am-linh-xam.json` và đối chiếu hiển thị tại `src/lib/components/practice/divination/QuanAmDivinationScreen.svelte`, phần giải nghĩa hiện đang mắc 4 điểm khiến người đọc cảm thấy **khó hiểu, xa rời ý quẻ và mang nặng văn phong máy viết**:

1. **Văn phong dịch/hàn lâm và câu chữ kiểu AI (25/100 quẻ có dấu hiệu rõ rệt):**
   - Dùng đại từ vô hồn kiểu dịch máy: *"Nó mời mình chuyển từ cố gắng trong bất an..."* (Quẻ 3), *"Nó nhấn vào việc bớt say mê..."* (Quẻ 26), *"Nó khuyên thay phương thức can thiệp..."* (Quẻ 60).
   - Câu chữ nặng nề, trừu tượng, xa cách lời Việt đời thường: *"bảo toàn con người và những phần còn có thể phục hồi"*, *"động tác trở về"*, *"khả năng có mặt"*, *"nói với mình bằng giọng dịu hơn"*, *"sự can đảm có thể nằm ở việc biết giảm sức nặng đang mang"*.
   - Lạm dụng thuật ngữ hành chính/công sở không hợp ngữ cảnh cầu xăm: *"dữ kiện trực tiếp", "chứng từ", "cơ quan có trách nhiệm", "tài liệu chính thức", "quy trình"* (xuất hiện ở 16 quẻ như 10, 26, 28, 56, 88, 100...).
2. **Công thức rập khuôn lặp lại trên 100 quẻ:**
   - `analysis` (trung bình **1.214 ký tự**, luôn chia đúng 3 đoạn cứng nhắc): Đoạn 1 mở bằng *"Bài thơ mở bằng... / Bốn câu thơ... Hình ảnh ấy gợi..."* (20+ quẻ mở giống hệt nhau); Đoạn 2 bình câu 3–4 kèm rào trước đón sau; Đoạn 3 quẻ nào cũng rải đều *"Trong công việc... Với tiền bạc... Trong tình cảm..."* dù nhiều quẻ không nói đến đủ cả 3 mặt đó.
   - `cultivationAdvice` (trung bình **548 ký tự**, 2 đoạn): **56/100 quẻ** mở đầu bằng bài tập ghi chép kiểu trị liệu tâm lý/năng suất (*"Hãy viết ra...", "Ghi lại một việc...", "Chọn một điều..."*) rồi kết bằng một đoạn thở/chánh niệm lặp ý.
3. **Chưa sát ý quẻ & lộ bình chú văn bản học:**
   - Vì rào đón quá nhiều (*"không bảo đảm...", "không hứa rằng..."*), lời giải làm mờ đi thông điệp cốt lõi của 4 câu thơ, *Lời bàn cổ nhân* (`comment`) và *Điềm quẻ ứng* (`omen`).
   - Nhiều quẻ chỉ gọi tên *Tích cổ* (`story`) thoáng qua mà không giải thích ngắn câu chuyện tích ấy nói gì, nên người đọc không hiểu vì sao điển tích gắn với quẻ.
   - Một số quẻ (56, 58, 65, 75, 91) đưa thẳng ghi chú khảo dị văn bản vào phần giải cho người dùng (*"Vì các truyền bản có khác chữ...", "Phần phiên âm của quẻ tập trung vào..."*).
4. **Một số lỗi dữ liệu gốc đi kèm (ngoài 2 trường lời bình):**
   - `comment` bị dính chữ `"Điềm Quẻ Ứng ..."` ở Quẻ 2 và 21 trong khi `omen` đang rỗng (`""`); Quẻ 45, 68, 89 cũng đang thiếu `omen`.
   - Quẻ 58 đang có `poem: []` (chỉ có `poemPhonetic`).

---

## 2. Ràng buộc & Ngân sách

- **Kiến trúc & Bảo vệ dự án:** Chỉ thao tác trong `tutam-mobile`; không đụng `tutam-main`. Giữ nguyên ID `1..100`, `level`, `levelRaw`, `aspects`, cấu trúc JSON và storage history (lịch sử đã lưu trên máy người dùng tự động đọc theo nội dung mới, không cần migration).
- **Ngân sách Cloudflare/D1:** Tăng **0 HTTP API, 0 lượt D1, 0 SQL, 0 rows đọc/ghi** (dữ liệu JSON tĩnh đóng gói sẵn trong app).
- **An toàn nội dung:** Không khẳng định chữa khỏi bệnh bằng cúng lễ (với phương diện bệnh tật, khuyên thăm khám/chăm sóc đúng cách kết hợp giữ tâm bình an và cầu nguyện); không chèn link web, `(C)` hay dấu vết nguồn ngoài.

---

## 3. Quy chuẩn văn phong mới ("Người viết — Sát quẻ — Dễ hiểu")

### 3.1. Phần `analysis` (Phân tích mở rộng từ thơ xăm & Lời bàn)
- **Độ dài mục tiêu:** **3 đoạn súc tích, có chiều sâu (~700–1.000 ký tự)**, đi thẳng vào trọng tâm, câu mạch lạc, tránh rườm rà nhưng vẫn đủ độ lắng.
- **Cách triển khai tự nhiên (linh hoạt theo từng quẻ, không ép một khuôn mở bài):**
  - **Nói rõ thế quẻ & chữ cốt lõi ngay từ đầu:** Hung hay cát, thuận thời hay đang nghịch cảnh, điểm mấu chốt nằm ở hình ảnh/chữ nào trong thơ xăm và *Lời bàn cổ nhân*.
  - **Giải sát 4 câu thơ & đào sâu Điển tích (`story`):** Diễn giải hình ảnh thơ bằng tiếng Việt tự nhiên (tránh mở bài máy móc kiểu *"Bài thơ mở bằng..."*); kể ngắn bối cảnh *Tích cổ* gắn với **nét nhân sinh/đạo lý bên trong tích ấy** (vì sao nhân vật giữ được mình, vượt được nạn hoặc vì sao thất bại) để người đọc hiểu sâu cái lý của quẻ.
  - **Ứng vào đời sống có phân biệt tinh tế:** Chỉ rõ nên tiến hay lùi, phân biệt thái độ đúng (chẳng hạn chờ thời chủ động với ngồi lo thụ động, cẩn trọng với sợ hãi mù quáng) và giải sát những phương diện quẻ thực sự nhắc tới.

### 3.2. Phần `cultivationAdvice` (Hướng tu tâm & chuyển hóa theo quẻ)
- **Độ dài mục tiêu:** **2 đoạn ngắn gọn, sâu lắng (~380–520 ký tự)** (vừa tự nhiên vừa đạt chuẩn độ dày nội dung của test hiện tại nếu giữ ngưỡng `> 350–400`).
- **Giọng văn:** Như lời chia sẻ chân thành của người có kinh nghiệm tu tập: **gọi thẳng tên cái tâm dễ khởi lên trong hoàn cảnh quẻ** (tâm nóng vội, tâm tham cầu, tâm chấp thắng thua, nỗi sợ mất...), nối nhẹ nhàng sang chất liệu Phật pháp đại chúng (chữ nhẫn, nhân duyên, phước đức, giữ khẩu nghiệp, niệm danh hiệu Quán Thế Âm) để người đọc thấy lời khuyên có gốc rễ từ tâm chứ không chỉ là mẹo vặt bề mặt.
- **Loại bỏ hoàn toàn:** Lối giao bài tập viết nhật ký/lập bảng (*"Hãy viết ra giấy 3 điều...", "Ghi lại dữ kiện..."*) và câu sáo rỗng kiểu dịch máy.

### 3.3. Danh sách từ/cụm "máy viết" cần tránh tuyệt đối
- `"Nó khuyên"`, `"Nó mời"`, `"Nó nhấn"`, `"Nó gợi"` (dùng *"Quẻ nhắc"*, *"Lời xăm khuyên"*, hoặc viết trực tiếp).
- `"dữ kiện"`, `"chứng từ"`, `"cơ quan có trách nhiệm"`, `"tài liệu chính thức"`, `"quy trình"`, `"phạm vi thực"`.
- `"bằng giọng dịu hơn"`, `"khả năng có mặt"`, `"động tác trở về"`, `"bảo toàn con người"`, `"thay phương thức can thiệp"`, `"thực tập sát với"`.
- `"truyền bản"`, `"cổ bản"`, `"dị bản"`, `"bản Hán"`, `"phần phiên âm của quẻ"`.

---

## 4. Bản mẫu Trước / Sau (Trình duyệt giọng văn)

### Mẫu 1 — Quẻ số 3 (`Đổng Vĩnh gặp tiên` · Hạ Xăm)
- **Thơ:** *Chim én nhỏ bay trong gió bão / Tha bùn về xây tổ nên cao / Xảy đâu một trận mưa rào / Tổ kia tan rã công lao còn gì*
- **Lời bàn:** *Sớm tối lo nghĩ, Trăm phương ngàn kế, Nhưng có ngờ đâu, Hao tâm uổng phí*

> **Trước (hiện tại — dài 1.650+ ký tự, có câu dịch máy *"Nó mời mình..."*, *"nói với mình bằng giọng dịu hơn"*):**  
> Chim én đội gió mưa, ngậm từng chút bùn về đắp tổ là hình ảnh của lao động nhọc nhằn... Nó mời mình chuyển từ cố gắng trong bất an sang cố gắng có nền tảng... Hãy ghi lại một việc gần đây phải làm đi làm lại... tập nói với mình bằng giọng dịu hơn. Có thể nghỉ một khoảng ngắn, chăm sóc bữa ăn và giấc ngủ...

> **Sau (đề xuất — gọn, sát thơ & điển tích, tự nhiên như người viết):**  
> Quẻ này báo điềm làm nhiều nhưng dễ hao công vô ích, như chim én đội mưa gió tha từng chút bùn về đắp tổ, vừa dựng xong lại gặp trận mưa rào làm tan hết. Không phải bạn thiếu cố gắng, mà vì nền tảng hoặc cách làm hiện tại chưa vững, càng gồng sức càng dễ hụt hơi.
>
> Tích xưa kể Đổng Vĩnh nghèo khó nhưng giữ trọn hiếu nghĩa nên mới cảm được duyên lành giúp đỡ qua cơn ngặt nghèo. Với hoàn cảnh của bạn lúc này, mưu tính lớn hay dốc hết vốn liếng vào một chỗ đều chưa thuận; chuyện tiền bạc, làm ăn nên dè chừng, giữ chắc phần đang có và tìm xem chỗ nào đang hỏng để sửa từ gốc thay vì làm đi làm lại theo lối cũ.
>
> **Hướng tu tâm:** Khi công sức bỏ ra chưa thấy thành quả, đừng vội oán trách mình hay nóng nảy với người quanh mình. Hãy tạm lùi lại một bước để nghỉ ngơi, giữ tâm bình an, siêng niệm danh hiệu Quán Thế Âm và làm tròn những bổn phận hiếu nghĩa, việc thiện nhỏ hằng ngày — phước đủ thì duyên lành tự khắc xoay chuyển.

---

### Mẫu 2 — Quẻ số 26 (`Chung Ly đắc đạo` · Trung/Thư hư)
- **Thơ:** *Trên dưới truyền nhau chuyện viễn vông / Bỗng đâu thư đến tự trời đông / Trong thư hẹn sẽ công danh toại / Chờ đợi sau cùng cũng hóa không*
- **Lời bàn:** *Trên dưới phiền lòng, Cầu nhàn bất nhàn. Muốn có công danh, An thân thủ phận*

> **Trước (hiện tại — có *"Nó nhấn vào..."*, *"giữ chứng từ"*, *"viết riêng điều đã biết"*):**  
> Bốn câu thơ đi từ tin truyền qua lại đến một phong thư hứa hẹn công danh, rồi khép bằng chữ hư... Nếu đang đợi việc hoặc xét một giao dịch, nên hỏi lại bằng thông tin cụ thể, giữ chứng từ và chỉ cam kết trong giới hạn chịu được... Nó nhấn vào việc bớt say mê danh tiếng... Hãy chọn một điều mình đang mong đợi rồi viết riêng...

> **Sau (đề xuất — thẳng thắn, sát câu thơ & lời bàn *An thân thủ phận*):**  
> Cả bốn câu thơ đều xoay quanh chuyện tin tức và lời hứa nghe thì rất xuôi tai, thậm chí có thư từ báo tin công danh hanh thông, nhưng đến cuối cùng lại hóa hư không. Quẻ nhắc bạn hết sức tỉnh táo trước những lời mời gọi, hứa hẹn hoặc tin vui từ xa chuyển tới — chớ vội tin ngay mà đặt hết kỳ vọng hay bỏ dở công việc đang yên ổn.
>
> Lời bàn khuyên rõ hai chữ *“an thân thủ phận”*: giữ vững nếp sống và việc làm hiện tại vẫn hơn là chạy theo danh lợi mông lung. Nếu đang chờ kết quả xin việc, ký kết hay hợp tác làm ăn, cứ chậm lại hỏi cho ra lẽ và chỉ làm trong khả năng mình chịu được, đừng để người nhà cùng mừng hụt hay chi tiêu trước khoản chưa cầm chắc trong tay.
>
> **Hướng tu tâm:** Giữ lòng đừng quá say mê tiếng tăm hay mong cầu hão huyền. Mỗi khi thấy tâm nôn nóng ngóng tin, hãy thở nhẹ, niệm danh hiệu Quán Thế Âm cho lắng lại, rồi quay về làm cho trọn một việc bổn phận ngay trước mắt. Sống thật thà, giữ chữ tín với người khác thì tự mình cũng tránh được cảnh bị lời hư dối dẫn dắt.

---

### Mẫu 3 — Quẻ số 60 (`Xích Bích hao binh` · Hạ Xăm)
- **Thơ:** *Củi khô cứu lửa được đâu nào / Cháy lan khắp chốn, lửa còn cao / Phú quí tới lui ai nếu hỏi / Yên thân thu gọn khỏi lao đao*
- **Lời bàn:** *Ngàn phương tính kế, Một lần sai trái. Đừng có làm gì, E vướng chẳng may*

> **Trước (hiện tại — nặng thuật ngữ *"phương thức can thiệp"*, *"bảo toàn con người"*, *"viết một câu mô tả vấn đề mà không quy tội"*):**  
> ...Vấn đề không còn là làm ít hay làm nhiều, mà là cách ứng phó đang đi ngược mục đích... Nó khuyên thay phương thức can thiệp, ưu tiên bảo toàn con người và những phần còn có thể phục hồi... Trong khoảng nghỉ, viết một câu mô tả vấn đề mà không quy tội...

> **Sau (đề xuất — gọn, thấu đáo, gần gũi):**  
> Ôm củi khô đi dập lửa thì lửa chỉ bùng lớn thêm — quẻ này cảnh báo cách bạn đang xử lý chuyện hiện tại chẳng những không gỡ rối mà còn dễ làm mọi việc rối và thiệt hại nặng hơn. Như trận Xích Bích xưa chỉ một sai lầm mà hỏa công thiêu rụi cả cơ đồ, lúc này càng cố lao vào gỡ vội hay tranh hơn thua thì càng dễ vướng họa.
>
> Lời xăm khuyên nên dừng tay lại, chuyện giàu sang hay tiến lui lúc này đều không bằng thu gọn lại để giữ yên thân. Đang có mâu thuẫn trong nhà hay trục trặc ngoài công việc thì đừng đôi co nặng lời; việc chi tiêu, đầu tư đang thua lỗ cũng nên biết điểm dừng để giữ lấy phần còn lại.
>
> **Hướng tu tâm:** Khi cơn nóng giận hay lo cuống nổi lên, dừng ngay lời nói nặng và đừng đưa ra quyết định trong lúc mất bình tĩnh. Nếu mình lỡ làm sai phần nào, nhận thẳng một câu gọn gàng rồi sửa dần từ việc nhỏ, lấy tâm nhẫn nhịn và sám hối để dập bớt ngọn lửa phiền não trong lòng trước.

---

## 5. Mẫu chuẩn đã tăng chiều sâu — Quẻ số 19 (`Quách Tử Nghi phong vương` · Trung Cát)

- **Thơ:** *Bãi cạn thuyền về sóng lớp cao / Gió dông ghềnh đá biết thế nào / Đợi ngày yên lặng qua cơn hiểm / Xuôi về quê cũ thẳng đường mau*
- **Lời bàn:** *Thuyền gặp nước xiết, Chỗ hiểm đợi thời. Mưu tính việc gì, Có thể thực thi*

> **Phân tích:** Quẻ này ví hoàn cảnh hiện tại như con thuyền đang ở ngay đầu ghềnh nước xiết, trước mặt sóng gió cuộn lên trùng trùng. Lúc thế nước đang mạnh như vậy, lòng càng nóng ruột muốn về cho nhanh thì tay chèo càng dễ chao đảo, thậm chí càng cố rẽ sóng tiến lên lại càng hao sức mà không tới đích.
>
> Điểm sáng của quẻ nằm ở chữ *“ổn tịnh”* trong hai câu sau và được xếp bậc Trung Cát: khó khăn trước mắt chỉ là đoạn ghềnh tạm thời, không phải đường cùng. Tích cổ *Quách Tử Nghi phong vương* là minh chứng rất rõ cho thế quẻ này. Gặp buổi triều đình rối ren, nghi kỵ chồng chất, ông không chọn cách phô trương hay liều mình tranh công giữa lúc sóng gió, mà giữ vững khí tiết, nhẫn nhịn thu phục lòng người và âm thầm tích lũy thực lực. Nhờ biết giữ mình vững chãi qua cơn biến động, đến lúc thời cuộc lắng xuống, công nghiệp mới thành tựu trọn vẹn.
>
> Với chuyện bạn đang hỏi, quẻ khuyên không nên vội thay đổi chỗ ở, đổi hướng làm ăn hay dồn hết tâm sức vào những việc còn bấp bênh; chuyện gia đạo, tình duyên hay tranh chấp đều lấy chữ *hòa* làm gốc. Chờ thời ở đây không phải ngồi khoanh tay lo âu, mà là giữ chắc phần việc hiện có, âm thầm vun bồi uy tín và phước lành — khi nước đã xuôi dòng rồi thì việc mình tính mới dễ thành.
>
> **Hướng tu tâm:** Giữa lúc mọi chuyện chưa đâu vào đâu, điều khiến ta mệt mỏi nhất thường không phải bản thân biến cố, mà là nỗi sốt ruột muốn mọi thứ phải xoay chuyển ngay theo ý mình. Khi lòng bất an hoặc bực dọc dâng lên, hãy tập dừng lại một nhịp trước khi nói lời nặng hay quyết chuyện lớn, kẻo chính sự nóng vội lại hóa thành thêm một cơn sóng dữ cho mình và người thân.
>
> Mỗi ngày, hãy giữ nếp sống điều độ, siêng niệm danh hiệu Quán Thế Âm Bồ Tát và âm thầm làm những việc thiện nhỏ giúp người quanh mình. Trong nhà Phật, phước đức giống như độ nặng giữ cho con thuyền khỏi lật giữa dòng xiết — tâm có định, đức có dày thì dù hoàn cảnh còn chòng chành, lòng người vẫn vững và đường đi rồi sẽ mở.

---

## 6. 3 điểm cần người dùng chốt trước khi thực hiện

1. **Phạm vi sửa dữ liệu:**
   - **Phương án A (Khuyến nghị):** Sửa toàn bộ lời văn `analysis` và `cultivationAdvice` cho 100 quẻ **kèm** dọn các lỗi kỹ thuật rõ ràng ở các trường gốc (`comment` dính `"Điềm Quẻ Ứng"` ở Quẻ 2, 21; bổ sung `omen` đang trống ở Quẻ 2, 21, 45, 68, 89; bổ sung bản dịch `poem` cho Quẻ 58; tách lại các dòng `aspects` bị dính như Quẻ 19).
   - **Phương án B:** Chỉ sửa đúng 2 trường `analysis` và `cultivationAdvice`, giữ nguyên 100% các trường khác.
2. **Duyệt giọng văn có chiều sâu qua Mẫu Quẻ 19:** Mức độ sâu sắc và độ dài như bản Quẻ 19 mới đã vừa ý chưa?
3. **Ngưỡng kiểm tra trong `tests/unit/practice/practice-divination.test.ts`:** Với độ dài mục tiêu mới (`analysis` 3 đoạn ~700–1.000 ký tự, `cultivationAdvice` 2 đoạn ~380–520 ký tự), giữ ngưỡng chặt (`analysis` >= 3 đoạn, `cultivationAdvice` > 350 hoặc giữ > 400 ký tự nếu giữ nhịp 2 đoạn vừa vặn) kèm **rule test mới chặn triệt để văn phong máy viết** (như *"Nó khuyên/mời/nhấn"*, *"dữ kiện"*, *"chứng từ"*, *"truyền bản/cổ bản"*).

---

## 7. Lộ trình thực hiện chi tiết (Sau khi được duyệt)

- **Task 1 — Thiết lập bài test chất lượng văn phong (`tests/unit/practice/practice-divination.test.ts`):**
  - Thêm bộ kiểm tra tự động (Red): 100 quẻ phải có `analysis` (2–3 đoạn, độ dài hợp lý) và `cultivationAdvice` (2 đoạn, đủ chiều sâu) độc nhất; **cấm** các cụm từ máy viết (`Nó khuyên|Nó mời|Nó nhấn`, `dữ kiện`, `chứng từ`, `cơ quan`, `truyền bản|cổ bản|dị bản`, `bằng giọng dịu hơn`, `khả năng có mặt`, `động tác trở về`); giữ nguyên các kiểm tra bảo vệ nghĩa đúng của quẻ 10, 26, 90, 99.
- **Task 2 — Biên tập lại Lô 1 & Lô 2 (Quẻ 1–50):**
  - Viết lại `analysis` và `cultivationAdvice` cho từng quẻ từ 1 đến 50, bám sát `poem`, `poemPhonetic`, `comment`, `omen`, `story`, `aspects` của chính quẻ đó; áp dụng sửa trường gốc theo phương án người dùng chọn.
- **Task 3 — Biên tập lại Lô 3 & Lô 4 (Quẻ 51–100):**
  - Viết lại `analysis` và `cultivationAdvice` cho từng quẻ từ 51 đến 100 (đặc biệt xử lý Quẻ 56, 58, 60, 65, 75, 88, 91, 100 đang có nhiều dấu vết máy viết/khảo dị).
- **Task 4 — Rà soát chéo toàn bộ 100 quẻ:**
  - Chạy script kiểm tra độ đa dạng câu mở đầu (tránh lặp *"Bài thơ..."* hay *"Hãy viết..."*), kiểm tra chính tả tiếng Việt, kiểm tra dấu ngoặc đơn và độ sát nghĩa từng quẻ.
- **Task 5 — Xác minh & Đồng bộ 2 nền tảng:**
  - Chạy `npx vitest run tests/unit/practice/practice-divination.test.ts` (PASS).
  - Chạy `npm run check` (0 errors, 0 warnings).
  - Kiểm tra hiển thị thực tế qua Playwright (`tests/e2e/practice-divination.spec.ts` trên mobile ~375px & desktop sáng/tối).
  - Chạy `npm run build:mobile` để đồng bộ web assets mới nhất vào `android/` và `ios/` theo quy tắc `GEMINI.md` mục 12.
  - Ghi nhật ký bàn giao tại `docs/session-logs/`.
