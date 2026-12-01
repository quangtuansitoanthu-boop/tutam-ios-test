# Code Standards

## Mục Đích

Tài liệu này mô tả quy ước của SvelteKit production, jobs Worker và các chuẩn nên giữ cho đóng góp mới.

## Kiến Trúc Mã

### SvelteKit Production

- Production dùng `@sveltejs/adapter-cloudflare` và SvelteKit route tree trong `src/routes/`.
- `src/routes/+layout.svelte` owns shared shell, PWA registration, theme bootstrap và session hydration.
- `src/routes/api/[...path]/+server.ts` chỉ là bridge vào shared API handler, không phải nơi đặt business logic mới.
- Shared shell components live in [`src/lib/components/layout/MasterShell.svelte`](../src/lib/components/layout/MasterShell.svelte), [`src/lib/components/layout/SiteHeader.svelte`](../src/lib/components/layout/SiteHeader.svelte), [`src/lib/components/layout/SiteFooter.svelte`](../src/lib/components/layout/SiteFooter.svelte) and [`src/lib/components/layout/MobileBottomNav.svelte`](../src/lib/components/layout/MobileBottomNav.svelte); page-specific UI phải đi vào route/component sở hữu của nó.
- Admin-specific UI lives under `src/routes/admin/*` and `src/lib/components/admin/*`; `/admin` is the compact summary route, `/admin/analytics` and `/admin/community` are admin-only read surfaces, `/admin/members` and `/admin/settings` are admin-only system pages, and `/admin/phap-thoai` and `/admin/tu-tap` reuse shared editor components instead of adding new editor implementations. CTV lands on `/admin/books`.
- `src/jobs/` là worker độc lập cho scheduled cleanup, nên logic cron không nên phụ thuộc vào web worker lifecycle.

## Quy Ước Đặt Tên

- File code, doc, route and config names dùng kebab-case hoặc tên có nghĩa rõ ràng.
- SvelteKit routes dùng convention của framework: `+page.svelte`, `+page.server.ts`, `+layout.svelte`, `+server.ts`.
- Storage keys client vẫn có prefix `tutam_`, `tt_`, `pt_`, `rp_`.
- Worker/data contract dùng snake_case cho route/table/header contract và camelCase cho helper nội bộ.
- Hằng số JS dùng UPPER_SNAKE_CASE.
- DOM id nên mô tả chức năng, không mô tả implementation detail.

## State Và Storage

- Theme, font, kích cỡ chữ và downloaded PDF/audio blobs là device-local. Reading
  activity, accepted practice sessions và audio library membership dùng typed/server
  owners được dẫn trong [`codebase-summary.md`](./codebase-summary.md); không đẩy high-cardinality activity
  vào legacy aggregate JSON sync.
- Dùng `var(--font-app)` cho typography giao diện; form controls phải kế thừa font. Chỉ dùng monospace cho dữ liệu/code có chủ đích, không khai báo lại font UI trong component.
- Session và role thực tế phải derive từ server-side cookie/session contract, không từ client-trusted state.
- Root session store phải được hydrate từ SSR `data.session`, gắn context ở root layout, activate/deactivate chỉ trong lifecycle browser mount, và refresh theo 3 nhánh duy nhất: login/logout, expiry, hoặc `401`.
- Server state từ same-origin API dùng `@tanstack/svelte-query`: query keys phải lấy từ `src/lib/browser/server-state.ts`; protected admin keys phải scope theo authenticated user ID; mutation phải invalidate query family sở hữu dữ liệu. Không dùng Query cho form draft, theme, reader/practice state, offline audio hoặc credentials.
- Query phải bị disable trong SSR. Route admin đã có dữ liệu từ `+page.server.ts` truyền dữ liệu đó bằng `initialData`; không fetch lại chỉ để lấp cache lúc hydrate.
- Browser session refresh phải dedupe request, không replay protected request, và không dùng `localStorage` cho access/admin/session tokens.
- Admin content managers must remove protected query entries immediately when a forced session check or `SESSION_CHANGE_EVENT` reports session/role loss, then redirect to `/?login=1`; Query aborts superseded inventory requests through its supplied signal, and protected `401` responses use the shared session refresh path. Do not leave stale authoring state mounted after expiry.
- Google và Facebook OAuth đều tạo session cùng contract server-side. Identity mới map
  vào role `user`; không auto-link theo email, legacy username/password admin login đã
  bị loại bỏ, và đổi role phải revoke toàn bộ session đang hoạt động.
- Sync dữ liệu user/player đi qua D1 và same-origin API, không qua provider trực tiếp.
- Snapshot migration lịch sử được giữ protected off-repo; đừng giả định `supabase/` hay `supabase/storage/` tồn tại.
- Xóa browser data có thể làm mất state chưa sync.

## HTML, CSS Và Shell

- SvelteKit shared shell sống ở `src/routes/+layout.svelte` và các file [`src/lib/components/layout/MasterShell.svelte`](../src/lib/components/layout/MasterShell.svelte), [`src/lib/components/layout/SiteHeader.svelte`](../src/lib/components/layout/SiteHeader.svelte), [`src/lib/components/layout/SiteFooter.svelte`](../src/lib/components/layout/SiteFooter.svelte) và [`src/lib/components/layout/MobileBottomNav.svelte`](../src/lib/components/layout/MobileBottomNav.svelte).
- CSS token source là `src/lib/styles/tokens.css`; shell styles là `src/lib/styles/master-shell.css`.
- Shared app styles là `src/lib/styles/global.css`, `src/lib/styles/library.css` và các stylesheet theo domain trong `src/lib/styles/`.
- Article authoring có một owner chung tại `src/lib/components/admin/articles/ArticleContentEditor.svelte`; normalization/safe-link policy ở file helper cạnh nó và storage sanitization ở `src/lib/domain/content-sanitizer.ts`. Không fork thêm editor hoặc bypass sanitization ở modal/route khác.
- Theme dựa trên `data-theme="dark"` và CSS variables.
- Palette hiện tại xoay quanh vàng sa-frăng, nâu, kem và nền sáng/tối.
- Responsive hiện tại có các breakpoint thực tế quanh 380px, 768px và 900px; mobile bottom nav là pattern chính.

## Security Thực Tế

- Google và Facebook OAuth đi qua same-origin Worker contract; không còn form hay endpoint mật khẩu cho quản trị.
- Facebook login/linking tách khỏi connector nhập bài. Provider calls phải đi qua
  `src/lib/server/integrations/facebook-graph.ts`; không scraping hoặc đưa access token
  vào browser. Connector token phải dùng encrypted server-side owner, còn import phải
  giữ explicit off-by-default flag cho đến khi `user_posts` có Advanced Access/App Review.
- `POST /api/downloads/access` là capability gate cho `user`, `ctv`, `admin`; guest vẫn đọc/nghe public.
- `POST /api/presence` dùng `PRESENCE_ENABLED`, `PRESENCE_RATE_LIMITER` và `active_visitors` để đếm online.
- `GET /api/admin/members` và `PATCH`/`DELETE /api/admin/members/:id` là member management; chỉ `admin` có `members:manage`. DTO dùng ngữ nghĩa trung lập provider với `kind=member`, nhóm giao diện `accountType=member|admin` và quyền `role=user|ctv|admin`; email tài khoản là bất biến, còn server phải giữ last-admin/self-delete protections cùng session revocation khi đổi role. Route cũ `/api/admin/members/google/:id` chỉ còn là alias tương thích.
- `GET /api/admin/dashboard`, `GET /api/admin/analytics` và `GET /api/admin/community` phải chỉ trả aggregate, sanitized DTOs và empty-state fallbacks; không trả raw IP, referrer, session token, visitor hash hoặc practice note.
- Unsafe requests phải có origin/CSRF proof, `__Host-quangtu_session` cookie và capability check trên server.
- Admin-only destructive actions, including content delete and Drive scan, must stay server-authorized and should never be inferred from modal state or route visibility alone.
- Bình luận có phone/email phải được xem là dữ liệu nhạy theo bối cảnh.

## Accessibility

- Giữ `lang="vi"`, `aria-label`, `aria-current`, `alt` và label/input association rõ ràng.
- `focus-visible` phải còn trên mọi control quan trọng.
- Modal, player, bottom nav, menu và reader tools phải có keyboard path rõ.
- Nếu thêm animation, phải có nhánh `prefers-reduced-motion`.
- Đừng làm mobile hit targets khó chạm hơn.

## PWA Và Versioning

- `src/service-worker.ts` dùng versioned cache boundaries; API/auth path phải network-only.
- `src/lib/styles/tokens.css` là shared token source, còn `src/routes/+layout.svelte` owns shell/runtime chrome của SvelteKit production.
- Production build target là `dist-sveltekit/`.
- `src/routes/+layout.svelte` đăng ký PWA and presence bootstrap cho SvelteKit production.
- PWA update flow phải user-controlled: shell chỉ hiển thị banner khi SW mới sẵn sàng, và reload chỉ xảy ra sau thao tác explicit của người dùng.
- `src/routes/+layout.svelte` cũng giữ manifest/apple-touch-icon/theme-color metadata cho iOS/PWA install surfaces.
- Service worker runtime-caches successful same-origin practice MP3 files nhưng không cache audio private hoặc API/auth. PDF/audio offline libraries dùng browser database owners, không mở rộng service-worker cache thành kho dữ liệu cá nhân.
- Precache/runtime-cache boundaries thuộc `src/service-worker.ts`; không mở rộng chúng nếu chưa có product và offline-data rationale rõ ràng.

## Tests Và Verification

- Chọn lowest reliable test layer cho invariant vừa đổi, sau đó broaden theo rủi ro.
  `package.json` là command owner; release gate và chính sách E2E nằm trong deployment
  guide/GitHub Actions, không copy test inventory vào tài liệu này.
- Browser parity should be checked against desktop 1440 and mobile 390, in both light and dark modes; the responsive specs additionally pin the 320 and 375 widths.
- Admin inventory pages should be verified on narrow screens because they switch from table to card rows and depend on `data-label` content for accessibility.
- Admin overview pages share one URL-backed traffic range contract: `/admin` and `/admin/analytics` treat a missing/invalid `range` as `28d`; `/admin/community` still treats a missing `period` as `month`.
- When touching scheduled cleanup, run `npm run test:jobs`.
- When changing API/auth/activity/sync/download behavior, cover the focused domain or
  integration tests first; add relevant E2E only for journeys lower layers cannot prove.
- When changing layout or shell ownership, check that root layout still owns shared chrome and nested routes only own page-specific work.

## Khuyến Nghị Cho Đóng Góp Mới

- Giữ thay đổi nhỏ theo vùng trách nhiệm.
- Tránh thêm abstraction nếu chưa có nhu cầu thật.
- Không đưa provider API trực tiếp vào client runtime.
- Không dùng client-only role để bảo vệ dữ liệu nhạy.
- Không đưa key, token hoặc secret vào docs/code mẫu.
- Khi đổi runtime target, cập nhật docs cùng lúc với code.

## Checklist Đóng Góp

| Mục | Mức mong đợi |
|---|---|
| Naming | Ý nghĩa rõ, nhất quán theo page/module |
| Comments | Ngắn, giải thích lý do hoặc invariant |
| Storage | Prefix và format ổn định |
| Auth | Không quay lại client-trusted auth |
| A11y | Không regress keyboard/focus/label |
| PWA | Không phá update flow hoặc cache versioning |
