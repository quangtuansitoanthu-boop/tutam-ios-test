# Triển khai tối ưu request D1 — 23/10/2026

## Đã triển khai

1. `presence-repository.ts`: đường heartbeat của visitor đã tồn tại dùng batch 2 câu (UPDATE hiện diện + thống kê theo ngày), thay cho batch 5 câu. Khi UPDATE không thay đổi dòng, chạy thêm batch 3 câu cũ để giữ xử lý slot/network cap/overflow. Không ghi thống kê theo ngày hai lần. Đường thường gặp vẫn một lượt gọi batch D1; đường mới/throttled có thể cần hai lượt. Lỗi batch thứ hai có thể để lại thống kê ngày đã ghi ở batch thứ nhất; đây là dữ liệu thống kê, không phải lịch/nhật ký. Retry vẫn dùng khóa visitor/ngày để không tạo bản ghi trùng.
2. Cache riêng số lượng online công khai theo cửa sổ 10 giây, WeakMap theo DB binding. Không cache danh tính, profile, opt-in hay I/O promise xuyên request. Danh sách người tu tập vẫn truy vấn mới để opt-out có hiệu lực ngay. Invalidate khi xử lý khách mới/overflow và purge. Cache best effort từng isolate; không cam kết chia sẻ trên toàn Cloudflare.
3. `session-csrf.ts`: gộp các GET API giống nhau đang chạy trong cùng browser/session. Mỗi bên nhận Response clone riêng. Không giữ response sau khi hoàn tất; không gộp POST/PUT/DELETE, request có signal, Request object hoặc traffic SSR. Khác phiên/tài khoản/header/query sẽ không gộp. Map giới hạn 128 mục, lỗi được dọn để retry; hủy nhánh Response nguồn không dùng để tránh giữ buffer catalog lớn.
4. `hooks.server.ts`: bỏ truy vấn loadSession cho GET `/api/app/stats` và `/api/album-plays` vì hai handler chỉ trả số liệu công khai giống nhau cho mọi tài khoản. Vẫn kiểm tra migration seal. GET sách/album nội dung theo quyền, progress, lịch cá nhân và mọi mutation giữ xác thực như trước.

## Số đo kiểm thử so sánh

| Luồng | Trước | Sau |
| --- | --- | --- |
| Câu SQL ghi heartbeat visitor đã tồn tại | 5 | 2 (giảm 60% phần này) |
| Câu SQL ghi visitor mới/throttled | 5 | 5, qua 2 batch |
| 5.000 lần đọc count cùng cửa sổ/binding, không có invalidation | 5.000 SELECT | 1 SELECT trong unit test |
| 2 GET đồng thời cùng URL/header/phiên | 2 request | 1 request |
| Lookup phiên ở 2 API aggregate công khai khi có cookie hợp lệ | 1 mỗi request | 0 |

Các số trên không phải phần trăm giảm tổng tải production hoặc benchmark 5.000 người đồng thời. Không giảm số heartbeat/ghi analytics hay thay đổi phép tính thống kê để lấy số đẹp; vẫn cần theo dõi lượng rows_written và gói D1 khi tăng người dùng.

## Kiểm thử và dữ liệu

- Test đỏ trước sửa: query budget thất bại 2 ca; coalescing thất bại 1 ca; public read session budget thất bại 2 ca.
- 15 test mới đạt: giới hạn query, TTL/invalidation, cách ly DB, practitioner list không cache, clone response, retry, không gộp khác phiên/headers/abort/writes, không bỏ xác thực API riêng.
- `npm run test:core` exit 0: unit/component 904 đạt, 1 bỏ qua; auth 102, API 81, server 115, PWA 14, jobs 14, deployment 76, worker 52; migration/parity cũng đạt. Các nhóm có thể trùng phạm vi, không cộng thành số test duy nhất.
- Build Android/sync: 679 tài nguyên SHA-256 đạt; assembleDebug thành công; cập nhật Pixel 7 bằng install -r, không uninstall/clear data.
- Sao lưu dữ liệu app: `.cache/d1-optimization-device/before.tar`; so sánh events trước/sau giống nhau. API lịch thực tế trả 200, pending=false, status=synced. Không thay đổi schema hay migration dữ liệu.
- Kiểm tra runtime Android: hai GET `/api/album-plays` đồng thời qua module mới → một fetch, hai response 200, nội dung JSON khớp. Evidence `.cache/d1-optimization-device/coalescing.json`.
- Kiểm tra production không đăng nhập: health/stats/album-plays trả 200; personal-events trả 401 đúng yêu cầu.
- Không chạy E2E đầy đủ hoặc thử tải 5.000 client trên production.

## Production và khôi phục

- Người dùng đã yêu cầu triển khai tối ưu; production version `3d8d51fe-c246-43a3-9356-8a9bcce75dda`.
- Cả quangtu.vn và Workers fallback hoạt động; không đổi secrets hoặc cấu trúc D1.
- Backup D1 đã export/xác minh trước triển khai: `.artifacts/backups/2026-10-23T04-27-44-513Z-cFDZWh/metadata.json`.
- Version trước để rollback code nếu cần: `7eab9736-8422-44ee-bb13-207f45e6874b`. Không restore database chỉ để rollback code.
- Bản debug mới đã cài trên Pixel 7; AAB 1.2.14 đã giao trước đó chưa được đóng gói lại với tối ưu client này. Thiết bị đang dùng AAB cũ nhận tối ưu server ngay, tối ưu gộp GET cần bản app mới.

Log chính: `.cache/d1-optimization-core.log`, `.cache/d1-budget-final.log`, `.cache/d1-optimization-production-deploy.log`, `.cache/d1-optimization-mobile-build.log`, `.cache/d1-optimization-device/after.json`.
