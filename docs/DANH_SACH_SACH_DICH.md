# DANH SÁCH SÁCH BIÊN DỊCH TIẾNG ANH & HƯỚNG DẪN BỔ SUNG

Tài liệu này lưu trữ và theo dõi các đầu sách đã được dịch/bản địa hóa sang tiếng Anh trong ứng dụng **Tu Tâm Mobile**, đồng thời hướng dẫn quy trình bổ sung sách dịch mới từ trang web/hệ thống vào ứng dụng.

---

## 1. Cấu Trúc Dữ Liệu & Cơ Chế Hoạt Động

Ứng dụng hỗ trợ 2 lớp dữ liệu khi chuyển sang ngôn ngữ tiếng Anh (`en`):

### A. Lớp 1: Bản dịch siêu dữ liệu (Metadata Translation)
- **Tập tin quản lý:** `src/lib/domain/library/localized-article.ts`
- **Tác dụng:** Dịch tự động tiêu đề sách, tên tác giả, tóm tắt nội dung khi hiển thị trên:
  - Trang chủ (danh sách sách, thẻ bài viết `ArticleCard`)
  - Thanh bên trái `LibrarySidebar` (sách xem nhiều nhất)
  - Đầu trang đọc sách `ReaderBoundary` (thanh tiêu đề sách)
- Hiện đã có hơn **39 cuốn sách** được lập sẵn bản dịch tiêu đề và mô tả chính xác.

### B. Lớp 2: Bản dịch nội dung chương sách Offline (Offline Chapters Translation)
- **Thư mục tiếng Việt gốc:** `static/offline-data/chapters/{articleId}.json`
- **Thư mục tiếng Anh dịch sẵn:** `static/offline-data/chapters-en/{articleId}.json`
- **Tập tin phân giải offline:** `src/lib/browser/offline-bundled-resolver.ts`
- **Cơ chế:** Khi người dùng bật tiếng Anh (`en`) và mở một cuốn sách (ví dụ `tt_1781081372340_1_xqcxo` — *Sứ Mệnh Độ Vong*), trình đọc sẽ ưu tiên nạp file từ `chapters-en/{articleId}.json`. Nếu có sẵn, nội dung tiếng Anh offline sẽ hiển thị tức thì không cần mạng và **không cần gọi máy dịch tự động**.

---

## 2. Bảng Theo Dõi Trạng Thái Các Sách Đã Dịch

| ID Sách | Tên Tiếng Việt | Tên Tiếng Anh (English Title) | Tác Giả | Trạng Thái Chương |
| :--- | :--- | :--- | :--- | :--- |
| `tt_1781081372340_1_xqcxo` | SỨ MỆNH ĐỘ VONG — 50 Câu Chuyện Nhân Quả | MISSION OF LIBERATING SPIRITS — 50 Karmic Stories | Quang Từ | ✅ Đầy đủ 50 chương offline |
| `tuyen-tap-phap-facebook-quang-tu` | Tuyển tập chia sẻ Phật pháp trên Facebook | Dharma Teachings & Reflections on Facebook | Quang Từ | ✅ Đầy đủ chương offline |
| `tt_kinh_hoa_nghiem` | Kinh Hoa Nghiêm | Avatamsaka Sutra (Flower Adornment Sutra) | Đại Thừa | ℹ️ Đã dịch tiêu đề & mô tả |
| `tt_kinh_tieu_bo` | Kinh Tiểu Bộ (Khuddaka Nikaya) | Khuddaka Nikaya (Minor Collection) | Tam Tạng Pali | ℹ️ Đã dịch tiêu đề & mô tả |
| `tt_kinh_trung_bo` | Kinh Trung Bộ (Majjhima Nikaya) | Majjhima Nikaya (Middle-Length Discourses) | Tam Tạng Pali | ℹ️ Đã dịch tiêu đề & mô tả |
| `tt_kinh_truong_bo` | Kinh Trường Bộ (Digha Nikaya) | Digha Nikaya (Long Discourses) | Tam Tạng Pali | ℹ️ Đã dịch tiêu đề & mô tả |
| `tt_kinh_truong_a_ham` | Kinh Trường A-Hàm | Dirgha Agama (Long Agama Discourses) | Hán Tạng | ℹ️ Đã dịch tiêu đề & mô tả |
| `tt_than_tang_thien_truc` | Thần Tăng Thiên Trúc | Divine Monks of Ancient India | Truyện Kể | ℹ️ Đã dịch tiêu đề & mô tả |
| `tt_klngl_q01` đến `q10` | Kinh Lăng Nghiêm Lược Giải (Q.1 — Q.10) | Surangama Sutra Commentary (Vol 1 — 10) | HT. Tuyên Hóa | ℹ️ Đã dịch tiêu đề & mô tả |
| `book_03e41ad07b2192eab5...` | Báo Ứng Hiện Đời | Karmic Retribution in Modern Life | Quả Hồng | ℹ️ Đã dịch tiêu đề & mô tả |
| `book_1787189827026_8b56...` | Nhân Quả Luân Hồi & Phương Pháp Chuyển Nghiệp | Karma, Rebirth & Karmic Transformation | Phật Học | ℹ️ Đã dịch tiêu đề & mô tả |
| `book_1788356229855_48d0...` | Tuyển Tập Nghi Thức Sám Hối & Tụng Niệm | Repentance Rituals & Chanting Manual | Phật Học | ℹ️ Đã dịch tiêu đề & mô tả |
| `book_1788482371938_34f4...` | Kinh Địa Tạng Bồ Tát Bổn Nguyện Giảng Giải | Commentary on Ksitigarbha Bodhisattva Sutra | HT. Tuyên Hóa | ℹ️ Đã dịch tiêu đề & mô tả |
| `book_1d90dbea5600ee1738...` | Liễu Phàm Tứ Huấn | Liao-Fan's Four Lessons (Changing Destiny) | Viên Liễu Phàm | ℹ️ Đã dịch tiêu đề & mô tả |
| `book_219ab04335d3bbfb16...` | Tây Du Ký Bí Ẩn Nhân Quả | Karmic Mysteries in Journey to the West | Quang Từ | ℹ️ Đã dịch tiêu đề & mô tả |
| `book_369d61f117d384734e...` | Kinh Kim Cang Giảng Giải | Diamond Sutra Commentary (Vajracchedika) | HT. Tuyên Hóa | ℹ️ Đã dịch tiêu đề & mô tả |
| `book_5a8fc5fa07f9f2bc5f...` | Chuyện Luân Hồi và Nghiệp Báo Có Thật | True Accounts of Rebirth and Karma | Sưu Tầm | ℹ️ Đã dịch tiêu đề & mô tả |
| `book_771454f42e9c9ed649...` | Kinh Pháp Cú — Lời Phật Dạy | The Dhammapada — The Buddha's Words | Đức Phật | ℹ️ Đã dịch tiêu đề & mô tả |
| `book_a470c0b867366dc578...` | Kinh A Di Đà Giảng Giải | Amitabha Sutra Explained | HT. Tuyên Hóa | ℹ️ Đã dịch tiêu đề & mô tả |
| `book_ceedb666ca679c312b...` | Cẩm Nang Tu Tập Tại Gia | Handbook of Home Buddhist Practice | Quang Từ | ℹ️ Đã dịch tiêu đề & mô tả |
| `book_e7e9e35131db441efd...` | Thọ Khang Bảo Giám | Treasury of Health and Longevity | Ấn Quang ĐS | ℹ️ Đã dịch tiêu đề & mô tả |

*(Xem danh sách chi tiết dạng JSON tại [docs/TRANSLATED_BOOKS_MANIFEST.json](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/docs/TRANSLATED_BOOKS_MANIFEST.json)).*

---

## 3. Quy Trình Bổ Sung Bản Dịch Khi Web Có Sách Mới

Khi website xuất bản thêm sách mới hoặc bạn muốn bổ sung bản dịch tiếng Anh cho một cuốn sách có sẵn, hãy thực hiện theo 3 bước sau:

### Bước 1: Thêm Tiêu Đề và Mô Tả Tiếng Anh
Mở file [localized-article.ts](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/domain/library/localized-article.ts) và thêm một mục mới vào object `offlineBooksEn`:
```ts
'[id_sach_moi]': {
  title: 'TÊN TIẾNG ANH IN HOA HOẶC THƯỜNG',
  summary: 'Mô tả tóm tắt nội dung bằng tiếng Anh...',
  author: 'Tên tác giả tiếng Anh (nếu có)'
}
```

### Bước 2: Tạo File Nội Dung Các Chương Tiếng Anh
1. Tạo một file JSON tại đường dẫn:
   `static/offline-data/chapters-en/[id_sach_moi].json`
2. Cấu trúc JSON tương tự file tiếng Việt gốc (`static/offline-data/chapters/[id_sach_moi].json`), bao gồm:
   ```json
   {
     "articleId": "[id_sach_moi]",
     "chapters": [
       {
         "id": "chap_1",
         "title": "Chapter 1: Title of Chapter",
         "content": "<p>Nội dung đoạn văn tiếng Anh...</p>"
       },
       {
         "id": "chap_2",
         "title": "Chapter 2: Title of Chapter",
         "content": "<p>Nội dung...</p>"
       }
     ]
   }
   ```
3. Bộ phân giải `offline-bundled-resolver.ts` của ứng dụng sẽ tự động phát hiện và phục vụ file này ngay khi người dùng chọn xem bằng tiếng Anh.

### Bước 3: Cập Nhật File Manifest Theo Dõi
Cập nhật danh sách trong file [docs/TRANSLATED_BOOKS_MANIFEST.json](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/docs/TRANSLATED_BOOKS_MANIFEST.json) để đội ngũ phát triển và biên tập nắm rõ tiến độ hoàn thiện bản dịch offline.

---

## 4. Chế Độ Online Fallback
- Nếu một cuốn sách **chưa có file offline tiếng Anh** trong `chapters-en/`, khi người dùng bật tiếng Anh, app sẽ tải nội dung online hoặc sử dụng chế độ dịch máy client-side mà vẫn giữ trải nghiệm mượt mà, không gây crash ứng dụng.
