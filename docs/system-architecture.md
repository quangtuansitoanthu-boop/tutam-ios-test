# System Architecture

## Tổng Quan

`Tu tập cùng Quang Từ` chạy SvelteKit production `quangtu-web` trên
`https://quangtu.vn`, với cleanup Worker riêng `quangtu-jobs`.

## Kiến Trúc Tổng Thể

```mermaid
flowchart LR
  subgraph Production["Live SvelteKit production"]
    RBrowser["Browser / PWA"] --> RLayout["src/routes/+layout.svelte<br/>MasterShell + PWA + presence"]
    RLayout --> RWeb["quangtu-web<br/>SvelteKit + adapter-cloudflare"]
    RWeb --> RApi["src/routes/api/[...path]/+server.ts<br/>shared API bridge"]
    RWeb --> RD1["D1 quangtu-db"]
    RWeb --> RR2["R2 quangtu"]
    RJobs["quangtu-jobs<br/>cron cleanup worker"] --> RD1
    RJobs --> RR2
    RWeb --> RG["Google OAuth / Drive API"]
    RWeb --> RM["Meta OAuth / Graph API"]
    RJobs --> RM
  end
```

## Thành Phần Chính

| Thành phần | Owner |
|---|---|
| Web runtime | SvelteKit app on `quangtu-web` |
| Page shell | `src/routes/+layout.svelte` + `src/lib/components/layout/*` |
| Admin shell | `src/routes/admin/+layout.svelte` + `src/lib/components/admin/*` |
| Article authoring | shared editor/helper under `src/lib/components/admin/articles/` + storage sanitizers |
| API entry | `src/routes/api/[...path]/+server.ts` → shared server handler |
| Auth/session | `hooks.server.ts` + `+layout.server.ts` + root session store hydrate từ SSR |
| Reading activity | `src/lib/browser/reading-activity-client.ts` + reading service/repository |
| Offline PDF | `src/lib/browser/offline-pdf-database.ts` + `pdf-offline-downloads.ts` |
| Audio player/library | root audio store + `src/lib/browser/audio-sync.ts` + sync service |
| Practice/community | practice domain, browser, service and repository modules |
| Community reaction inbox | `mindful_reaction_inbox` projection/index và INSERT trigger tại migration0043; service mindful-community + repository mindful-notifications; chỉ sự kiện mới, không backfill |
| Notification read state | migration0045: receipt theo owner/notification, index gần nhất và cầu nối `notification_state` của web cũ; browser notification-read-state + root QueryClient, không polling; chỉ mã/thời điểm đọc |
| Facebook | Facebook auth/integration modules + admin settings + jobs entry |
| Media | `quangtu` R2 + `media.quangtu.vn` |
| Scheduled cleanup | `quangtu-jobs`, `JOBS_ENABLED=true` |
| PWA | `src/service-worker.ts` |

## Request Flow

1. Browser loads the SvelteKit shell.
2. The application talks to same-origin `/api/*`.
3. Mutation routes require origin, Fetch Metadata, CSRF and session capability checks. Compatibility routes preserve the legacy data-contract behavior, including anonymous `POST /api/data/luot_xem` and the resource-route filter/upsert/status semantics exercised by the contract suite.
4. D1 stores app data, auth/session state, sync tables and migration metadata.
5. R2 stores immutable media objects; public media resolves through `MEDIA_PUBLIC_BASE_URL`.

### Font Assets

- The root design token `--font-app` selects Be Vietnam Pro across the public and admin SvelteKit shells; the separate `--font-reader` token selects Bookerly for article/book/practice reading columns.
- The shared `@font-face` checks for a local Bookerly installation. The project does not redistribute the proprietary font; devices without Bookerly fall back to Georgia until licensed self-hosting is approved.
- Be Vietnam Pro is loaded once from the shared shell stylesheet; Lora is not bundled for the SvelteKit shell. Code and JSON authoring surfaces remain monospace by design.

### Navigation and Route Data

- `hooks.server.ts` loads the cookie-backed session once for the request. `+layout.server.ts` serializes that trusted `locals.session` directly; it does not make a nested `/api/session` request.
- The root layout hydrates one Svelte in-memory session store from that server value. Child routes and shared components consume the same store during client navigation; the browser calls `GET /api/session` only after login/logout, when the known expiry is reached, or after an API response returns `401`.
- The root layout also owns one `@tanstack/svelte-query` `QueryClient`. Queries are disabled during SvelteKit SSR, use a 30-second stale window and retain inactive data for five minutes. Server-loaded admin inventories enter their route query through `initialData`, so hydration does not repeat the initial API request; protected admin keys include the authenticated user ID so cache entries cannot cross login identities.
- Authentication and CSRF credentials remain in the HttpOnly session cookie and memory. `localStorage` is limited to non-sensitive preferences, reading/listening history and offline state; it never stores access, admin or session tokens.
- The shared shell derives its active pathname from SvelteKit's client `page.url.pathname`. Because the root server load has no URL dependency, navigation between the homepage, `Pháp Thoại` and `Tu Tập` reuses the hydrated session instead of requesting root `__data.json` again.
- `SessionStatus.svelte` cập nhật login/logout ngay trên shell CSR; Google và Facebook OAuth vẫn là redirect flows.
- Homepage, `Pháp Thoại` and `Tu Tập` render their visual shells without waiting for D1 content queries. Their complete catalogs are loaded after mount through same-origin `/api/*` calls in `src/lib/browser/content-catalogs.ts`, with Svelte Query owning request cancellation, loading/error state, deduplication and the in-memory cache.
- Multi-chapter reader data comes from `/api/articles/:id/chapters`. EPUB export assembles local headers and chapter payloads as separate binary chunks; do not spread an entire chapter byte array into `Array.push`, because large production chapters exceed JavaScript argument limits.
- Imported books can retain an older PDF URL. Chapter metadata takes precedence so that historical link cannot hide the imported book; the selection and export boundary is [`ReaderBoundary.svelte`](../src/lib/components/library/ReaderBoundary.svelte).
- EPUB preparation runs only after the download access gate succeeds. It fetches the complete chapter list, preserves opening content, serializes XHTML, and bundles deduplicated inline images with four concurrent fetches. JPEG/PNG/GIF bytes are preserved; other decodable raster formats become JPEG (opaque) or PNG (transparent). Image failures stop the export with a retryable error instead of producing an incomplete book. The browser must be able to fetch external images through their source CORS policy; no server-side image proxy is introduced.
- Homepage CSR loads complete article bodies together with view counts. `Pháp Thoại` CSR loads complete track lists and playable URLs. This keeps reader/player actions immediate after the initial catalog request and avoids per-card detail waterfalls.
- Article save/delete operations use Svelte Query mutations. Saves, imports, deletes and Drive scans invalidate the owning article or talk query family defined in `src/lib/browser/server-state.ts`; active catalogs refetch and inactive projections remain stale until next use. API authorization remains server-side; CSR state never grants a role or capability.
- Query cache stores server state only. Form drafts, reader/practice state, audio offline state, preferences and session credentials retain their existing owners and are not moved into Query.
- The public `/phap-thoai` and `/tu-tap` routes still mount the shared inline editor surfaces for authenticated `ctv`/`admin` users, so authoring is available without leaving the public browsing flow.
- Static `Hướng Dẫn` stays server-rendered because it has no D1 catalog dependency. The global navigation progress bar remains removed.

The API surface stays constrained to `handleApiRequest` and route handlers in `src/lib/server/http/*`. Business logic lives in server services/repositories, not in the catchall route.

## Auth, Session and RBAC

- Google và Facebook identities được map bằng provider subject; email không phải khóa
  auto-link. Facebook identity trùng email cần explicit authenticated link để tránh
  account takeover.
- Legacy username/password admin login is removed. Authorization still comes from
  `app_users.role`, independent of which OAuth provider created the session, and role
  changes revoke active sessions while preserving self/last-admin protections.
- OAuth starts are IP-limited and globally capped through the shared atomic D1 admission bucket before an authorization URL or durable state is minted.
- Session cookie is `__Host-quangtu_session`, `HttpOnly; Secure; SameSite=Lax; Path=/`.
- Role/capability matrix stays server-side:
  - guest: public read, views, comments
  - user: own sync + download gate
  - ctv: content write, media write, private talk read
  - admin: delete, contact-read, drive scan, member management
- Admin/CTV sessions use the same app-user and sync ownership model regardless of OAuth provider; the server derives owner IDs.
- `/admin` layout accepts authenticated `ctv` and `admin`. A `ctv` visiting `/admin` is redirected to `/admin/books` and may navigate directly to `/admin/phap-thoai` or `/admin/tu-tap`; `admin` owns `/admin`, `/admin/analytics`, `/admin/community`, `/admin/members` and `/admin/settings`, and can also load the dashboard and `GET /api/admin/dashboard`.
- The admin overview trio is route-owned by `src/routes/admin/+page.svelte`, `src/routes/admin/analytics/+page.svelte` and `src/routes/admin/community/+page.svelte`. `/admin` stays a compact summary, `/admin/analytics` is the long-form traffic page, and `/admin/community` is the live presence + practice ranking page with the detailed online visitors table.
- `members:manage` is admin-only and backs `/api/admin/members` plus `/api/admin/members/:id`; the service keeps account email immutable, exposes provider-neutral `kind=member`, `accountType=member|admin`, `role=user|ctv|admin`, and enforces self-delete, self-role downgrade and last-admin protections on the server. `/api/admin/members/google/:id` remains a legacy route alias only.

## Personal Activity, Offline Data And Community

- Reading progress/annotations and automatic practice sessions use typed, owner-scoped
  D1 records because their event/conflict models do not fit the legacy aggregate JSON
  sync. Boundaries are owned by `src/lib/domain/reading/`,
  `src/lib/domain/practice/`, their corresponding server services/repositories, and
  `migrations/0017-user-activity-foundations.sql`.
- Practice chapter/scroll resume shares that reading owner through
  [`practice-reader-progress.ts`](../src/lib/browser/practice-reader-progress.ts).
  Legacy bookmarks and practice logs are compatibility reads, not a parallel
  writer. [`practice-storage.ts`](../src/lib/browser/practice-storage.ts) owns the
  remaining aggregate-listening boundary and its principal lifecycle.
- Reading deletion must survive uncertain network outcomes and stale reads from
  another local client; a missing acknowledgement is not proof a create was
  never sent. The durable ordering boundary is
  [`reading-activity-client.ts`](../src/lib/browser/reading-activity-client.ts),
  verified against D1 in [outbox convergence tests](../tests/server/reading-outbox-convergence.test.js).
- PDF and audio offline payloads remain device-scoped browser data. PDF ownership is
  `src/lib/browser/offline-pdf-database.ts` + `pdf-offline-downloads.ts`; audio ownership
  is `src/lib/browser/offline-audio-database.ts`. Cloud sync stores activity metadata and
  audio library membership, not downloaded media blobs.
- A network failure may leave the homepage usable for explicitly downloaded PDFs;
  it must not turn local metadata into an authoritative article catalog.
  [`offline-pdf-library.ts`](../src/lib/browser/offline-pdf-library.ts) owns the
  current-principal, checksum-verified metadata fallback, and the
  [homepage](../src/routes/+page.svelte) keeps it read-only until a live catalog
  refresh succeeds. HTTP access denials and malformed responses are not offline
  fallback triggers. This does not introduce private API caching or restore a
  remembered authenticated identity in a cold offline shell.
- The persistent audio player is root-owned through
  `src/lib/stores/audio-player.svelte.ts`; favorites/listen-later convergence belongs to
  `src/lib/browser/audio-sync.ts`, `src/lib/server/services/sync.ts` and
  `migrations/0018-audio-library-and-speaker.sql`.
  For authenticated saved-library reads, normalized `player_sync_items` membership
  and deletion records are authoritative even when compatibility snapshot metadata
  differs. [`sync-repository.ts`](../src/lib/server/repositories/sync-repository.ts)
  owns that boundary so an acknowledged removal cannot reappear through aggregate
  or dedicated player sync; legacy local player IDs retain their compatibility path.
- Practice profiles are private by default. Public presence and the public top-10
  leaderboard are separate explicit opt-ins; only verified accepted sessions may
  contribute to rankings. Withdrawing presence consent must not wait for another
  heartbeat or its TTL; current-consent projection belongs to
  [`presence-repository.ts`](../src/lib/server/repositories/presence-repository.ts).
  Campaign membership is also explicit. Owners are
  `src/lib/server/services/practice-sessions.ts`,
  `src/lib/server/services/practice-community.ts`, their repositories, and
  `migrations/0020-practice-community-achievements.sql`.

## Facebook Boundary

- Facebook Login/linking and the admin import connector are separate OAuth purposes.
  Login does not require `user_posts` or the import flag; the connector requires
  `user_posts` with the appropriate Advanced Access/App Review approval.
- Import is disabled by default through `FACEBOOK_IMPORT_ENABLED=false` in both web and
  jobs configs. It may be enabled only as an explicit operational decision after the
  required migration, provider review, secrets and rollback backup are ready.
- The integration uses the official Graph API only. Scraping Facebook HTML, replaying
  browser cookies or adding a browser-side provider client is outside the architecture.
- Connector tokens remain server-side and encrypted at rest. Auth flow ownership is
  `src/lib/server/auth/facebook-oauth.ts`; provider calls and token cryptography live in
  `src/lib/server/integrations/facebook-graph.ts` and
  `facebook-token-crypto.ts`; reconciliation belongs to
  `src/lib/server/services/facebook-integration.ts` and `src/jobs/index.ts`.

## Admin Area

- `src/routes/admin/+layout.svelte` wraps the entire admin subtree in the admin layout shell, which owns the sidebar, topbar, theme toggle, session status and mobile drawer scrim.
- The admin shell reads `currentPath` from the route tree so the sidebar can mark the active page and the topbar can switch title between dashboard, analytics, community, book management, Pháp Thoại management, Tu Tập management, member management and settings.
- The mobile drawer traps focus, locks body scroll and restores focus to the menu button on close; these behaviors are part of the accessibility contract, not optional polish.
- `src/routes/admin/+page.server.ts` fetches `GET /api/admin/dashboard` only for `admin`, and the dashboard component refreshes the same endpoint on an interval without introducing a separate editor surface.
- `src/routes/admin/analytics/+page.server.ts` and `src/routes/admin/community/+page.server.ts` only forward safe query params (`range` and `period`) and both redirect non-admin sessions to `/admin/books`.
- `src/routes/admin/members/+page.server.ts` loads the member inventory through `/api/admin/members`, and `src/routes/admin/settings/+page.server.ts` reuses the dashboard summary for system state. Both routes stay admin-only.
- `src/routes/admin/phap-thoai/+page.svelte` and `src/routes/admin/tu-tap/+page.svelte` are the dedicated content-manager routes. They reuse the shared audio admin panel and shared article admin modal respectively rather than creating new admin-specific editors.
- Admin member inventory hiện được server trả về như một collection đầy đủ; UI lọc và chia 10 dòng mỗi trang, reset về trang 1 khi search/account-type/role thay đổi, rồi clamp trang hiện tại sau khi xoá. Đây là client-side pagination, không được mô tả như database pagination. Dashboard giữ layout tổng hợp gọn và mobile drawer riêng.
- Admin book editing reuses the existing book manager, chapter editor, article editor modal and import modal surfaces already used elsewhere in the app. The dashboard itself remains read-only.
- Article authoring converges on `ArticleContentEditor.svelte`; the adjacent helper owns editor normalization and safe links, while TypeScript/Worker sanitizers own the storage boundary. Public and admin routes must not fork this stack.
- `src/lib/components/admin/analytics/AdminAnalytics.svelte` and `src/lib/components/admin/community/AdminCommunity.svelte` reuse the same warm admin token set and the same no-fake-data rule: empty states are preferred over fabricated analytics when the schema is not ready.
- The analytics KPI row is integrated into the traffic figure as six keyboard-operable tabs. The selected tab filters the SVG, accessible summary and detail table from the same per-bucket aggregate DTO; it does not issue a second analytics request or substitute client-side mock values.

## Download, Presence and Cleanup

- `POST /api/downloads/access` is a capability gate for official downloads, not DRM.
- `POST /api/presence` records heartbeat presence and respects `PRESENCE_ENABLED` plus `PRESENCE_RATE_LIMITER`. The independently controlled `PRACTICE_COMMUNITY_ENABLED` flag removes the public practice projection, leaderboard and campaigns without disabling private progress.
- The jobs worker runs hourly cleanup with a hard `JOBS_ENABLED` kill switch and purges expired auth records through indexed batches (maximum 10 × 500 rows per predicate or 5 seconds), covering expired sessions, revoked sessions, expired OAuth states, old consumed OAuth states and expired OAuth admission buckets. Presence cleanup removes inactive online rows after 24 hours and drains up to 10 × 500 daily visitor rows older than 400 days. A remaining auth or presence backlog sets `hasMore` and makes the run fail visibly for monitoring, so hashed identifiers cannot accumulate silently.
- Cleanup is intentionally isolated so the web worker can stay deployable even if scheduled tasks are disabled or partially failing.

## Media and Drive

- Uploads are immutable and bounded, with ledger-first application and R2 rollback attempts on failure.
- Deletes tombstone metadata before physical purge, giving a retention window for rollback.
- Google Drive scanning is admin-only and maps one direct child folder to one album.
- Drive scanning stays admin-only and is exposed only inside the Pháp Thoại admin panel; `ctv` can edit album metadata but cannot run Drive sync or delete content.
- Drive audio playback uses same-origin gateway URLs; private albums stay server-authorized.
- PDF.js and R2 CORS remain part of the media contract because the reader and audio surfaces depend on them.
- The [offline-PDF resolver](../src/lib/browser/offline-pdf-resolver.ts) is client-principal authorized: the root session lifecycle announces a monotonically newer principal to the service worker, and resolver fetches require the matching controlled-client identity. A cold offline shell without an authenticated session uses only the anonymous namespace; it never restores a remembered account identity. The [cache policy](../src/lib/pwa/service-worker-policy.ts) excludes private API responses.

## Migration and Integrity

- Migration source history remains protected off-repo.
- Production only runs after the migration seal contract is satisfied.
- `migrations/0012-auth-retention-indexes.sql` through
  `0015-remove-legacy-password-accounts.sql` own the existing auth/analytics baseline.
  New reading/practice foundations, audio library convergence, Facebook auth/import,
  private-by-default practice community data, and resumable Facebook scan checkpoints are
  owned respectively by migrations `0017` through `0021`. Apply pending migrations only through the approval-gated commands
  in `package.json`, after a verified backup of the durable D1 target.
- Staging storage was deleted after successful cutover; future rehearsals must create isolated resources again.
- `supabase/` is not runtime/build input in this checkout.
- Explicit approval gates production deploys; recovery uses Cloudflare version history and D1/R2 backups. A future staging rehearsal must provision new isolated resources first.
- `player_sync_items` is the normalized per-field/per-album convergence layer for compatible aggregate and dedicated player rows.

## Environment Matrix

| Environment | Web | Jobs | Media | Status |
|---|---|---|---|---|
| Production | `quangtu-web` | `quangtu-jobs` | `quangtu` | live |
| Staging | deleted | deleted | deleted | retired |

## References

- [API contract](./api-contract.md)
- [Deployment guide](./deployment-guide.md)
- [Migration source boundary](./migration-source-boundary.md)
- [Project roadmap](./project-roadmap.md)
- Historical delivery evidence lives under `plans/reports/` and `docs/journals/`.
