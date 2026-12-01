# Kế hoạch chức năng Chép kinh — 23/10/2026

Trạng thái: đã triển khai source, migration, core gate, 4 E2E và kiểm lưu native
Android emulator. Đã phát hành production với migration 0035 và ghép vào tutam-main. Giới hạn kiểm softkeyboard
và iOS được ghi rõ ở implementation.md.

### Quyết định triển khai cụ thể thay cho các phương án schema/storage dự kiến bên dưới

- Route `/tu-tap/chep-kinh`, mục Chép kinh trong hub Tu tập. Nguồn canonical build
  từ đúng ba JSON chương đã kiểm tra; giữ toàn bộ nội dung hiển thị hiện có, gồm
  nghi thức mở đầu/kết thúc. Không xác nhận đã thẩm định bản dịch ngoài dữ liệu repo.
- Native dùng plugin chính thức `@capacitor/filesystem` **7.1.9**, lưu JSON theo
  tài khoản/khách, version và phẩm/quyển trong `Directory.Data`; hai file xen kẽ có
  checksum để giữ commit trước nếu ghi bị gián đoạn. Không dùng cache directory.
  Chọn file theo phẩm vì không có truy vấn quan hệ local; không cần thêm SQLite.
  Web/PWA dùng transaction IndexedDB. Input nào thay đổi cũng xếp ghi local ngay.
- D1 dùng một bảng `scripture_copy_chapters` (migration `0035`), một row cho một
  phẩm/quyển của một lượt chép, owner lấy từ session. Không tạo bảng run/summary
  hoặc row theo phím/đoạn. Không ghi server khi mới bắt đầu lượt.
- Mỗi lần bấm lưu gửi snapshot bất biến của **phẩm/quyển hiện tại**, kể cả đang dở.
  Các block trong phẩm đi chung một JSON để ghi CAS atomic bằng một statement
  bình thường, không cần đọc trước hoặc thêm summary writes. Gửi cả snapshot của
  phẩm thay cho delta block; không gửi toàn bộ bộ kinh. Bản canonical lớn nhất
  theo số đo local là 57.133 bytes JSON text; API giới hạn body 550.000 bytes và
  texts JSON 500.000 bytes để chặn input bất thường, dưới row limit D1.
- ACK có revision và savedAt, không GET lại. Retry chỉ khi bấm và dùng mutation ID
  cũ; timeout không tự replay. Chỉnh sửa sau snapshot chỉ ở local cho đến lần bấm
  tiếp theo. Xem/khôi phục server cũng do người dùng bấm, danh sách phân trang 20.
- Khách phải chủ động nhận bản guest vào account sau đăng nhập trước khi bấm lưu.
  Xung đột có thể xem bản hệ thống hoặc giữ nội dung local thành lượt riêng; cả
  thao tác này không âm thầm ghi đè server. Không cộng bảng xếp hạng.

Các phần thiết kế ban đầu dưới đây là bối cảnh; khi khác, các quyết định đã chốt
và mô tả triển khai trong mục này có hiệu lực. Bằng chứng chạy ghi ở implementation.md.

Quyết định đã chốt với người dùng: tự lưu bản dở tại máy; chỉ khi người dùng bấm
**Lưu lên hệ thống** mới gửi phần đã chép lên server, kể cả phẩm/quyển chưa xong.
Không bấm thì không có request lưu/đồng bộ chép kinh. Không tự gửi khi đủ thời gian,
qua đoạn, hoàn thành phẩm, thoát màn, chuyển nền, mở lại app hoặc có mạng trở lại.
Mọi phương án đồng bộ định kỳ trước đây được thay bằng quyết định này.

Lưu lên hệ thống bắt buộc đăng nhập. Server xác thực session và lấy owner từ
session, không tin user ID do client gửi; request chưa đăng nhập bị từ chối 401.
Khách vẫn chép và tự lưu vào bộ nhớ ứng dụng. Khi khách chọn lưu server, hiển thị
“Vui lòng đăng nhập để lưu bản chép lên hệ thống” và mở luồng đăng nhập hiện có,
không gửi request ghi chép kinh trước khi có session hợp lệ. Đăng nhập xong giữ
nguyên bản nháp, người dùng chủ động chọn nhận bản khách và bấm lưu; không tự gửi.

## 1. Phạm vi và nguồn kinh

Thêm mục Chép kinh trong Tu tập, dẫn đến `/tu-tap/chep-kinh`. Giữ Capacitor 7,
Svelte 5/SvelteKit 2, tokens và shell hiện có. Danh sách luôn theo thứ tự dưới đây;
không bắt người dùng hoàn thành bộ trước mới được chọn bộ sau.

| Thứ tự | Kinh | Article ID hiện có | Dữ liệu chương đã kiểm tra |
| --- | --- | --- | --- |
| 1 | Kinh Địa Tạng Bồ Tát Bổn Nguyện | `tt_1780910773084` | 13 phẩm |
| 2 | Kinh Diệu Pháp Liên Hoa | `book_1787189827026_8b568f64` | 28 phẩm |
| 3 | Kinh Thủ Lăng Nghiêm | `book_1788482371938_34f43522` | 10 quyển |

Bằng chứng: metadata trong `static/offline-bundled-articles.json` và ba JSON
chương tương ứng tại `static/offline-data/chapters/`. Đã kiểm tra số chương và
cấu trúc trường; chưa thẩm định toàn bộ văn bản, dịch giả và lỗi nguồn.
Không dùng bản lược giảng, giảng giải, truyện tranh hoặc Chú Lăng Nghiêm.

Trước triển khai phải duyệt bản văn: xác định phần chính kinh, tiêu đề, nghi lễ
mở đầu/kết thúc và chú thích nào thuộc phạm vi chép. Không tự loại nội dung dựa
vào kiểu chữ. Không dùng OCR/AI để tạo lại văn bản khi đã có text.

## 2. Luồng người dùng

1. Tu tập → Chép kinh → ba thẻ kinh đúng thứ tự, có Tiếp tục và tiến độ từng bộ.
2. Chọn bộ → mục lục phẩm/quyển → Bắt đầu chép hoặc Tiếp tục lượt đang dở.
3. Mỗi lần hiển thị một đoạn khoảng 100–200 từ, ưu tiên hết câu/đoạn văn.
   Mobile đặt bản mẫu phía trên, ô gõ phía dưới và giữ đoạn đang chép nhìn thấy
   khi bàn phím mở. Desktop có thể đặt hai cột. Không mount toàn bộ kinh vào DOM.
4. Cho phép gõ sai rồi tự sửa, backspace, di chuyển con trỏ, chọn vùng, undo/redo.
   Không ép con trỏ luôn ở cuối. Không thêm nút tự điền hoặc tự sửa toàn bộ.
5. Nút Rà soát đưa người dùng tới lỗi đầu tiên; nút Lỗi tiếp theo đi qua từng lỗi.
   Chỉ cho Hoàn thành đoạn khi văn bản khớp quy tắc đối chiếu và không bỏ thiếu.
6. Đoạn hoàn tất vẫn mở xem được; sửa lại làm kiểm tra hoàn tất mất hiệu lực cho
   đến khi đối chiếu lại. Hoàn tất toàn bộ đoạn mới hoàn tất phẩm/quyển và cả bộ.
7. Tự lưu local và hiển thị Đã lưu trên máy sau khi commit. Có nút **Lưu lên hệ
   thống** dùng được ngay cả khi chép chưa xong phẩm/quyển. Chỉ nút này gửi dữ liệu
   lên server. Kiểm tra hoàn thành đoạn/phẩm là local, không tự phát request.
8. Khách được chép và lưu tại máy. Khi đăng nhập, hỏi có nhận bản chép khách vào
   tài khoản; không tự chuyển bản nháp giữa các tài khoản. Lượt chép lại có ID mới.

## 3. Gõ tay và chặn sao chép/dán

- Chặn `paste`, `drop`, và các loại nhập `insertFromPaste`,
  `insertFromPasteAsQuotation`, `insertFromDrop` trong vùng gõ.
- Chặn copy/cut bản mẫu và menu sao chép tại riêng màn chép; giữ copy bình thường
  ở màn đọc kinh hiện tại. Chặn dán ở ô gõ mới là phần bảo vệ chính.
- Có kiểm tra ở `input` để phục hồi thay đổi bị cấm khi `beforeinput` không thể
  hủy; giữ selection và undo hợp lý. Không chỉ bắt Ctrl+V: phải kiểm tra cả menu
  dán trên Android/iOS và kéo thả trên desktop.
- Xử lý `compositionstart`/`compositionend`/`isComposing`: không chặn theo số ký tự
  trong một event và không báo lỗi khi đang đặt dấu bằng Telex/VNI/IME.
- Đề nghị bàn phím tắt autocorrect, spellcheck, autocomplete. Kiểm tra riêng hành
  vi gợi ý, clipboard bàn phím và nhập giọng nói trên thiết bị; các thuộc tính web
  không bảo đảm hệ điều hành luôn tuân theo.
- Thông báo ngắn: “Chức năng chép kinh yêu cầu tự gõ; không hỗ trợ dán văn bản.”
- Đây là kiểm soát thao tác thông thường, không phải bằng chứng tuyệt đối mọi chữ
  đều gõ tay. Script, công cụ hệ thống hoặc client bị sửa có thể vượt qua. Không
  ghi log từng phím và không dùng tốc độ gõ làm bằng chứng quyết định.
- Bản đầu chỉ ghi nhận tiến độ cá nhân; không tự cộng vào bảng xếp hạng/session
  accepted hiện tại. Nếu bổ sung công phu sau này phải có chính sách xác minh riêng.

Tham khảo giới hạn input/IME: https://developer.mozilla.org/en-US/docs/Web/API/Element/beforeinput_event

## 4. Rà soát chính tả bằng đối chiếu bản kinh

Đây là đối chiếu với bản văn chuẩn đã chọn, không phải kiểm tra từ điển phổ thông.
Các từ Phật học và cách viết cổ phải theo đúng bản nguồn, không tự đổi sang cách
viết hiện đại. Không gửi văn bản đang gõ lên AI hoặc API kiểm tra chính tả.

- Tạo gói văn bản chép đã duyệt từ nội dung hiện có, chuyển HTML thành text theo
  ranh giới block/br, decode entities, bỏ markup nhưng giữ dấu câu và thứ tự.
- Manifest có `sutraId`, `sourceArticleId`, `sourceVersion`, `normalizationVersion`,
  chapter/block IDs ổn định, thứ tự, hash và tổng đơn vị chép. Manifest build sẵn;
  app và server dùng cùng một quy tắc đối chiếu.
- Chuẩn hóa Unicode NFC, NBSP, kiểu xuống dòng và khoảng trắng trình bày. Giữ dấu
  tiếng Việt, phân biệt đ/ d, hoa/thường và dấu câu. Quy tắc tương đương dấu nháy/
  gạch phải cố định trong version, không thay âm thầm.
- Dùng token diff rồi grapheme diff trong vùng khác nhau: phát hiện sai dấu/sai chữ,
  thiếu từ, thừa từ, lặp từ hoặc đảo thứ tự. Chỉ rà đoạn hiện tại, có giới hạn kích
  thước và chi phí; dùng Web Worker nếu đo hiệu năng thấy cần.
- Có bảng ánh xạ offset văn bản chuẩn hóa về văn bản gốc để chọn đúng vị trí lỗi.
  Khi chỉ gõ một phần, phần đuôi chưa gõ là “Chưa chép”; chỉ báo “Thiếu” ở giữa
  hoặc khi người dùng yêu cầu hoàn thành/rà soát đầy đủ.
- Sau ngừng gõ khoảng 350–500ms và đã kết thúc composition, cập nhật đánh dấu nhẹ.
  Thông báo có chữ, không chỉ màu: “Bạn gõ: … / Bản kinh: …”, “Thiếu … sau …”.
  Không đọc lại tất cả lỗi bằng screen reader sau từng phím.
- Nguồn đã phát hành là bất biến theo version. Lượt cũ tiếp tục dùng version cũ;
  sửa nguồn tạo version mới, không làm mất tiến độ cũ hoặc trộn hai bản dịch.

## 5. Tự lưu trên máy và lưu server thủ công

- Lưu bản nháp local; UI đọc từ dữ liệu local.
  Mục tiêu checkpoint sau ngừng gõ 300–500ms, có max-wait khoảng 2 giây khi gõ liên
  tục; đây là khoảng trễ thiết kế, không hứa không mất ký tự nếu tiến trình bị kill
  trước khi commit. Luôn flush local khi đổi đoạn, rời màn và app chuyển nền.
- Native cần kho bền vững SQLite; web/PWA dùng IndexedDB và yêu cầu persistent
  storage nếu hỗ trợ. Không lưu cả bộ kinh đã chép vào một localStorage JSON.
  IndexedDB vẫn có thể bị trình duyệt dọn; hiển thị rõ bản chưa lên cloud.
- Dự án chưa khai báo plugin SQLite trong package.json đã đọc. Chọn plugin chỉ sau
  khi kiểm tra Capacitor 7, giấy phép, bảo trì và Android/iOS; không cài thẳng ví dụ
  FastSQL của skill khi chưa kiểm chứng. Không di chuyển storage toàn app.
- Mỗi bản ghi có account/guest scope, run ID, sourceVersion, chapter/block ID,
  raw text, selection, local revision và server revision gần nhất đã xác nhận.
- Khi bấm Lưu lên hệ thống, chụp snapshot bất biến phần thay đổi cùng mutation ID.
  Không tái dùng mutation ID cho payload khác. Gõ tiếp trong lúc gửi chỉ lưu local;
  ACK chỉ xác nhận snapshot đã gửi, không đánh dấu các chữ vừa gõ là đã lên server.
- Chống bấm đúp bằng single-flight và vô hiệu nút trong lúc lưu. Không tự retry
  khi lỗi, 401/429/5xx, reconnect hay resume; người dùng phải bấm Thử lại. Timeout
  chưa biết kết quả phải giữ mutation ID cũ để retry không ghi trùng.
- Không xóa nháp khi logout, không gửi bản tài khoản A bằng session B; hủy request
  và bỏ kết quả stale khi đổi principal. Khách cần đăng nhập để lưu server; đăng
  nhập không tự gửi bản nháp, phải bấm Lưu lên hệ thống sau đó.
- Cùng đoạn bị sửa trên hai thiết bị: dùng server revision/CAS, giữ cả hai bản khi
  xung đột và cho chọn trước khi lưu lại. Không ghi đè theo đồng hồ thiết bị.
- Không tạo lượt trên server khi mới bắt đầu chép; run ID tạo local, server chỉ
  tạo metadata cần thiết trong lần lưu chủ động đầu tiên.

### Thông báo bắt buộc cho người dùng

- Lần đầu mở màn chép, hiển thị hộp thông tin và nút Đã hiểu:
  “Bản chép được tự lưu trên thiết bị này. Chỉ khi bạn bấm ‘Lưu lên hệ thống’,
  phần đã chép mới được lưu vào tài khoản. Gỡ ứng dụng hoặc xóa dữ liệu ứng dụng/
  dữ liệu trang web có thể làm mất phần chưa lưu lên hệ thống.”
- Luôn có dòng nhắc cạnh nút lưu: “Tự lưu trên máy · Chưa lưu lên hệ thống” hoặc
  “Có thay đổi chưa lưu lên hệ thống”. Không chỉ thông báo lần đầu hoặc qua toast.
- Khi gửi: “Đang lưu lên hệ thống…”; chỉ sau ACK: “Đã lưu lên hệ thống lúc …”.
  Nếu còn chữ mới sau snapshot: “Đã lưu bản lúc …; có thay đổi mới chỉ lưu trên máy”.
- Mất mạng trước khi gửi: “Chưa có mạng. Bản chép vẫn ở trên máy. Hãy kết nối mạng
  và bấm Lưu lên hệ thống.” Không enqueue tự gửi khi kết nối trở lại.
- Chưa đăng nhập: “Bản chép đang tự lưu trên thiết bị. Vui lòng đăng nhập để lưu
  lên hệ thống.” Hết phiên khi đang lưu: giữ nháp, yêu cầu đăng nhập lại và bấm lưu;
  không tự replay request ghi sau đăng nhập.
- Lưu lỗi/timeout: “Chưa xác nhận lưu lên hệ thống. Bản chép vẫn được giữ trên máy.”
  cùng nút Thử lại. Không hiển thị thành công dựa vào kiểm tra local.
- Lưu local lỗi: “Không thể lưu trên máy. Phần vừa nhập có thể mất khi đóng ứng
  dụng.” Không hiển thị Đã lưu trên máy khi storage fail.
- Khi rời màn mà có phần chưa lưu server, có nhắc “Phần mới chỉ được lưu trên máy”
  và các lựa chọn Lưu lên hệ thống / Tiếp tục rời màn / Ở lại. Không tự gửi khi rời.
- Dùng cụm “xóa dữ liệu ứng dụng/dữ liệu trang web” chính xác; xóa cache tài nguyên
  đơn thuần không luôn xóa SQLite/IndexedDB. Không khẳng định mọi thao tác xóa cache
  đều làm mất bản chép. Bản đã lưu server khôi phục được sau khi đăng nhập lại.

## 6. Tối ưu request và chi phí D1

### Phân chia dữ liệu

| Dữ liệu | Nơi lưu và cách đọc |
| --- | --- |
| Bản kinh chuẩn, manifest, hash | Assets đóng gói native; static assets/CDN web theo version, tải theo bộ/chương |
| Nháp, selection, kết quả diff | Local; không phát request theo phím |
| Lượt chép và text người dùng cần khôi phục đa thiết bị | D1 theo owner/run/block, chỉ gửi đoạn thay đổi |
| Trang thống kê | Đọc theo nhu cầu, phân trang; không polling riêng |

D1 lưu cả text người dùng đã gõ để khôi phục đa thiết bị, không chỉ phần trăm hoặc
hash. Không gửi lại nguyên bộ kinh trong mỗi lần autosave. R2 archive có thể cân
nhắc khi số đo dung lượng thực tế yêu cầu; không thêm R2/Queue/Durable Object chỉ
để phục vụ lần lưu một đoạn của MVP.

### Quy tắc request đã chốt

- Chỉ bấm Lưu lên hệ thống/Thử lại mới phát request ghi bản chép. Không timer,
  auto-flush, polling hoặc background retry. Đổi đoạn và hoàn thành phẩm vẫn local.
- Không gọi server để tạo lượt, kiểm tra chính tả, kiểm tra dirty hay tính tiến độ
  trong lúc gõ. Nút lưu không đổi dữ liệu thì báo Đã lưu và không phát request.
- Mục tiêu một lần bấm lưu là một request mutation, gom phần thay đổi và trả ACK
  cùng tiến độ mới, không GET lại sau ghi. Không gửi lại text của block đã ACK.
- Đo kích thước phẩm/quyển dài nhất và giới hạn D1 trước chọn payload/atomic batch;
  không áp dụng trần 64 KiB cũ vì người dùng có thể chép cả phẩm rồi mới bấm lưu.
  Nếu cần chia payload lớn, chỉ thực hiện trong lượt lưu đã bấm; báo xong sau khi
  toàn bộ snapshot được commit. Không báo thành công khi mới nhận một phần.
- Đọc bản server khi người dùng chọn khôi phục/xem bản đã lưu, có phân trang. Đọc
  nội dung chuẩn từ assets/local. Cam kết không request khi chưa bấm áp dụng cho
  lưu/đồng bộ chép kinh; API đăng nhập, nội dung hoặc presence toàn app là luồng riêng.
- Không tăng tần suất presence vì thêm chức năng này; không tạo request riêng theo
  thời gian chép hoặc theo chữ. Không thêm dịch vụ cloud mới chỉ để tự lưu nháp.

### Schema và API dự kiến

- `scripture_copy_runs`: owner, UUID lượt, kinh, sourceVersion, trạng thái và metadata
  tổng tối thiểu. Tạo trong lần bấm lưu đầu tiên; không ghi khi mới bắt đầu chép.
- `scripture_copy_blocks`: khóa `(user_id, run_id, chapter_id, block_id)`, text,
  revision, last mutation ID, completed state, server update marker; mỗi block có
  kích thước giới hạn. Ít index, tránh index các trường thường xuyên thay đổi trừ
  khi truy vấn thật sự cần. Mọi truy vấn phải giới hạn owner trước.
- Đọc metadata/lượt, đọc block theo trang và lưu snapshot chủ động dưới namespace
  `/api/practice/copying/*` qua handler/service/repository hiện có. Đây là API mới
  dự kiến, chưa tồn tại. Không nhét dữ liệu vào `/api/sync` aggregate cũ.
- Lưu thay đổi một block: mục tiêu một statement mutation có điều kiện
  revision và RETURNING, cộng truy vấn auth/security hiện hữu. Retry có thể cần
  lookup theo khóa để phân biệt đã ACK với conflict. Không SELECT cả tập trước ghi.
- Ghi nhiều block/completion dùng D1 batch có ranh giới atomic rõ. CAS không khớp
  phải có chính sách kết quả từng block hoặc rollback được chứng minh bằng test;
  không mặc định UPDATE 0 row sẽ tự rollback batch. Summary không được tăng hai lần
  khi retry. Server tính lại hoàn tất từ bản văn canonical, không tin cờ client.
- Không cache bản chép riêng vào cache công khai; giữ session, owner, CSRF, origin
  và rate limits hiện có. Không log text gõ, token hoặc thông tin cá nhân.

Theo Cloudflare, D1 tính rows_read/rows_written và dung lượng, index cũng phát sinh
ghi; batch giảm lượt gọi nhưng không loại bỏ chi phí từng statement/dòng:
https://developers.cloudflare.com/d1/platform/pricing/
https://developers.cloudflare.com/d1/worker-api/d1-database/

### Ước tính để đặt budget, chưa phải benchmark

Gõ 30 phút hoặc nhiều giờ mà không bấm lưu: 0 request ghi chép kinh. Bấm lưu một
lần với payload trong giới hạn: mục tiêu 1 request mutation; không đồng nghĩa chỉ
ghi 1 dòng vì snapshot có thể chứa nhiều block, metadata, index và auth checks.

Ví dụ 5.000 người/ngày, mỗi người bấm lưu 1 lần: khoảng 5.000 request lưu/ngày,
chưa tính retry chủ động, payload cần chia, đọc/khôi phục và các luồng toàn app.
Không suy ra rows_written từ số lần bấm và không cam kết gói Free đủ khi chưa đo.

Theo dõi request/route, statement, rows_read, rows_written, payload size, p95,
conflict/retry và D1 overload. Load test trên staging riêng theo mức
100 → 500 → 1.000 → 5.000 client; mô phỏng nhiều người bấm lưu cùng lúc, payload
phẩm/quyển dài và timeout sau khi server đã commit.

## 7. Các bước triển khai và gate

1. Duyệt văn bản ba bộ, phạm vi chính kinh và quy tắc chuẩn hóa; tạo manifest version
   cùng kiểm tra không mất/đảo đoạn khi chuyển HTML. Phát triển đầu tiên với Địa Tạng.
2. Viết test thất bại cho đối chiếu, input guard và autosave local trước đổi hành vi.
   Xây editor và local persistence; thử offline/kill app trước khi thêm cloud.
3. Thêm schema/API lưu thủ công, CAS/idempotency. Kiểm thử timeout sau server commit,
   chỉnh sửa mới trước ACK, hai thiết bị cùng đoạn, 401/429/5xx và đổi tài khoản.
   Chứng minh mọi retry đều cần bấm, không tự lưu khi đăng nhập/reconnect/resume.
4. Tích hợp mục Tu tập và màn tiếp tục; áp dụng cùng engine cho Liên Hoa rồi Lăng
   Nghiêm đúng thứ tự. Không hard-code chỉ hỗ trợ một kinh.
5. Test thiếu từ giữa câu, đuôi chưa gõ, dư/lặp/đảo từ, sai dấu, NFC/NFD, NBSP,
   dấu câu, selection sau normalize, IME Telex/VNI và undo/redo qua nhiều đoạn.
6. Test budget: 1.000 keystroke, idle dài, qua đoạn/hoàn thành phẩm, rời màn, chuyển
   nền, mở lại app và reconnect đều gây 0 request lưu nếu chưa bấm. Kiểm tra thông
   báo lần đầu và dòng nhắc thường trực; chỉ ACK mới báo server thành công; bấm
   lưu bản không đổi không request; bấm đúp không ghi trùng; retry không cộng hoàn
   tất hai lần. Đo EXPLAIN và D1 meta, không chỉ đếm fetch.
7. Chạy focused unit/component/API/server suites theo package.json, rồi `npm test`
   core gate. E2E: bắt đầu → gõ → báo lỗi → sửa → hoàn tất → đóng/mở → tiếp tục.
8. Kiểm tra mobile light/dark, bàn phím, 320/375/390px, focus/screen reader; thiết bị
   Android/iOS thật với airplane mode, kill/relaunch, clipboard bàn phím và reconnect.
   Phân biệt mock, emulator, thiết bị thật và đăng nhập thật trong báo cáo.
9. Chỉ đóng gói/phát hành sau gate phù hợp. Migration/deploy production theo guard
   và backup hiện có, không nằm trong lượt lập kế hoạch này.

Tiêu chí nhận: đúng thứ tự ba bộ; không dán/kéo thả qua đường UI thông thường;
gõ tiếng Việt ổn định; chỉ đúng vị trí sai/thiếu/thừa; không báo phần chưa gõ là lỗi
khi đang chép; phục hồi nháp đã commit sau relaunch; không mất/trộn bản giữa tài
khoản; offline vẫn chép/rà/lưu local; không request ghi khi chưa bấm lưu; chỉ bản
đã lưu server khôi phục đa thiết bị được; có thông báo và số đo D1.

## 8. Bằng chứng và giới hạn nghiên cứu

Đã đọc CLAUDE.md, README và tài liệu kiến trúc/code/API/design; skill offline-first
của dự án cùng sync-engine reference; đọc các owner practice storage/outbox,
catalog/session contracts, package.json và báo cáo tối ưu D1 hiện có. Kiểm tra
catalog và file chương hoàn toàn local, tra tài liệu D1 và input chính thức.
Chưa kiểm thử tính năng (chưa có implementation), chưa benchmark, chưa kết nối
D1 production và chưa thay đổi dữ liệu hoặc plugin native.
