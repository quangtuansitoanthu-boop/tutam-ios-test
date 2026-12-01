# Kế Hoạch Tối Ưu Hóa Dữ Liệu Ngoại Tuyến, Giảm Dung Lượng Cập Nhật & Nâng Cấp Trải Nghiệm Media

> **Dự án**: `tutam-mobile` (Svelte 5 Runes + Capacitor 7 + Cloudflare D1/R2/Workers)  
> **Chủ đề**: Tách video ngoại tuyến sách *"Tuyển tập các bài pháp từ Facebook Quang Từ"*, nâng cấp trải nghiệm tải media sách *"Sứ mệnh độ vong"*, và tối ưu dung lượng bộ cài đặt đa nền tảng.  
> **Tác giả chia sẻ**: **Quang Từ** *(lưu ý chính tả: chữ Từ mang dấu huyền, tuyệt đối không viết nhầm thành Quang Tử)*.

---

## 0. NGUYÊN TẮC BẤT BIẾN & CHỈ ĐẠO CỐT LÕI

1. **Tuyệt đối KHÔNG nén ảnh Phật, Bồ Tát**:
   - Toàn bộ hình tượng Phật, Bồ Tát (trong `images/`, `images/le-phat/`, v.v.) được **giữ nguyên 100% bản gốc**, không nén độ phân giải, không hạ chất lượng nhằm bảo tồn sự tôn nghiêm, trang nghiêm và sắc nét tối đa.
2. **Nguyên tắc "Độ trong suốt cảm nhận" (Perceptual Transparency)**:
   - Các thành phần được tối ưu (âm thanh, ảnh bìa, font chữ) bắt buộc phải đạt ngưỡng: **Mắt người nhìn trên màn hình điện thoại và tai người nghe qua loa/tai nghe hoàn toàn KHÔNG THỂ phân biệt được sự suy giảm chất lượng so với bản gốc**.
3. **Bảo toàn 100% tính hoạt động ổn định của ứng dụng**:
   - Mọi thay đổi không được làm đổi đường dẫn gãy ảnh, không gây lỗi phát âm thanh trên các trình phát native (Android Media3 ExoPlayer, iOS AVPlayer, Webview Audio API), không gây lỗi màn hình trắng hay phá vỡ tương thích ngược với các phiên bản app người dùng đã cài đặt.
4. **Bảo vệ tuyệt đối dự án `tutam-main`**: Mọi điều chỉnh chỉ nằm trong phạm vi `tutam-mobile`.

---

## 1. BỐI CẢNH & NGUYÊN NHÂN DUNG LƯỢNG APP NẶNG

### 1.1 Vì sao cập nhật trên Google Play / App Store gần như phải tải lại toàn bộ?
* **20 Video trong sách "Tuyển tập các bài pháp từ Facebook Quang Từ"** nặng tới **~73.23 MB**, hiện đang bị nén cứng vào bộ cài APK / IPA.
* **Cơ chế Content Hash của Vite**: Khi build SvelteKit, các file JS/CSS đổi tên hash (`chunk-[hash].js`), khiến cơ chế tạo bản vá chênh lệch (Delta Update) của Google Play không thể ghép nối theo tên file cũ, buộc thiết bị phải tải lại toàn bộ khối mã nguồn web và media kèm theo.

### 1.2 Nhược điểm trải nghiệm người dùng (UX) hiện tại ở sách "Sứ mệnh độ vong"
* **Hộp thoại chỉ hỏi đúng 1 lần**: Khi mở sách lần đầu, nếu người dùng bấm *"Bỏ qua"* (vì đang dùng 4G hoặc vội), app lưu cờ vào bộ nhớ và **không bao giờ tự hiển thị lại nữa**.
* **Nút tải bị cuộn trôi**: Nút tải chỉ là dòng chữ ở đầu trang nội dung, khi cuộn xuống đọc các chương tiếp theo thì bị khuất hoàn toàn.
* **Biến mất khi tải xong**: Khi tải đủ ảnh, nút tự biến mất. Người dùng không biết mình đã dùng bao nhiêu MB bộ nhớ và **hoàn toàn không có nút Xóa ảnh để giải phóng dung lượng máy**.
* **Không có chỗ tìm kiếm cố định**: Thanh công cụ đọc sách (`ReaderToolbar`) và mục lục không có chỉ dẫn nào về việc tải hay quản lý dữ liệu.

---

## 2. BẢNG TỔNG HỢP CÁC HẠNG MỤC TỐI ƯU DUNG LƯỢNG

Dựa trên số liệu đo lường thực tế trên đĩa cứng thư mục `build/` (~220 MB):

| Hạng mục | Dung lượng hiện tại | Hướng xử lý | Dung lượng sau tối ưu | Mức giảm dự kiến | Cam kết chất lượng & Ổn định |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. 20 Video bài pháp Quang Từ** | **73.23 MB** | Tách sang tải theo nhu cầu (On-Demand qua CDN `media.quangtu.vn`) | **0.00 MB** *(trong bộ cài gốc)* | **Giảm 73.23 MB** | Xem online mượt mà khi có mạng; tải offline lưu vào máy khi cần |
| **2. Âm thanh (`assets/audio/`)** | **35.58 MB** | • Tiếng mõ: loop mẫu chuẩn 15s<br>• Chú Lăng Nghiêm & Nhạc thiền: chuẩn AAC-LC 80k/48kHz<br>• Tải thêm 2 bài nhạc thiền 16p | **~10.50 MB** | **Giảm ~25.00 MB** | Giữ nguyên tần số mẫu 48.000 Hz; tiếng mõ gõ êm đều 100% nguyên bản; tai nghe không nhận thấy khác biệt |
| **3. Ảnh bìa sách (`covers/`)** | **22.81 MB** | Chuyển đổi sang WebP Quality 82, kích thước chuẩn mobile `max-width: 600px` | **~3.80 MB** | **Giảm ~19.00 MB** | Giữ nguyên độ sắc nét từng nét chữ tiêu đề trên màn hình Retina; SSIM > 0.98 |
| **4. Ảnh tượng Phật & Bồ Tát** | **12.71 MB** | **GIỮ NGUYÊN 100% BẢN GỐC (KHÔNG NÉN)** | **12.71 MB** | **0.00 MB** | **Bảo tồn trọn vẹn độ trang nghiêm và sắc nét tuyệt đối** |
| **5. Font chữ (`fonts/`)** | **3.56 MB** | Nén TTF/OTF sang chuẩn WOFF2 (Brotli) | **~1.20 MB** | **Giảm ~2.36 MB** | Đầy đủ 100% glyph ký tự và dấu tiếng Việt |
| **TỔNG DUNG LƯỢNG ASSETS** | **~220 MB** | | **~90 – 95 MB** | **GIẢM ~120 – 125 MB** | **Bộ cài APK thực tế sẽ giảm từ 175 MB xuống chỉ còn ~35 – 45 MB!** |

---

## 3. THIẾT KẾ TRẢI NGHIỆM TẢI MEDIA (MÔ HÌNH 3 ĐIỂM CHẠM)

Áp dụng cho **Video sách Quang Từ** và nâng cấp đồng bộ cho **Ảnh sách Sứ Mệnh Độ Vong**:

```mermaid
flowchart TD
    subgraph Storage["Cloudflare R2 / CDN (media.quangtu.vn)"]
        CDN_Videos["20 Video bài pháp Quang Từ (fb-video-*.mp4)"]
        CDN_Images["Ảnh minh họa Sứ Mệnh Độ Vong"]
    end

    subgraph Touchpoints["3 Điểm Chạm Trực Quan Cho Người Dùng"]
        TP1["Điểm 1: Tải trực tiếp ngay dưới bài viết (In-place)"]
        TP2["Điểm 2: Nút quản lý cố định trên ReaderToolbar"]
        TP3["Điểm 3: Gợi ý lần đầu mở sách (có hướng dẫn đường quay lại)"]
    end

    subgraph UserAction["Trạng Thái Sử Dụng Của Người Đọc"]
        PlayOnline["Bấm Xem Online: Stream trực tiếp từ CDN, không tốn bộ nhớ máy"]
        DownloadOffline["Bấm Tải Về: Lưu vĩnh viễn vào Cache Storage máy để xem khi mất mạng"]
        ClearMemory["Bấm Xóa Dữ Liệu: Giải phóng tức thì bộ nhớ khi điện thoại bị đầy"]
    end

    Storage --> PlayOnline
    Touchpoints --> PlayOnline
    Touchpoints --> DownloadOffline
    DownloadOffline --> ClearMemory
```

### 3.1 Điểm chạm 1: Thao tác trực tiếp ngay tại từng Video trong bài đọc (In-place Action)
* **Khi chưa tải về máy**:
  * Phía dưới khung video hiển thị thanh điều khiển tinh tế:
    > `[⬇ Tải video về máy (~5.2 MB)]`
  * Nếu người dùng bấm **Play**: Video tự động phát trực tiếp (Stream) từ `https://media.quangtu.vn/videos/...` mà không cần tải trước, không chiếm bộ nhớ trong của máy.
  * Nếu người dùng bấm **Tải về**: Thanh tiến trình tải chạy trực tiếp ngay tại khung video.
* **Khi đã tải về máy**:
  * Chuyển sang huy hiệu xanh:
    > `[✓ Đã lưu ngoại tuyến (5.2 MB)]` kèm nút nhỏ `[Xóa]`
  * Khi bấm Play: Video phát tức thì từ bộ nhớ máy, hoạt động hoàn hảo khi tắt mạng / bật chế độ máy bay.

### 3.2 Điểm chạm 2: Nút quản lý cố định trên Thanh công cụ đọc sách (`ReaderToolbar`)
*Giải quyết triệt để vấn đề: sau này muốn tải hoặc muốn xóa thì không biết tìm ở đâu.*
* **Vị trí**: Nằm cố định trên thanh công cụ đọc sách (bên cạnh các nút chỉnh cỡ chữ, nền đọc, mục lục).
* **Biểu tượng**: Biểu tượng tải xuống `[⬇]` kèm chấm trạng thái (chấm cam nếu chưa tải đủ, chấm xanh nếu đã tải trọn bộ).
* **Hộp thoại trung tâm khi bấm vào**:
  * Tiêu đề: **Quản lý dữ liệu ngoại tuyến**.
  * Đối với sách của **Quang Từ**:
    * Thống kê: *"Đã tải: 5 / 20 video (18.4 MB / 73.2 MB)"*.
    * Nút hành động: **[Tải tất cả 20 video (~73.2 MB)]** (kèm % tiến độ).
    * Nút giải phóng bộ nhớ: **[Xóa toàn bộ video đã tải]** (có xác nhận).
  * Đối với sách **Sứ mệnh độ vong**:
    * Thống kê: *"Đã tải: 45 / 45 ảnh minh họa (11.8 MB)"*.
    * Nút hành động: **[Tải toàn bộ ảnh]** / **[Xóa toàn bộ ảnh đã lưu]**.
* **Đặc tính**: Luôn hiển thị cố định ở mọi chương đọc, không bao giờ bị cuộn trôi.

### 3.3 Điểm chạm 3: Thông báo gợi ý lần đầu mở sách (Thân thiện, có đường dẫn lại)
* Khi lần đầu mở sách có media lớn:
  * Xuất hiện thông báo trang nhã:
    > *"Sách này có 20 video bài pháp (~73 MB). Bạn có thể xem online khi có mạng hoặc tải về máy để xem ngoại tuyến mọi lúc mọi nơi."*
  * Hai nút: **[Tải ngay]** hoặc **[Để sau (xem online)]**.
  * Dòng chỉ dẫn nhỏ phía dưới: *"Bạn có thể tải lại hoặc xóa video bất cứ lúc nào qua biểu tượng [⬇] trên thanh công cụ đọc."*

---

## 4. CHI TIẾT KỸ THUẬT VỀ BẢO TOÀN CHẤT LƯỢNG & TÍNH ỔN ĐỊNH

### 4.1 Chi tiết nén âm thanh an toàn (`assets/audio/`)
1. **Tiếng mõ (`tieng-mo.m4a`)**:
   - File gốc dài 5 phút 40 giây (2.72 MB) thực chất là tiếng mõ gõ lặp lại tuần hoàn.
   - Trích xuất 1 chu kỳ chuẩn dài 10 – 15 giây (chứa khoảng 8 – 12 tiếng gõ hoàn hảo nhất, không bị méo đuôi âm).
   - Tích hợp thuộc tính phát lặp nhịp nhàng (`loop = true`) trong trình phát âm thanh native và web.
   - **Cam kết**: Giữ nguyên vẹn 100% âm sắc tiếng mõ gỗ ấm áp, không suy hao bất kỳ chi tiết nào, tiết kiệm ngay **~2.5 MB**.
2. **Chú Lăng Nghiêm (`chu-lang-nghiem.mp3`)**:
   - Mã hóa sang định dạng AAC-LC chất lượng cao với tần số lấy mẫu giữ nguyên **44.100 Hz / 48.000 Hz**.
   - Âm thanh tụng niệm là đơn âm (mono voice), việc tối ưu kênh và mã hóa hiện đại giúp dải âm tụng trong trẻo, trang nghiêm, giảm từ 7.7 MB xuống còn **~2.8 MB**.
3. **Nhạc thiền**:
   - Giữ nguyên 1 bài nhạc thiền chất lượng cao sẵn trong app. Hai bài dài 16 phút chuyển sang cơ chế tải thêm trên giao diện khi người dùng muốn đổi nhạc thiền.

### 4.2 Chi tiết tối ưu ảnh bìa sách (`covers/`)
1. **Định dạng**: Chuyển từ JPG/PNG sang **WebP**.
2. **Kích thước**: Đặt `max-width: 600px` (chiều cao co dãn theo tỷ lệ gốc). Khổ 600px đảm bảo hiển thị sắc nét gấp đôi so với kích thước khung ảnh trên màn hình điện thoại Retina 3x.
3. **Mức nén**: Đặt `Quality: 82` (mức cao hơn khuyến nghị thông thường của Google là 75-80), đảm bảo chữ thư pháp và tiêu đề sách không có răng cưa, màu sắc giữ nguyên vẹn.
4. **Tính ổn định**: Duy trì nguyên vẹn cấu trúc đường dẫn hoặc tạo cơ chế fallback tự động, kiểm tra trên toàn bộ danh mục bài viết để không xảy ra hiện tượng mất ảnh bìa.

### 4.3 Chi tiết nén font chữ (`fonts/`)
1. Chuyển đổi định dạng TTF/OTF sang **WOFF2**. WOFF2 là chuẩn mở được hỗ trợ 100% trên cả Android Webview (Chromium) và iOS Webview (WebKit).
2. Giữ nguyên toàn bộ bảng mã ký tự Unicode tiếng Việt, không lược bỏ glyph nào.

---

## 5. LỘ TRÌNH TRIỂN KHAI TỪNG BƯỚC

* **Bước 1 (Chuẩn bị dữ liệu CDN)**: Kiểm tra và xác nhận toàn bộ 20 video của tác giả Quang Từ và ảnh sách Sứ mệnh độ vong đã sẵn sàng trên Cloudflare R2 / CDN `media.quangtu.vn`.
* **Bước 2 (Tách video khỏi Mobile Build)**: Cập nhật `scripts/build-mobile.mjs` để loại trừ `static/videos/` khi đóng gói Android/iOS, kiểm tra kích thước build giảm ngay ~73 MB.
* **Bước 3 (Xây dựng Client Media Cache)**:
  - Tạo module `src/lib/browser/facebook-videos-cache.ts` hỗ trợ tải lẻ từng video, tải tất cả, xóa cache và xử lý Range Request (HTTP 206) để hỗ trợ tua thanh thời gian video.
  - Bổ sung hàm xóa cache ảnh trong `src/lib/browser/mission-book-images.ts`.
* **Bước 4 (Thiết kế UI 3 Điểm Chạm)**:
  - Tích hợp nút tải lẻ dưới khung video trong bài đọc.
  - Thêm nút quản lý dữ liệu ngoại tuyến trên `ReaderToolbar.svelte`.
  - Thiết kế hộp thoại `ReaderMediaModal.svelte` hiển thị thống kê MB và nút Xóa / Tải lại.
* **Bước 5 (Tối ưu Âm thanh & Ảnh bìa an toàn)**:
  - Tối ưu sample lặp tiếng mõ, nén AAC-LC Chú Lăng Nghiêm.
  - Chuyển đổi ảnh bìa sang WebP Quality 82.
  - Chuyển đổi font chữ sang WOFF2.
* **Bước 6 (Kiểm thử thực tế & Bàn giao)**:
  - Chạy toàn bộ test suite (`npm test`).
  - Kiểm tra trực quan trên trình duyệt và thiết bị thật (nghe thử âm thanh, xem thử ảnh bìa và video offline).
  - Đóng gói file APK release để đối chiếu dung lượng thực tế giảm từ ~175 MB xuống ~35 – 45 MB.

---

## 6. KẾT LUẬN
Kế hoạch này kết hợp hoàn hảo giữa **sự tôn kính văn hóa Phật giáo** (bảo tồn nguyên vẹn 100% hình tượng Phật, Bồ Tát), **độ sắc nét âm thanh/hình ảnh** (không để người dùng nhận thấy suy giảm chất lượng), và **sự tiện lợi tối đa** (luôn biết tìm nút tải/xóa ở đâu trên thanh công cụ đọc sách).
