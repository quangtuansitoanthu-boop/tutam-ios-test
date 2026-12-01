# Chuyển sách Word trong `sach-nhan-qua/` sang HTML và nạp vào D1

Ngày 2026-09-09 · 21 sách · 833 chương · 95 ảnh · DB `quangtu-db` (production)

Không có file PDF nào trong thư mục — toàn bộ 22 file là `.doc`/`.docx`
(1 file trùng bản sao của *Mấy Điệu Sen Thanh* nên bỏ qua).

## Kết quả

| Sách | Encoding | Chia chương | Chương | Chương lớn nhất |
|---|---|---|---:|---:|
| Chú Lăng Nghiêm — Kệ và Giảng Giải | Unicode | mục lục của sách | 7 | 581 KB |
| Chú Đại Bi Giảng Giải | Unicode | dấu `---o0o---` | 18 | 52 KB |
| Hải Hội Thánh Hiền Lục | Unicode | mục lục của sách | 50 | 20 KB |
| Khai Thị — Quyển 1 | Unicode | mục lục của sách | 25 | 59 KB |
| Khai Thị — Quyển 2 | Unicode | mục lục của sách | 60 | 15 KB |
| Khai Thị — Quyển 3 | Unicode | mục lục của sách | 62 | 11 KB |
| Khai Thị — Quyển 4 | Unicode | mục lục của sách | 73 | 33 KB |
| Khai Thị — Quyển 5 | Unicode | cỡ chữ / in đậm | 41 | 20 KB |
| Khai Thị — Quyển 6 | VNI → Unicode | mục lục của sách | 41 | 73 KB |
| Kinh Địa Tạng Bồ Tát Bổn Nguyện Thiển Thích | Unicode | mẫu Chương/Phần N | 27 | 51 KB |
| Linh Cảm Bồ Tát Địa Tạng | Unicode | cỡ chữ / in đậm | 29 | 18 KB |
| Lá Thư Tịnh Độ | Unicode | mục lục của sách | 48 | 29 KB |
| Mấy Điệu Sen Thanh | Unicode | mục lục của sách | 24 | 14 KB |
| Ngữ Lục | Unicode | mục lục của sách | 8 | 194 KB |
| Nhân Quả Giải Theo Phật Giáo — Báo Ứng Hiện Đời Tập 5 | Unicode | cỡ chữ / in đậm | 33 | 45 KB |
| Niệm Phật Thập Yếu | Unicode | mục lục của sách | 74 | 20 KB |
| Pháp Ngữ | Unicode | cỡ chữ / in đậm | 6 | 45 KB |
| Quê Hương Cực Lạc | Unicode | mục lục của sách | 35 | 17 KB |
| Đường Về Cực Lạc | Unicode | mục lục của sách | 55 | 47 KB |
| Địa Tạng Bồ Tát Bản Tích Linh Cảm Lục | Unicode | mục lục của sách | 5 | 133 KB |
| Ấn Quang Pháp Sư Văn Sao Tục Biên | Unicode | cỡ chữ / in đậm | 118 | 27 KB |

**14/21 sách chia chương theo đúng mục lục in trong sách.**

## Vấn đề trong dữ liệu cũ

21 sách đã có sẵn trong D1 nhưng chưa từng được chia chương thật: chúng bị
**cắt theo byte ở mốc ~590 KB** thành các khối tên `Phần 1..N`
(*Khai Thị Quyển 2* = 6 khối × 589.930 byte; *Chú Lăng Nghiêm* = 0 chương).
Vì `sanitizeStoredHtml()` giới hạn 600.000 ký tự, phần vượt bị **cắt cụt khi
hiển thị**. CSS Word cũ (`width:612pt`, `font-size:11pt`) cũng bị sanitizer
loại bỏ vì ngoài allowlist, nên định dạng gốc thực tế không được giữ.

## Pipeline mới — `scripts/books/`

| File | Việc |
|---|---|
| `docx-extract.py` | Đọc thẳng OOXML: căn lề, đậm/nghiêng/gạch chân, cỡ chữ, ảnh |
| `doc-extract.py` | File `.doc` cũ qua `textutil`, phân tích bảng class CSS |
| `vn-encoding.py` | Giải mã VNI-Windows và font Việt cũ sang Unicode |
| `chapterize.py` | Chia chương: mục lục → `---o0o---` → cỡ chữ → mẫu `Chương N` |
| `render-html.py` | Sinh HTML sạch, chỉ dùng thẻ/style trong allowlist |
| `assemble-books.py` | Ghép pipeline, xuất payload JSON |
| `import-to-d1.py` | Sinh SQL, tra id theo tên, ghi D1 |

### Ưu tiên mục lục của chính sách

Mục lục in trong sách là nguồn đáng tin nhất. Bốn lỗi khiến nó không khớp
được, đã sửa:

- **Ð (U+00D0 Eth) vs Đ (U+0110)** — font Việt cũ dùng Eth, làm mục lục không
  khớp tiêu đề trong thân sách.
- **Mục dài xuống dòng** — "Phật đảnh quang minh Ma Ha Tát Đát Đa Bát" +
  "Đát La Vô Thượng Thần Chú" là *một* mục, nay được ghép lại.
- **Tiêu đề rút gọn** — mục lục ghi "Chú Lăng Nghiêm kệ và giảng giải" nhưng
  thân sách chỉ ghi "Kệ và giảng giải"; nay khớp theo phần đuôi.
- **Mục lục không có số trang** — không được ghép dòng, nếu không cả mục lục
  dồn thành một mục (làm hỏng *Đường Về Cực Lạc*, *Khai Thị 1–4*).

### Cấu trúc của sách quyết định danh sách chương

Chương do **bất kỳ** bộ dò nào tìm ra (mục lục, `---o0o---`, cỡ chữ, mẫu
`Phẩm/Chương N`) đều **không bị cắt nhỏ thêm**. Trước đây `split_oversized`
cắt theo kích thước, sinh ra các mục trùng tên nhau trong mục lục:
*Kinh Địa Tạng* có 13 phẩm bị cắt thành 27 mục, bốn mục đầu đều hiện là
"Phẩm Thứ Nhất - Thần Thông Trên Cung Trời Đao Lợi" (hậu tố "— Phần 1..6" bị
giao diện cắt mất). Nay chỉ cắt khi giữ nguyên sẽ **thật sự mất chữ** (vượt
600.000 ký tự). Không còn mục nào mang hậu tố "— Phần N".

Cũng bổ sung số đếm còn thiếu: **"tư"** (Phẩm Thứ **Tư**) và các số Hán-Việt
`lục thất bát cửu thập`. Thiếu "tư" khiến Phẩm Thứ Tư của *Kinh Địa Tạng* bị
nuốt vào Phẩm Thứ Ba.

### Số trang

728 đoạn chỉ chứa số trang đứng riêng đã bị loại. Chính chúng gây lỗi chia
chương: bộ dò coi chúng là tiêu đề (in đậm, canh phải, đứng riêng).

Chỉ xoá đoạn **thuần chữ số**: `(1953)`, `- 2012 -` giữ nguyên vì là năm;
`1.` `2.` `3.` trong *Cuộc Đời & Đạo Nghiệp HT Hải Hiền* là số thứ tự chương
nên được **ghép** vào tiêu đề (`1. TRƯỚC KHI XUẤT GIA`).

### Mã hoá tiếng Việt

*Khai Thị Quyển 6* lưu ở **VNI-Windows**, 1.661/1.889 đoạn là ký tự rác:
`Hoøa Thöôïng Tuyeân Hoùa` → `Hòa Thượng Tuyên Hóa` (còn sót 0,05%).
*Khai Thị 2, 4* lỗi `ƣ`→`ư` (7.864 ký tự). Các đoạn chú Phạn dùng font Việt cũ:
`Tâm Chú Læng Nghiêm b¢ng ch» Phån` → `Tâm Chú Lăng Nghiêm bằng chữ Phạn`.

Bộ nhận dạng font cũ chỉ kích hoạt khi thấy ký tự **không thể có** trong tiếng
Việt, vì chữ hoa tiếng Việt dùng đúng các ký tự Latin-1 đó — `LÃO HÒA THƯỢNG`,
`MÃNG XÀ` phải giữ nguyên (đã kiểm tra).

### Ảnh

6 file `.doc` **không có ảnh nào** (đã kiểm bằng `textutil`). 12 file `.docx`
có **95 ảnh, tất cả đã export, upload R2 `content/…` và nhúng đúng chỗ** — số
ảnh trong zip khớp số ảnh được tham chiếu.

### Định dạng HTML

Chỉ `<p>`, `<strong>`, `<em>`, `<u>`, `<figure>`, `<img>` với
`style="text-align:…"`. Font Word bị bỏ để trình đọc áp font của trang.

## An toàn

- Backup D1 trước khi ghi: `.artifacts/d1-backup/quangtu-db-260909-pre-books.sql` (38 MB).
- Giữ nguyên `id` sách → giữ lượt xem, bình luận, đường dẫn.
- Đã chặn một lỗi nghiêm trọng: id gán tay cho *Ấn Quang Pháp Sư Văn Sao* thực
  ra là id của *Nhân Quả Giải Theo Phật Giáo* — ghi theo đó sẽ **xoá mất một
  cuốn**. Nay id tra từ D1 theo tên, có kiểm tra trùng id trước khi sinh SQL.
- Chương dài ghi bằng nhiều câu lệnh nối tiếp (`noi_dung || …`) vì D1 giới hạn
  kích thước mỗi câu lệnh. Đã đối chiếu độ dài trong D1 khớp bản gốc.

## Còn tồn đọng

1. **21 sách ở trạng thái `Chờ duyệt`** nên chưa hiển thị công khai
   (`data-contract.ts:122`). Chờ kiểm duyệt.
2. **Chú Lăng Nghiêm chương 7** nặng 595.564 byte — dưới mức 600.000 của
   sanitizer nhưng chỉ dư ~0,7%. Giữ nguyên một chương để mục lục đúng như
   sách. Nếu sau này thêm nội dung vào chương này sẽ bị cắt cụt âm thầm.
3. **Mấy Điệu Sen Thanh**: bản Word gốc mất dấu móc `ơ/ư` ("Phuong Thành",
   "nguoi"). Đã sửa `ưo → ươ` (chắc chắn đúng); không sửa `uo → ươ` vì `nguoi`
   có thể là "người" hoặc "ngươi".
4. **Bài Kệ đầu Chú Lăng Nghiêm** trong bản Word không có ngắt dòng thật — 8
   câu kệ xuống dòng do tràn lề. Bản chuyển đổi chạy liền một đoạn, đúng như
   nguồn. Muốn tách 8 dòng phải tự chèn ngắt dòng theo nội dung.


## Đối chiếu trực tiếp với Microsoft Word (2026-09-09)

Mở từng file trong Word qua computer-use, đọc mục lục và số từ thật để kiểm chứng.

### Số từ

| Sách | Word báo | Bộ trích xuất | Khớp |
|---|---:|---:|---:|
| Ấn Quang Pháp Sư Văn Sao | 137.244 | 136.850 | 99,7% |
| Chú Lăng Nghiêm | 121.036 | 120.853 | 99,8% |
| Hải Hội Thánh Hiền Lục | 71.074 | 71.041 | 100,0% |
| Địa Tạng Bồ Tát Bản Tích | 56.016 | 55.560 | 99,2% |
| Chú Đại Bi Giảng Giải | 40.235 | 39.938 | 99,3% |

Bộ trích xuất đọc đúng gần như toàn bộ chữ Word đếm được. Từ nguồn sang bản
nhập D1 giữ **98,5–100%** (trung bình **99,6%**) cho cả 21 sách. Phần chênh đã
kiểm chứng là mã `HYPERLINK`, dòng `TOC \o`, số trang và dòng ghi công ebook —
không mất chữ nào của sách.

### Ba lỗi tìm ra nhờ đọc Word

1. **Mục lục Chú Lăng Nghiêm** — trang "Nội dung" trong Word có đúng 7 mục;
   bản nhập khớp từng dòng.
2. **Khai Thị Quyển 1–4: tiêu đề bị cụt.** Mục lục các file này là bảng 2 cột,
   trích ra thành "Cực Lạc Thế Giới" (thiếu "Ở Ngay Trước Mắt"), "Chúng Sinh Vô",
   "Nước Chảy Trào", thậm chí chỉ "Phần". Nay khi mục lục cho tiêu đề ngắn hơn
   tiêu đề trong thân sách, lấy theo thân sách; nếu quá 30% số mục bị cụt thì bỏ
   hẳn mục lục đó và dùng tiêu đề thân sách.
3. **Ngữ Lục mất 8.265 ký tự.** Mục lục liệt kê "I. Tu Hành" *sau* mục VIII nên
   cách khớp theo thứ tự bỏ sót nó, kéo theo toàn bộ nội dung phần I bị vứt cùng
   phần đầu sách. Nay nội dung nằm trước chương đầu, nếu là văn xuôi thật, được
   giữ lại thành chương mở đầu thay vì loại bỏ. *Kinh Địa Tạng* cũng nhờ vậy phục
   hồi "Duyên Khởi Của Pháp Hội Giảng Kinh".


## Kiểm tra format trên Word (vòng 2)

Mở lại Word đối chiếu từng trang, tìm thêm **hai lỗi trình bày**:

**1. Lặp tiêu đề chương — 46/833 chương.** Tôi chèn tiêu đề ở đầu chương, nhưng
tiêu đề gốc trong thân sách viết HOA nên không khớp để bỏ qua:
`6. Kết lô cộng tu` rồi ngay dưới là `6. KẾT LÔ CỘNG TU`. Nay so khớp bỏ qua
hoa/thường và dấu, kèm trường hợp thân sách ghi dạng rút gọn ("Kệ và giảng
giải" dưới "Chú Lăng Nghiêm kệ và giảng giải"). Chỉ bỏ qua **dòng ngắn** —
tiểu sử mở đầu bằng chính tên nhân vật ("Viên Hoàng Đạo, tự Trung Lang…") vẫn
giữ nguyên câu đầu.

**2. Câu bị cắt giữa chừng — 1.581 chỗ.** Bản Word gốc ngắt đoạn theo mép trang
nên một câu nằm ở hai đoạn: `…vì thế Ngài một lòng` / `rất chân thành xưng
niệm…`. Nay nối lại khi đoạn trước không kết thúc câu và đoạn sau bắt đầu bằng
chữ thường. Còn 87 chỗ (5% so với trước).

Việc nối đoạn phải chạy **sau** khi chia chương: làm trước thì mục lục *Khai Thị
Quyển 6* — vốn bị mất chữ cái đầu mỗi dòng ("hật Quang Phổ Chiếu" = "Phật
Quang…") nên bắt đầu bằng chữ thường — bị dồn thành 12 dòng, sách tụt từ 41
xuống 7 chương. Đã phát hiện và sửa.

### Đối chiếu nội dung từng trang

Trang "Sau Khi Lão Hòa Thượng Vãng Sanh" (*Hải Hội Thánh Hiền Lục*) khớp Word
từng câu: tiêu đề giữ in đậm, đủ bốn đoạn Thứ nhất / Thứ hai / Thứ ba / Sau
cùng, các câu trích trong ngoặc kép còn nguyên.
