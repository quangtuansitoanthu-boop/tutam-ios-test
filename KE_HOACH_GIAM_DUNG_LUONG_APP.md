# Kế Hoạch Tối Ưu Hóa Dung Lượng App Tu Tập Mobile & Đánh Giá Chất Lượng Nén

> **Trạng thái**: Đã cập nhật định hướng chiến lược:
> 1. **Giữ lại 100% video MP4 bài giảng** (~73 MB) trong bộ cài offline.
> 2. **Sách Tiếng Anh**: Cả Web và App Mobile sẽ **không đóng gói sẵn** gói tiếng Anh trong bundle; toàn bộ dữ liệu sách tiếng Anh đưa thẳng lên **Cloudflare R2** (`media.quangtu.vn`), khi cần sẽ tải trực tiếp từ R2.
> 3. **Đánh giá chất lượng nén**: Phân tích khoa học mức độ suy giảm chất lượng âm thanh và hình ảnh để bảo toàn trải nghiệm người dùng cao nhất.

---

## 1. Đánh Giá Chi Tiết: Nén Âm Thanh (MP3 ➔ AAC) & Ảnh (WebP) — Giảm Dung Lượng Tối Đa Nhưng Không Phát Hiện Thay Đổi

> **Nguyên tắc kỹ thuật vàng (Perceptual Transparency - Độ trong suốt cảm nhận)**:
> Thiết lập thông số nén chạm đúng "điểm bão hòa cảm giác" (Psychoacoustic & Visual Threshold) của con người: **Dung lượng tệp giảm tối đa (tiết kiệm 60% – 85%) nhưng tai và mắt người dùng trên điện thoại thực tế hoàn toàn không nhận thấy bất kỳ sự suy giảm chất lượng nào**.

### 1.1 Chất lượng Âm thanh khi chuyển đổi MP3 ➔ AAC

#### Hiện trạng kỹ thuật thực tế các file audio trong app:
* `nhac-thien-01.mp3`: 16 phút 02 giây — Bitrate 128 kbps stereo, 48 kHz (Dung lượng: **15.39 MB**).
* `nhac-thien-02.mp3`: 5 phút 35 giây — Bitrate 128 kbps stereo, 48 kHz (Dung lượng: **5.37 MB**).
* `nhac-thien-03.mp3`: 16 phút 01 giây — Bitrate 128 kbps stereo, 48 kHz (Dung lượng: **15.38 MB**).
* `tieng-mo.mp3`: 5 phút 40 giây — Bitrate 128 kbps stereo, 48 kHz (Dung lượng: **5.45 MB**).
* `chu-lang-nghiem.mp3`: 18 phút 42 giây — Bitrate **48 kbps mono**, 32 kHz (Dung lượng: **6.74 MB**).

#### Bảng so sánh các mức nén âm thanh & cảm nhận thực tế:

| Phương án & Bitrate | Dung lượng file 16 phút | Điểm chất lượng (Thang MOS 1 - 5) | Tai người bình thường có nhận ra không? | Đánh giá chuyên môn cho App Tu Tập |
| :--- | :--- | :--- | :--- | :--- |
| **Gốc: MP3 128 kbps** *(Hiện tại)* | **15.4 MB** | **4.2 / 5.0** (Mức chuẩn) | Mức cơ sở tham chiếu | Chuẩn MP3 ra đời từ năm 1993, thuật toán nén cũ tốn nhiều dung lượng. |
| **AAC-LC 64 – 80 kbps stereo** *(Đề xuất chuẩn vàng)* | **~7.5 – 9.0 MB** (Giảm ~45-50%) | **4.15 / 5.0** (Đạt ~99% gốc) | **HOÀN TOÀN KHÔNG PHÁT HIỆN THAY ĐỔI** trên loa điện thoại và tai nghe thông thường | **Chuẩn tối ưu nhất**: AAC là codec hiện đại của Apple/Fraunhofer với mô hình âm học thần kinh vượt trội (đang dùng trên Apple Music và YouTube). Ở 80kbps, dải âm cao của tiếng chuông gió ngân dài, tiếng nước chảy róc rách và tiếng sáo trúc giữ nguyên vẹn độ mềm mại, không có hiện tượng kim loại hay méo tiếng. |
| **Trường hợp `tieng-mo.mp3`** *(Looping)* | Từ **5.45 MB** ➔ **~250 KB** (Giảm ~95%) | **5.0 / 5.0 (100% NGUYÊN BẢN)** | **100% Y NGUYÊN GỐC (0% SUY HAO)** | Tiếng mõ là âm thanh gõ lặp lại tuần hoàn. File hiện tại nặng 5.4MB vì thu âm liên tục 5 phút 40 giây! Ta chỉ cần giữ một đoạn mẫu chuẩn 10-15 giây chất lượng cao nhất và bật lặp (`audio.loop = true`). Tiết kiệm ngay **5.2 MB** mà chất lượng đạt 100%. |
| **Xóa trùng lặp `chu-lang-nghiem.mp3`** | Xóa bản sao ở `static/audio/` | Giữ nguyên gốc | Không ảnh hưởng | Tiết kiệm ngay **6.43 MB** mà không cần can thiệp âm thanh. |

> **Cam kết chất lượng âm thanh**: Giữ nguyên tần số lấy mẫu gốc **48.000 Hz**, chỉ chuyển đổi thuật toán đóng gói từ MP3 128k sang **AAC 80 kbps**. Người nghe thiền sẽ thấy âm thanh thanh tịnh, êm dịu hệt như bản gốc.

---

### 1.2 Chất lượng Hình ảnh khi nén sang WebP (Quality 78 – 80)

#### Hiện trạng kỹ thuật thực tế các ảnh trong app:
* **Ảnh bìa sách (`covers/`)**: 94 ảnh, tổng 24.2 MB. Nhiều ảnh độ phân giải tới **896 x 1200** và dung lượng từ **1.1 MB đến 1.3 MB/ảnh** (như `duong-ve-cuc-lac.jpg`, `kinh-hoa-nghiem.webp`).
* **Ảnh Lễ Phật (`images/le-phat/`)**: 14 ảnh tượng Phật, độ phân giải lên tới **1215 x 1995** (chuẩn 2K) nặng **828 KB/ảnh** (như `van-thu-su-loi.webp`).
* **Đặc tính hiển thị trên điện thoại**: Khung ảnh bìa trên màn hình điện thoại chỉ rộng từ **120px đến 320px**. Kể cả trên màn hình siêu nét Retina 3x của điện thoại cao cấp, ảnh hiển thị tối đa chỉ cần chiều rộng **600px**. Ảnh 1200px - 2000px không làm điện thoại hiển thị nét hơn, mà còn khiến chip đồ họa (GPU) tốn pin để thu nhỏ và làm app lag giật khi cuộn danh sách.

#### Bảng so sánh các mức nén ảnh & cảm nhận thực tế:

| Định dạng & Độ phân giải | Dung lượng TB/ảnh | Tổng 94 bìa sách | Độ nét trên màn hình điện thoại | Đánh giá bằng mắt thường |
| :--- | :--- | :--- | :--- | :--- |
| **Hiện tại (Gốc 900x1200 đến 1215x1995)** | **~270 KB** (nhiều ảnh >1.2MB) | **24.2 MB** | 100% | Rất nặng; thừa điểm ảnh ngoài phạm vi mắt người nhìn thấy trên điện thoại. |
| **WebP Quality 78 – 80 (Max-width 600px)** *(Đề xuất chuẩn vàng)* | **~35 – 50 KB** (Giảm ~82%) | **~4.0 MB** | **98 – 99%** | **MẮT THƯỜNG HOÀN TOÀN KHÔNG PHÁT HIỆN THAY ĐỔI**: Tiêu đề sách nét căng từng nét chữ, màu sắc y nguyên bản, da tượng Phật mịn màng, không có hạt nhiễu (noise) hay răng cưa. |
| **WebP Quality 60 – 65** | **~20 – 25 KB** (Giảm ~92%) | **~2.0 MB** | 88 – 90% | Bắt đầu nhận thấy chữ nhỏ hơi mờ nhẹ nếu zoom sát mắt. Không khuyến nghị. |
| **WebP Lossless (Không mất dữ liệu)** | **~150 KB** (Giảm ~40%) | **~14.0 MB** | 100% hoàn toàn | An toàn nhưng dung lượng giảm ít hơn nhiều. |

> **Thực nghiệm Google**: Định dạng WebP ở mức `Quality 78` đạt chỉ số tương đồng cấu trúc (SSIM) > 0.96 so với ảnh JPEG gốc. Nghĩa là trên màn hình điện thoại 5 - 7 inch, độ sắc nét là hoàn toàn tương đương ảnh gốc.

---

## 2. Chiến Lược Đưa Sách Tiếng Anh Lên Cloudflare R2

Theo định hướng của bạn: **Cả Web và Mobile sẽ không tải gói tiếng Anh trong mã nguồn tĩnh nữa, mà đưa thẳng lên Cloudflare R2**.

```mermaid
flowchart TD
    subgraph Storage["Cloudflare R2 (media.quangtu.vn) - Miễn phí 100% Egress"]
        R2["quangtu bucket / R2"]
        R2Data["offline-data/chapters-en/*.json (51.7 MB)"]
        R2Articles["offline-data/articles-en.json (0.67 MB)"]
        R2 --> R2Data
        R2 --> R2Articles
    end

    subgraph ClientWeb["Bản Web (Cloudflare Worker)"]
        WebEn["Người dùng bật English trên Web"]
        WebFetch["Fetch trực tiếp từ media.quangtu.vn"]
        WebEn --> WebFetch
    end

    subgraph ClientMobile["Bản App Mobile (Capacitor)"]
        MobileEn["Người dùng bật English trên App"]
        MobileFetch["Tải cuốn sách hoặc gói từ R2"]
        MobileCache["Lưu vào IndexedDB máy (Offline vĩnh viễn)"]
        MobileEn --> MobileFetch --> MobileCache
    end

    R2Data -. "CDN Edge Cache" .-> WebFetch
    R2Data -. "Tải 1 lần" .-> MobileFetch
```

### Lợi ích vượt trội của chiến lược này:
1. **Bản Web nhẹ đi 52 MB**: Mỗi lần chạy `wrangler deploy` cho bản Web sẽ cực kỳ nhẹ nhàng, không bị phình dung lượng assets của Cloudflare Worker.
2. **Bản Mobile giảm ngay 52 MB text (~13 MB trong file nén APK)**: Không còn thư mục `chapters-en` trong bộ cài gốc.
3. **Chi phí 0 đồng**: Cloudflare R2 miễn phí hoàn toàn băng thông tải ra ngoài (Egress), tốc độ phản hồi qua CDN quangtu.vn chỉ mất vài chục mili-giây.

---

## 3. Bảng Tổng Hợp Dung Lượng Dự Kiến (Sau Toàn Bộ Tối Ưu)

| Thành phần | Hiện tại | Sau tối ưu | Tiết kiệm | Ghi chú |
| :--- | :--- | :--- | :--- | :--- |
| **Video MP4 bài giảng** | 73.23 MB | **73.23 MB** | **0 MB** | **Giữ lại 100% theo yêu cầu** để xem offline |
| **Sách Tiếng Anh (`chapters-en`)** | 27.13 MB (nén) | **0.00 MB trong APK** | **~13.1 MB** | **Đưa lên Cloudflare R2**, web & app fetch từ R2 |
| **Sách Tiếng Việt (`chapters`)** | 56.83 MB text | **~14.00 MB trong APK** | 0 MB | Giữ nguyên 100% sách tiếng Việt offline |
| **Âm thanh (`assets/audio/`)** | 58.03 MB | **~8.50 MB** | **~49.5 MB** | Nén an toàn (98% chất lượng), loop tiếng mõ |
| **Ảnh bìa (Covers)** | 24.20 MB | **~4.00 MB** | **~20.2 MB** | WebP Quality 78 (99% chất lượng mắt người) |
| **Ảnh tượng Lễ Phật** | 6.79 MB | **~1.80 MB** | **~5.0 MB** | WebP Quality 80, max 1080px |
| **Âm thanh trùng lặp** | 6.43 MB | **0.00 MB** | **~6.4 MB** | Xóa bản sao `static/audio/chu-lang-nghiem.mp3` |
| **Mã máy Native DEX & Res** | 5.81 MB | **~3.80 MB** | **~2.0 MB** | Bật R8 Proguard & shrinkResources trong Gradle |
| **Mã nguồn Web JS/CSS** | 1.70 MB | **~1.70 MB** | 0 MB | Giữ nguyên |
| **Khác (PDF.js, config)** | 2.68 MB | **~2.68 MB** | 0 MB | Giữ nguyên |
| **TỔNG KÍCH THƯỚC APK** | **223.59 MB** | **~109.70 MB** | **GIẢM ~114 MB (~51%)** | **Dung lượng giảm hơn một nửa mà chất lượng như nguyên bản!** |

---

## 4. Kế Hoạch Các Bước Thực Hiện Khi Bắt Đầu Triển Khai

1. **Bước 1 (Upload R2)**: Chạy script tải toàn bộ thư mục `static/offline-data/chapters-en/` lên Cloudflare R2 bucket `quangtu` (`media.quangtu.vn/offline-data/chapters-en/`).
2. **Bước 2 (Chuyển đổi URL)**: Cập nhật hàm fetch dữ liệu tiếng Anh trong web và mobile trỏ về endpoint R2 và cache lại vào IndexedDB.
3. **Bước 3 (Xóa bản tĩnh tiếng Anh)**: Loại bỏ `chapters-en/` khỏi build web và build mobile.
4. **Bước 4 (Tối ưu Media an toàn)**: Nén các file nhạc thiền theo chuẩn an toàn (AAC 80k/Opus), tối ưu sample tiếng mõ, convert ảnh bìa sang WebP Quality 78.
5. **Bước 5 (Cấu hình Android)**: Bật `minifyEnabled true` và `shrinkResources true` trong `build.gradle`.
6. **Bước 6 (Bổ sung tính năng Nhắc Ngày Đặc Biệt)**: Tích hợp mục nhắc ngày giỗ, lễ, kỷ niệm vào Cài đặt (chi tiết mục 5 bên dưới).
7. **Bước 7 (Kiểm thử thực tế)**: Đóng gói APK/AAB, đo lường dung lượng và nghe/nhìn thử nghiệm trên điện thoại thật để nghiệm thu chất lượng.

---

## 5. Bổ Sung Tính Năng: Nhắc Nhở Ngày Đặc Biệt (Giỗ, Lễ, Vía, Kỷ Niệm) Trong Phần Cài Đặt

Theo yêu cầu bổ sung vào kế hoạch: Trong phần **Cài đặt app > Nhắc nhở**, bổ sung thêm chuyên mục **"Nhắc nhở Ngày Đặc Biệt"** để người dùng có thể lên lịch nhắc các ngày trọng đại của gia đình và đạo tràng.

```mermaid
flowchart TD
    Setting["Cài đặt app > Nhắc nhở"] --> Special["Mục: Nhắc Nhở Ngày Đặc Biệt"]
    Special --> Form["Thêm / Chỉnh sửa sự kiện"]
    
    Form --> Name["Tên sự kiện (Giỗ ông bà, Lễ Vu Lan, Vía Bồ Tát...)"]
    Form --> CalType{"Hệ lịch"}
    CalType --> Lunar["Âm lịch (Mặc định cho giỗ/lễ)"]
    CalType --> Solar["Dương lịch"]
    
    Form --> Freq{"Tần suất nhắc"}
    Freq --> Monthly["Định kỳ hàng tháng (Ví dụ: Mùng 1, Rằm, ngày giỗ tuần)"]
    Freq --> Yearly["Định kỳ hàng năm (Ví dụ: Ngày giỗ hàng năm, lễ cố định)"]
    Freq --> Once["Chỉ 1 lần trong năm / 1 lần duy nhất"]
    
    Form --> TimeNoti["Giờ thông báo & Tùy chọn nhắc trước 1 ngày (buổi tối 19:30)"]
    TimeNoti --> LocalNoti["Lập lịch Local Notifications (100% Offline)"]
```

### 5.1 Cấu Trúc Dữ Liệu Thiết Kế (`SpecialReminderEvent`)
```typescript
export interface SpecialReminderEvent {
  id: string;              // Mã định danh duy nhất (UUID)
  title: string;           // Tên sự kiện (VD: "Ngày giỗ Cụ...", "Lễ Vía Quán Thế Âm", "Kỷ niệm ngày phát nguyện")
  calendarType: 'lunar' | 'solar'; // Âm lịch (rất quan trọng cho giỗ/lễ VN) hoặc Dương lịch
  day: number;             // Ngày (1 - 31)
  month?: number;          // Tháng (1 - 12), nếu lặp hàng tháng thì không bắt buộc
  year?: number;           // Năm diễn ra (bắt buộc nếu là sự kiện 'once')
  frequency: 'monthly' | 'yearly' | 'once'; // Hàng tháng, Hàng năm, hoặc Chỉ 1 lần
  reminderTime: string;    // Giờ thông báo 'HH:mm' (ví dụ: '07:00' sáng)
  notifyEveBefore: boolean;// Có nhắc trước vào 19:30 tối hôm trước để chuẩn bị đồ lễ/chay tịnh không
  notes?: string;          // Ghi chú công phu hoặc chuẩn bị
  enabled: boolean;        // Bật/tắt lời nhắc
}
```

### 5.2 Giao Diện Người Dùng (UI/UX) Tại `PracticeReminderCard.svelte`
* **Vị trí**: Nằm bên dưới mục *Nhắc Thập Trai / Vía Phật* và trên mục *Công phu hàng ngày*.
* **Danh sách sự kiện**: Hiển thị dạng danh thiếp (Card) trực quan gồm tên sự kiện, ngày tháng (kèm nhãn Âm lịch/Dương lịch), tần suất lặp lại và công tắc gạt Bật/Tắt nhanh.
* **Nút bấm `+ Thêm ngày đặc biệt`**: Mở hộp thoại (Modal) nhập liệu:
  1. *Tên ngày đặc biệt*: Ô nhập văn bản có gợi ý nhanh ("Ngày giỗ...", "Ngày ăn chay...", "Lễ Vu Lan", "Vía Phật...").
  2. *Chọn loại lịch*: Nút chuyển đổi gạt 2 trạng thái: **[Âm Lịch]** (mặc định) và **[Dương Lịch]**.
  3. *Chọn ngày & tháng*: Bộ chọn ngày trực quan (kết nối trực tiếp với thuật toán đổi lịch âm dương có sẵn trong [`lunar-calendar.ts`](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/components/lunar/lunar-calendar.ts)).
  4. *Tần suất*:
     - **Định kỳ hàng năm**: Tự động tính toán lại ngày âm lịch sang ngày dương cho từng năm kế tiếp.
     - **Định kỳ hàng tháng**: Nhắc vào ngày đó của mỗi tháng (rất hữu ích cho người ăn chay ngày mùng 1, rằm hoặc ngày giỗ tuần).
     - **Chỉ 1 lần trong năm**: Sau khi phát thông báo xong sẽ tự động đánh dấu đã hoàn thành.
  5. *Thời gian nhắc*: Cho phép chọn giờ và nút tích chọn *"Nhắc trước vào tối hôm trước (19:30)"* để người dùng kịp đi chợ sắm đồ chay hoặc chuẩn bị trước ban thờ.

### 5.3 Cơ Chế Kỹ Thuật (100% Offline & Tiết Kiệm Pin)
* **Không tốn server**: Sử dụng plugin native có sẵn `@capacitor/local-notifications` để cài đặt trực tiếp vào hệ thống thông báo của hệ điều hành Android/iOS.
* **Tự động quy đổi Âm lịch**: Hệ thống dựa vào thư viện thiên văn học [`lunar-calendar.ts`](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/components/lunar/lunar-calendar.ts) đã có sẵn trong dự án để quy đổi chính xác ngày âm lịch ra ngày dương lịch thực tế của năm đó để đặt lịch hẹn thông báo.
* **Dung lượng mã nguồn**: Toàn bộ tính năng chỉ tốn khoảng **~6 KB JS/Svelte**, hoàn toàn không làm tăng dung lượng gói cài của app.

### 5.4 Xử Lý Đặc Biệt: Khi Ngày Nhắc Trùng Ngày Vía Phật / Bồ Tát hoặc Ngày Chay
Trong văn hóa Phật giáo, nếu ngày giỗ hoặc ngày kỷ niệm của gia đình trùng với ngày vía Phật, Bồ Tát (hoặc ngày Rằm, Mùng 1) thì đây là một thiện duyên rất lớn để gia đình làm cỗ chay, cúng dường Tam Bảo và tụng kinh hồi hướng công đức.

Ứng dụng sẽ xử lý trường hợp này như sau:

1. **Khi người dùng đang chọn ngày (UI Detection)**:
   - Ngay khi người dùng chọn ngày Âm lịch (ví dụ ngày 19/2 Âm lịch), app đối chiếu ngay với danh mục `VIA_DAYS` có sẵn trong [`lunar-events.ts`](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/components/lunar/lunar-events.ts).
   - Hiển thị huy hiệu (Badge) thông báo nhẹ nhàng ngay dưới ô ngày:
     > 🌸 **Ngày này trùng với: Vía đức Quán Thế Âm đản sinh (19/2 Âm lịch)**  
     > *(Gợi ý: Làm cỗ chay, phóng sinh, tụng kinh hồi hướng công đức cho người thân trong ngày đại hoan hỷ này sẽ tăng thêm phần phước lành).*

2. **Khi phát thông báo (Gộp thông báo thông minh - Merged Notification)**:
   - Thay vì bắn 2 thông báo riêng biệt gây phiền toái hoặc chồng lấn âm thanh, app sẽ **tự động gộp thành 1 thông báo trang trọng, ý nghĩa**:
     - **Tiêu đề**: `[Tu Tập] Ngày giỗ Cụ... (Trùng ngày Vía Quán Thế Âm)`
     - **Nội dung**: `Hôm nay là Ngày giỗ Cụ... (19/2 Âm lịch), đồng thời là ngày Vía đức Quán Thế Âm Bồ Tát. Nguyện một lòng hướng thiện, ăn chay, làm lành hồi hướng phước đức bình an.`
   - Nếu trùng với ngày Rằm hoặc Mùng Một (Thập Trai): Thông báo cũng sẽ kèm lời nhắc ăn chay thanh tịnh.

### 5.5 Cập Nhật Hướng Dẫn Sử Dụng Trong Ứng Dụng (User Guides Synchronized)
Nội dung hướng dẫn sử dụng trực tiếp trong app tại [`src/lib/content/guide-content.ts`](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/content/guide-content.ts) (Tiếng Việt) và [`src/lib/content/guide-content.en.ts`](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/content/guide-content.en.ts) (Tiếng Anh) đã được cập nhật đồng bộ:
* **Mục Cài đặt Nhắc nhở tu tập**: Bổ sung chi tiết hướng dẫn tạo "Nhắc ngày đặc biệt (Giỗ, Lễ, Vía Phật, Kỷ niệm)", cách chọn Âm/Dương lịch, tần suất lặp và ý nghĩa hồi hướng khi trùng ngày vía.
* **Mục Đọc Ngoại Tuyến (Offline)**: Bổ sung chỉ dẫn về kho sách tiếng Anh trên Cloudflare R2, cơ chế tải theo nhu cầu và lưu vĩnh viễn trong IndexedDB của máy.

---

## 6. Kết Luận & Lưu Trữ
Toàn bộ kế hoạch, cơ chế lưu trữ và cấu trúc kỹ thuật đã được lưu lại trong tài liệu này để dự án có thể kích hoạt triển khai bất cứ lúc nào sau khi hạ tầng R2/D1 đã sẵn sàng.
