# D1 với 5.000 người dùng — đánh giá ngày 23/10/2026

## Kết luận

5.000 tài khoản không tự gây quá tải. Chưa có load test để cam kết 5.000 người đồng thời. Rủi ro chính hiện là presence/analytics và đếm người online, không phải lịch cá nhân. Không thay đổi kiến trúc production hoặc chạy thử tải trên dữ liệu thật trong lượt nghiên cứu này.

## Bằng chứng từ mã nguồn và production

- `personal-events-sync.ts`: debounce 650ms, bỏ qua snapshot không đổi, dedupe request đang chạy, storage theo tài khoản, revision và merge chống ghi đè; không polling định kỳ lịch cá nhân. GET đọc theo khóa chính id; ghi một statement atomic, ngoài truy vấn xác thực.
- `presence.ts` phía client: thường 120 giây; đang tu tập khoảng 60 giây; idle 300 giây; ẩn trang thì dừng timer. Có thêm heartbeat khi vào trang/đổi trạng thái nên số tính dưới đây chưa gồm tất cả sự kiện.
- `presence-repository.ts`: mỗi heartbeat thực hiện batch 5 statement, thường thêm 1 statement analytics, countActive và listActivePractice khi community bật. Khoảng 8 statement trong service, cộng xác thực và có thể kiểm tra profile. Statement không đồng nghĩa số dòng thực sự ghi.
- `countActive` đếm toàn bộ tập người còn hoạt động trên mỗi heartbeat. EXPLAIN QUERY PLAN chạy read-only trên D1 production xác nhận dùng COVERING INDEX `idx_active_visitors_last_seen`; không phải thiếu index. Tuy nhiên COUNT vẫn phải đọc tập khóa phù hợp.
- `reader-progress-sync.ts` gom tiến độ 30 giây; player đồng bộ có giới hạn 30 giây; community cache 15 phút không polling/focus-refetch; app-stats cache client 12 giờ. Đây là các tối ưu đã có.

## Mô hình tải (ước tính, không phải benchmark)

| Tình huống | Heartbeat/giây | SQL statement/giây ước tính |
| --- | ---: | ---: |
| 5.000 tài khoản, 100 người mở đồng thời, chu kỳ 120s | 0,83 | khoảng 7–9 |
| 5.000 người đồng thời, chu kỳ 120s | 41,7 | khoảng 333–417 |
| 5.000 người đồng thời, chu kỳ 60s | 83,3 | khoảng 667–833 |

Chỉ tính presence; chưa tính đọc sách, audio, đồng bộ, trang chủ, admin và jobs. SQL/s không phải request Worker/s hoặc số dòng D1/s.

Ví dụ 5.000 người dùng mỗi ngày, mỗi người mở 20 phút, nhịp 120s: khoảng 50.000 heartbeat/ngày. Sau giai đoạn tạo mới, mỗi heartbeat có thể cập nhật ít nhất active_visitors, visitor_daily_presence và analytics_pageviews: khoảng 150.000 lần ghi dòng, chưa tính index. Cần đo meta thực tế vì điều kiện SQL và rate limit có thể giảm số ghi.

Nếu toàn bộ 5.000 người đồng thời trong 20 phút, riêng COUNT active có thể đọc khoảng 50.000 × 5.000 = 250 triệu khóa trong kịch bản giữ ổn định 5.000 người. Đây là lý do ưu tiên giảm số lần đếm thay vì chỉ thêm index.

## Kế hoạch ưu tiên

1. **Đo baseline trước:** theo route ghi số request, latency p50/p95/p99, status, tổng SQL duration, rows_read/rows_written, lỗi 429/5xx/D1_OVERLOADED. Không log token/cookie/nội dung lịch. Theo dõi ít nhất một chu kỳ sử dụng thực tế.
2. **Giảm presence/analytics:** chia phần ghi heartbeat và số liệu tổng hợp; cache số online công khai 10–30 giây và coalesce việc tính lại. Không cache danh tính hay lịch cá nhân vào cache dùng chung. Cache theo isolate chỉ giảm tải best effort, không được coi là cache toàn cục.
3. **Giảm ghi thống kê:** gom analytics theo khoảng 3–5 phút hoặc gửi theo thay đổi/đóng trang có dedupe; nếu dùng queue phải thiết kế idempotency để retry không đếm hai lần. Duy trì chính sách offline, giữ tiến độ và thông báo trên máy.
4. **Ổn định nhịp mạng:** jitter heartbeat để tránh mọi thiết bị gửi cùng lúc; backoff có giới hạn với lỗi tạm thời. Không tự lặp lại ghi cá nhân mù quáng khi chưa biết server đã nhận hay chưa; giữ revision/CAS và outbox.
5. **Nội dung công khai:** tận dụng assets/R2 và cache catalog/leaderboard tổng hợp; giới hạn phân trang và rà EXPLAIN cho truy vấn chậm. Giữ xác thực/CSRF và kiểm tra tài khoản bị khóa cho dữ liệu cá nhân.
6. **Chỉ mở rộng sau số đo:** cân nhắc D1 read replication cho đọc phù hợp (Sessions API/bookmark để bảo toàn tính nhất quán); nó không giải quyết tải ghi. Chưa cần chia database theo từng người chỉ vì có 5.000 tài khoản.

## Kiểm thử trước áp dụng

- Seed 5.000 tài khoản giả ở staging riêng, không clone token/PII production.
- Kiểm tra 100, 500, 1.000 rồi 5.000 client; mô phỏng mix heartbeat/đọc sách/audio/ghi lịch, ramp-up và burst reconnect.
- Mục tiêu dự kiến để đánh giá: p95 API dưới 500ms trong vùng thử, lỗi dưới 0,1%, không mất/trùng ngày lễ, outbox thoát pending sau reconnect; điều chỉnh sau baseline, không xem đây là kết quả hiện có.
- So sánh số dòng đọc/ghi trước-sau, kiểm tra giới hạn Workers cùng D1, và thử nhiều thiết bị cùng sửa một lịch. Chỉ triển khai từng thay đổi có rollback.

## Giới hạn Cloudflare cần đối chiếu với gói đang dùng

D1 Free hiện có 5 triệu rows read/ngày, 100.000 rows written/ngày; vượt giới hạn có thể bị chặn truy vấn đến lúc reset. Chưa xác minh gói thanh toán thực tế của tài khoản. Số liệu giá/giới hạn có thể đổi.

Mỗi database xử lý tuần tự trên primary; throughput phụ thuộc thời gian truy vấn và overhead. Không có quy tắc cố định “D1 chịu được N người”. Read replication phân phối đọc khi dùng Sessions API; ghi vẫn vào primary.

Nguồn chính thức kiểm tra ngày 23/10/2026:
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/d1/platform/limits/
- https://developers.cloudflare.com/d1/best-practices/read-replication/
- https://developers.cloudflare.com/d1/observability/metrics-analytics/
