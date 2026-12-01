# Kết quả khắc phục — 22/10/2026

## Thay đổi trong source

| Mục | Khắc phục |
| --- | --- |
| A01–A02 | Ghi/import chương trong một D1 batch nguyên tử, dùng JSON cho danh sách lớn, kiểm tra quyền sở hữu và ID trùng trước khi ghi. Kiểm thử 2.000 chương và rollback khi chương cuối lỗi. |
| A03, A14 | Hủy render trang PDF ngoài vùng nhìn, giải phóng canvas/text layer, giới hạn số pixel; tải toàn bộ PDF dự phòng tối đa 64 MiB, có deadline và hủy khi đóng. |
| A04 | Khóa cuộn dùng token chung, chỉ khôi phục khi modal cuối cùng đóng. |
| A05 | Nội dung tiếng Việt dự phòng được lưu vào cache VI, không làm nhiễm cache EN. |
| A06, A12 | Deadline cho mạng, dùng dữ liệu offline khi mất kết nối, kiểm tra lại origin đã lưu và chuyển origin cho GET khi cần. Không tự gửi lại thao tác ghi. |
| A07 | English pack có manifest SHA-256, cache theo revision, kiểm tra dung lượng, tạm dừng/hủy và tiếp tục phần còn thiếu. |
| A08–A09 | Snapshot tiến độ có revision, thống kê theo ngày, cache bảng xếp hạng có invalidation; checkpoint nguồn legacy để tránh backfill lặp mỗi GET. |
| A10 | Bình luận phân trang 50 mục, cursor ổn định, tải thêm và hủy request cũ. Lưu bản công khai để đọc offline, không lưu email/liên hệ. |
| A11 | Chuyển dọn lịch sử lượt nghe sang job theo lô, bỏ DELETE khỏi mỗi lần phát. |
| A13 | Banner tải English nằm trong luồng layout thay vì lớp fixed cạnh tranh với reader/modal. |
| A15 | Sửa các kiểm thử dùng hợp đồng route/loader đã cũ; bổ sung kiểm thử hồi quy cho các lỗi thực tế. |

Sửa thêm lỗi dữ liệu cũ: schema trạng thái thành viên còn thiếu; session từ tài khoản bị đình chỉ bị từ chối; PDF đã xóa không được CDN dự phòng phục hồi.

## Yêu cầu offline và cover

- Cover dùng cache chung trong phiên app: nhiều component hoặc mở lại Pháp thoại dùng cùng một promise/blob URL. Cache lưu trên thiết bị để mở lại offline; lỗi tải cho phép thử lại lần sau.
- Android có mạng lấy được danh mục sách máy chủ, bao gồm sách mới chưa tải. Khi mất mạng dùng sách đóng gói và PDF đã tải theo đúng người dùng.
- Bình luận offline hiển thị bản công khai đã lưu; gửi/cập nhật cần mạng.
- Gói dịch English phải tải thành công ít nhất một lần; sách, PDF hoặc âm thanh chưa có trên thiết bị cần mạng. Các chức năng cộng đồng, đăng nhập, cập nhật và gửi bình luận cũng cần máy chủ.

## Kiểm chứng

- Unit/component: 129 file, 766 test đạt trước lượt kiểm tra cuối.
- API: 74; server: 115; auth: 95; PWA: 14; parity: 17; Worker: 52; jobs: 14; deployment: 68 test đạt.
- Migration: 9 test đạt, 2 test được suite bỏ qua.
- Svelte check: không có lỗi; còn cảnh báo accessibility/CSS trong mã hiện có.
- Build mobile và đồng bộ Android thành công; kiểm tra SHA-256 611 tài nguyên. Gradle installDebug cài thành công trên emulator-5554.
- Tắt cả Wi-Fi và dữ liệu di động, force-stop và mở lại app: màn Tu tập hoạt động, Pháp thoại có danh mục 44 album; mở được nội dung sách English đã lưu. Đã lưu UI tree trong `.cache/offline-*.xml`.
- Kiểm thử cover xác nhận yêu cầu đồng thời và mở lại component chỉ fetch một lần; phiên mới offline đọc được cache mà không fetch.

## Phạm vi triển khai và việc cần xác nhận khi phát hành

Các thay đổi backend cần áp dụng migration `0025-performance-checkpoints.sql`, `0026-member-status.sql` trước khi deploy Worker và jobs. Báo cáo này không xác nhận production đã được migrate/deploy. Manifest English mới cần được xuất bản cùng các tệp chương khớp checksum.

Đã kiểm tra các tình huống nêu trên, chưa kiểm thử hết mọi thiết bị, mọi sách/PDF/track và mọi thời điểm ngắt kết nối. Chưa có số đo D1 production trước/sau, kiểm tra ANR dài hạn hoặc benchmark bộ nhớ PDF trên nhiều thiết bị. Không dùng số test đạt để khẳng định tuyệt đối ứng dụng không thể phát sinh lỗi.
