# Nghiên cứu hạ tầng phát Pháp thoại

Ngày: 2026-07-31  
Phạm vi: tìm nguyên nhân phát audio không ổn định, đánh giá Archive.org và Cloudflare R2, đề xuất cơ chế nghe tiếp.

## Kết luận

Nên dùng **Cloudflare R2 Standard làm nguồn phát chính**, gắn custom domain như
`audio.quangtu.vn`, và giữ Archive.org làm bản lưu trữ/nguồn dự phòng. Không cần
chuyển D1 sang máy chủ cơ sở dữ liệu khác: D1 chỉ lưu danh mục, trạng thái và tiến
độ nghe; byte MP3 hiện được tải trực tiếp từ Archive.org.

Không dùng bucket `quangtu-backup` để phát production. Tạo bucket riêng để phân
tách chính sách public, cache, CORS, lifecycle và quyền quản trị.

## Bằng chứng hiện trạng

- D1 production có 20 tuyển tập công khai, tổng 660 track.
- Tất cả 23 Archive item trong dữ liệu có 721 file MP3, tổng khoảng 8,56 GiB.
- Một URL thực tế trả redirect `302` từ `archive.org` sang một máy chủ
  `*.archive.org`, sau đó trả `206 Partial Content`, `Content-Type: audio/mpeg`,
  `Content-Range` và CORS `*`. File mẫu vẫn hoạt động tại thời điểm kiểm tra.
- Player lấy thẳng `track.url` làm `audio.src`.
- Nhiều lệnh `audio.play()` đang dùng `catch(() => {})`, làm lỗi autoplay, codec,
  HTTP hoặc nguồn phát bị nuốt và người dùng không biết nguyên nhân.
- Player đã có lưu cục bộ, IndexedDB và bảng đồng bộ D1 `pt_player_sync`; tính năng
  nghe tiếp không cần một database server mới. Cần làm chắc luồng ghi/khôi phục.

Lỗi xuất hiện đồng thời trên Wi-Fi và 4G/5G phù hợp với lỗi nguồn phát/redirect hoặc
player hơn là lỗi một nhà mạng cụ thể. Một lần kiểm tra thành công không chứng minh
Archive.org đủ ổn định để làm origin production vì ứng dụng vẫn phụ thuộc hoàn
toàn vào dịch vụ và máy chủ phân phối bên ngoài.

## So sánh phương án

| Phương án | Ưu điểm | Nhược điểm | Đánh giá |
|---|---|---|---|
| Giữ Archive.org duy nhất | Không tốn lưu trữ, không phải di chuyển | Phụ thuộc redirect, tốc độ và khả dụng bên ngoài; khó quan sát lỗi | Không nên |
| Proxy Archive.org qua Worker | Giữ URL cùng domain, có thể fallback | Vẫn phụ thuộc Archive.org; Worker không nên gánh luồng MP3 dài | Chỉ dùng tạm |
| R2 primary, Archive.org fallback | Kiểm soát URL, cache, MIME, Range; không phí egress R2 | Cần sao chép và kiểm tra checksum; theo dõi dung lượng | Khuyến nghị |
| Chuyển D1 sang server khác | Không giải quyết đường truyền MP3 | Tăng vận hành, chi phí và rủi ro | Không cần |

## Chi phí và storage class

Chọn **R2 Standard**, không chọn Infrequent Access cho audio được nghe thường
xuyên. Theo bảng giá Cloudflare ngày kiểm tra:

- Free tier Standard: 10 GB-tháng, 1 triệu Class A và 10 triệu Class B mỗi tháng.
- Egress trực tiếp từ R2 miễn phí.
- Sau free tier: Standard storage là 0,015 USD/GB-tháng.
- Infrequent Access không có free tier, có phí truy xuất và thời gian lưu tối thiểu.

Kho 8,56 GiB hiện vừa trong free tier, còn khoảng 1,44 GiB. Cần cảnh báo khi vượt
8,8–9 GiB và dự toán phí khi thêm nội dung. Cache qua custom domain giúp giảm số
lần đọc R2 và tăng ổn định tại edge.

## Kiến trúc đề xuất

1. Tạo bucket production riêng, ví dụ `quangtu-audio`, storage class Standard.
2. Gắn `audio.quangtu.vn` vào bucket và bật cache Cloudflare.
3. CORS chỉ cho `https://quangtu.vn`, cho phép `GET`, `HEAD`, header `Range`, và
   expose `Content-Length`, `Content-Range`, `Accept-Ranges`, `ETag`.
4. Object key bất biến: `phap-thoai/{album-id}/{track-index}-{slug}.mp3`.
5. Mỗi object có đúng `Content-Type: audio/mpeg`, `Cache-Control` dài hạn và ETag.
6. D1 tiếp tục lưu metadata. Mỗi track nên có `url` R2 chính,
   `archive_url` dự phòng, `size`, `sha256`, `duration` và trạng thái migration.
7. Trình phát thử R2 trước; khi lỗi HTTP/network/stall thì retry có giới hạn rồi
   chuyển sang Archive.org. Hiển thị lỗi thật, không nuốt Promise rejection.
8. Không tải file audio lớn qua API media hiện tại vì API đang giới hạn 50 MiB.
   Migration dùng S3-compatible multipart upload hoặc Wrangler trực tiếp.

## Cơ chế “nghe tiếp từ lần trước”

Giữ mô hình local-first và D1 sync:

- Lưu `{albumId, trackIndex, position, duration, updatedAt}` mỗi 5–10 giây, khi
  pause, `visibilitychange` và `pagehide`.
- Ghi local ngay; đồng bộ D1 theo nhịp 15–30 giây khi đã đăng nhập.
- Khi mở lại, chờ `loadedmetadata`, giới hạn position hợp lệ rồi mới seek.
- Không gợi ý resume nếu mới nghe dưới 10–15 giây; coi là hoàn tất khi đã nghe
  trên 95% hoặc còn dưới khoảng 30 giây.
- Xung đột nhiều thiết bị: bản có `updatedAt` mới nhất thắng.
- Nếu đổi R2 sang Archive.org fallback, vẫn giữ cùng album/track ID để không mất
  tiến độ.

## Lộ trình triển khai an toàn

1. Sửa player để báo lỗi rõ, telemetry tối thiểu, timeout/stall và fallback nguồn.
2. Tạo bucket/domain/CORS/cache; tải thử một album và xác minh `206`, tua, Safari
   iOS, Chrome Android, Wi-Fi và 4G/5G.
3. Sao chép toàn bộ track, kiểm tra đủ số lượng, dung lượng và SHA-256.
4. Cập nhật D1 theo batch, giữ `archive_url`; có thể rollback từng track.
5. Hoàn thiện local/D1 resume và kiểm thử đăng nhập, khách, nhiều thiết bị.
6. Chỉ chuyển toàn bộ traffic sau khi đối chiếu 100% object và kiểm thử production.

## Rủi ro

- 8,56 GiB sát mức miễn phí; ảnh bìa hoặc nội dung mới có thể làm vượt 10 GB.
- Phải xác nhận quyền tái phân phối từng bộ audio trước khi sao chép sang R2.
- Cache không thay thế origin health; player vẫn cần retry và fallback.
- URL object phải được encode đúng, đặc biệt tên có dấu, khoảng trắng và ngoặc.

## Nguồn

- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing/
- Cloudflare R2 architecture: https://developers.cloudflare.com/r2/how-r2-works/
- Cloudflare R2 cache/custom domain:
  https://developers.cloudflare.com/cache/interaction-cloudflare-products/r2/
- Cloudflare R2 CORS: https://developers.cloudflare.com/r2/buckets/cors/
- Internet Archive download guide:
  https://archivesupport.zendesk.com/hc/en-us/articles/360016398872-Downloading-A-Basic-Guide
- Internet Archive APIs:
  https://doc-tools.readthedocs.io/en/ia-test-gsod/index-apis.html

## Câu hỏi chưa giải quyết

- Chủ sở hữu đã có quyền tái phân phối đầy đủ cho toàn bộ 721 file MP3 chưa?
- Có muốn chỉ chuyển 660 track công khai hay lưu cả 61 file không được tham chiếu
  trong danh mục công khai?
