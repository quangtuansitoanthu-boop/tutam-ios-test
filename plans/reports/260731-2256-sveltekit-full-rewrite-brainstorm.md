---
type: brainstorm
date: 2026-07-31
status: approved
---

# Brainstorm: Viết lại toàn bộ QuangTu.vn bằng SvelteKit

## Summary

Đã duyệt phương án viết lại toàn bộ ứng dụng bằng SvelteKit và phát hành production một lần sau khi bản mới đạt feature parity. Bản mới dùng Cloudflare Workers, giữ nguyên D1, R2, Google Drive, dữ liệu và các hợp đồng công khai; Cloudflare Pages và Vercel không thuộc kiến trúc mục tiêu.

## Requirements

### Output

- Một codebase SvelteKit thay thế toàn bộ HTML/CSS/JavaScript vanilla và Worker web hiện tại.
- Một lần chuyển production từ Worker cũ sang Worker SvelteKit mới.
- Worker lịch chạy riêng cho cleanup và các tác vụ định kỳ.

### Acceptance

- Giữ nguyên chức năng và UI/UX hiện tại trên desktop và mobile.
- Giữ nguyên URL công khai, API contracts, Google OAuth, vai trò admin/CTV và session cookie.
- Bảo toàn 100% dữ liệu D1/R2/Google Drive và dữ liệu trình duyệt tương thích.
- PDF, EPUB, bình luận, Tu Tập, Pháp Thoại, tải offline, tiếp tục nghe và Media Session hoạt động đầy đủ.
- PWA mới tiếp quản được cache của phiên bản cũ mà không tạo màn hình trắng hay giữ asset lỗi thời.
- Có staging tách biệt, kiểm thử parity và rollback Worker an toàn trước khi cutover.

### Scope

- Toàn bộ frontend: trang chủ, thư viện, trình đọc, Pháp Thoại, Tu Tập, hướng dẫn và admin.
- Toàn bộ request runtime: API, auth, media gateway và download authorization chuyển vào SvelteKit server routes/services.
- Scheduled cleanup và tác vụ định kỳ chuyển sang Worker nhỏ độc lập.
- Build, test, PWA, deployment và GitHub Actions được thay thế tương ứng.

### Constraints

- Runtime chính: Cloudflare Workers.
- Không dùng Vercel; không chọn Cloudflare Pages làm runtime chính.
- Không thay đổi dữ liệu hoặc schema chỉ để phù hợp framework nếu không có lợi ích nghiệp vụ.
- Production hiện tại tiếp tục chạy trong thời gian xây dựng.
- Big-bang release không đồng nghĩa phát triển không theo giai đoạn: code vẫn phải chia phase và kiểm thử liên tục.

### Integration Touchpoints

- D1 bindings và migrations.
- R2 media/book storage.
- Google Drive album scanner và audio fallback.
- Google OAuth callback, CSRF và host-only `__Host-` cookie.
- Service worker, CacheStorage, localStorage, sessionStorage và IndexedDB.
- PDF.js, EPUB, TTS, Media Session, Wake Lock và browser download streams.
- Cloudflare cron, Wrangler và GitHub Actions.

## Findings

### Current Frontend Complexity

- `src/scripts/main-application.js` khoảng 6.600 dòng, chứa state, DOM rendering, auth, admin, reader và đồng bộ.
- `phap-thoai.html` khoảng 5.100 dòng, gồm audio player, IndexedDB, tải offline, scan Drive và admin.
- `tu-tap.html` khoảng 4.800 dòng, gồm state Tu Tập, wake lock, audio, gestures và nhật ký.
- Inline handlers và `window.*` tạo coupling lớn; component hóa mang lại giá trị bảo trì rõ ràng.

### Backend Boundary

Worker hiện tại đã có biên `/api/*` rõ ràng với D1, R2, OAuth và Google Drive. Logic nghiệp vụ có thể được port vào `src/lib/server` và SvelteKit `+server.ts` mà không đổi hợp đồng bên ngoài.

### Cloudflare Runtime

`@sveltejs/adapter-cloudflare` hỗ trợ Cloudflare Workers, Static Assets và bindings thông qua `event.platform.env`. Adapter tạo Worker entry riêng; vì vậy full cutover sẽ thay thế entrypoint hiện tại thay vì ghép trực tiếp vào nó.

Scheduled handlers không nên phụ thuộc vào entrypoint do SvelteKit sinh. Tách `quangtu-jobs` giúp cron dùng chung bindings nhưng có vòng đời triển khai độc lập.

### Rendering Strategy

- Prerender cho hướng dẫn và nội dung công khai ổn định.
- SSR cho trang thư viện, metadata, session-aware UI, bình luận và admin.
- Client-only components cho PDF, audio, IndexedDB, TTS, Wake Lock và tương tác phụ thuộc DOM.
- Không cấu hình toàn ứng dụng thành SPA vì làm giảm lợi ích tải ban đầu và SEO của SvelteKit.

### PWA and Browser State

Service worker hiện tại có chính sách cache và tiếp quản phiên bản cũ riêng; audio offline lại nằm trong IndexedDB. Bản rewrite phải giữ nguyên key/schema trình duyệt hoặc cung cấp migration một lần, đồng thời tiếp tục bỏ qua `/api/*` và auth trong cache.

## Approved Architecture

| Component | Responsibility |
|---|---|
| `quangtu-web` | SvelteKit Worker, SSR/prerender, UI, API, auth, media gateway |
| `quangtu-jobs` | Cron cleanup và scheduled jobs |
| D1 | Dữ liệu nghiệp vụ và session hiện tại |
| R2 | PDF, EPUB, media và object storage hiện tại |
| Google Drive | Nguồn album/audio và scanner hiện tại |
| Staging | Bản full rewrite để kiểm thử trước cutover |

Định hướng source:

```text
src/
├── routes/
│   ├── +layout.svelte
│   ├── +page.svelte
│   ├── sach/[slug]/
│   ├── phap-thoai/
│   ├── tu-tap/
│   ├── huong-dan/
│   ├── admin/
│   └── api/
├── lib/
│   ├── components/
│   ├── stores/
│   ├── browser/
│   ├── domain/
│   └── server/
├── hooks.server.ts
└── service-worker.ts
```

## Alternatives Considered

### Giữ Vanilla và Modularize

- Rủi ro thấp nhất.
- Không đạt mục tiêu chuẩn hóa toàn bộ dự án bằng SvelteKit.
- Bị từ chối theo quyết định của người dùng.

### Chuyển Dần Từng Route Trên Production

- Có rủi ro cutover thấp hơn.
- Tạo giai đoạn hai frontend cùng tồn tại và tăng chi phí tương thích.
- Bị từ chối; production phải chuyển một lần sau khi staging đạt parity.

### SvelteKit trên Cloudflare Pages

- Có Git integration thuận tiện.
- Không phù hợp bằng Workers với scheduled handlers, custom runtime và kiến trúc hiện tại.
- Bị loại khỏi kiến trúc mục tiêu.

## Recommendations

1. Tạo implementation plan riêng, chia phase theo dependency nhưng giữ một production cutover duy nhất.
2. Thiết lập compatibility matrix trước khi viết UI: URL, API, storage keys, IndexedDB schema và service-worker behavior.
3. Port domain/server logic trước, sau đó component UI; PDF, Tu Tập và Pháp Thoại là các workstream rủi ro cao.
4. Dùng D1/R2 staging riêng; chỉ dùng nguồn Google Drive production ở chế độ đọc khi kiểm thử.
5. Giữ Worker production cũ và database migrations tương thích ngược để rollback route tức thời.
6. Chỉ cutover sau automated tests, browser tests, thiết bị thật và kiểm tra dữ liệu đạt 100% acceptance criteria.

## References

- [SvelteKit Cloudflare adapter](https://svelte.dev/docs/kit/adapter-cloudflare)
- [SvelteKit service workers](https://svelte.dev/docs/kit/service-workers)
- [SvelteKit single-page apps](https://svelte.dev/docs/kit/single-page-apps)
- `README.md`
- `docs/system-architecture.md`
- `docs/api-contract.md`
- `docs/design-guidelines.md`
- `wrangler.jsonc`

## Unresolved Questions

- Chốt package versions và lockfile tại thời điểm lập implementation plan.
- Xác định cách tạo D1 staging snapshot không chứa dữ liệu nhạy cảm ngoài nhu cầu kiểm thử.
- Chốt device/browser matrix và ngưỡng performance trước cutover.
- Không có câu hỏi nghiệp vụ đang chặn việc lập kế hoạch.
