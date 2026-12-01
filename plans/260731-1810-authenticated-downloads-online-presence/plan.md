---
title: Authenticated downloads and online presence
status: completed
priority: P1
effort: medium
date: 2026-07-31
progress: 100%
---

# Authenticated downloads and online presence

## Outcome

Giữ việc đọc PDF và nghe Pháp Thoại công khai, nhưng yêu cầu phiên admin, CTV hoặc Google trước mọi thao tác tải PDF, EPUB, MP3 đơn, ZIP album hoặc lưu offline. Trang chủ hiển thị số trình duyệt hoạt động trong hai phút gần nhất.

## Phases

1. [x] [Auth contract and presence storage](./phase-01-auth-contract-and-presence-storage.md)
2. [x] [Download guards and polished UI](./phase-02-download-guards-and-polished-ui.md)
3. [x] [Verification, deployment and documentation](./phase-03-verification-deployment-and-documentation.md)

## Dependencies

- Worker session cookie và vai trò `user`, `ctv`, `admin` hiện hữu.
- D1 production/staging và pipeline Wrangler hiện hữu.
- Không thay đổi URL playback `/api/audio/drive/:fileId` hoặc đường đọc PDF công khai.

## Acceptance criteria

- Guest vẫn đọc PDF và nghe public audio bình thường.
- Guest không thể dùng các thao tác tải chính thức; giao diện giải thích rõ và đưa tới đăng nhập Google.
- User Google, CTV và admin dùng được PDF, EPUB, MP3 đơn, ZIP và lưu offline.
- Server xác minh phiên trước khi client bắt đầu một thao tác tải; client không tin dữ liệu role trong storage.
- Heartbeat chạy trên cả bốn trang để đếm toàn website; trang chủ hiển thị số trình duyệt active trong 120 giây. Client ping 60 giây khi trang visible và không lưu IP/email/user-agent thô.
- UI responsive, accessible, không làm vỡ thanh tìm kiếm hoặc modal/player.
- Worker/build tests, runtime checks và production smoke pass.

## Out of scope

- DRM hoặc ngăn người dùng kỹ thuật lưu byte đã được phát/hiển thị công khai.
- Bắt đăng nhập để đọc PDF hoặc nghe Pháp Thoại.
- Số người chính xác tuyệt đối bằng WebSocket/Durable Object.
- R2 audio fallback và thay đổi Google Drive scanner.

## Frozen API contracts

- `POST /api/downloads/access`: cookie session + same-origin CSRF bắt buộc; thành công trả `{ "allowed": true, "role": "user|ctv|admin" }`; guest nhận `401 authentication_required`; response luôn `no-store`.
- `POST /api/presence`: public same-origin CSRF; body `{ "visitorId": "<opaque browser UUID>" }`; thành công trả `{ "activeCount": number, "heartbeatIntervalSeconds": 60, "activeWindowSeconds": 120 }`; input sai nhận `400 invalid_visitor_id`, quá giới hạn nhận `429 rate_limited`; response luôn `no-store`.

## Capacity guardrails

- `PRESENCE_RATE_LIMITER` riêng ở local/staging/production: tối đa 30 heartbeat/phút cho mỗi IP đã hash. Bucket ổn định ngăn né limiter bằng cách đổi visitor ID nhưng vẫn chừa chỗ cho mạng NAT dùng chung; limiter Cloudflare chỉ là guard gần đúng theo colo, không phải nguồn đếm.
- D1 table dùng `PRIMARY KEY(visitor_id_hash)`, index timestamp/network và atomic batch. Mỗi network có 20 active slot + một overflow slot; inactive slot được tái sử dụng, mỗi slot chỉ ghi tối đa một lần/45 giây.
- `PRESENCE_ENABLED` là kill switch. Khi tắt, API trả trạng thái disabled và client ẩn chip, bảo vệ quota D1 mà không ảnh hưởng nội dung/auth.
- Theo quota Free hiện hành (100.000 rows written/ngày), theo dõi D1 Analytics sau deploy; index làm tăng write cost nên heartbeat không được chạy khi tab hidden.
