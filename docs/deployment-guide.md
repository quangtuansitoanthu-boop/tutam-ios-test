# Deployment Guide

## Mục Đích

Hướng dẫn này mô tả cách chạy, verify và deploy SvelteKit production cùng jobs Worker.

## Prerequisites

- Git
- Node.js 24 LTS và npm (`nvm use` nếu dùng nvm)
- Một shell có quyền chạy `npm` và các binary trong `node_modules`
- Không cần Vercel cho target hiện tại

## Local Workflow

### Cài source lần đầu

```bash
git clone https://github.com/quangtuansitoanthu-boop/tutam.git
cd tutam
node --version
npm install
npx playwright install chromium
```

`node --version` phải trả về major `v24`; nếu dùng nvm thì chạy `nvm use` trước
khối lệnh trên. `npm install` cài dependency của dự án theo `package.json` và
`package-lock.json`. CI dùng `npm ci` để tái tạo chính xác lockfile trên môi trường
sạch.
Lệnh Playwright cài Chromium một lần trên máy để chạy browser E2E. Trên Linux
thiếu system dependencies, dùng `npx playwright install --with-deps chromium`.

### SvelteKit full local runtime

```bash
npm run dev
```

`npm run dev` applies pending migrations to the local D1 database, checkpoints the
local SQLite WAL, then starts Vite HMR with Cloudflare platform bindings at
`http://127.0.0.1:4173`. Protected routes use an OAuth provider configured for the
local origin; there is no password-based admin seed. Google callback là
`http://127.0.0.1:4173/api/auth/google/callback`, còn Facebook callback là
`http://127.0.0.1:4173/api/auth/facebook/callback`. Facebook Login chỉ cần app
credentials; connector nhập bài còn cần token-encryption secret, explicit import flag
và `user_posts` đã được provider phê duyệt. Use `npm run dev:vite` only when
intentionally skipping local migrations and D1 preparation.
Đặt credentials local cần thiết trong `.dev.vars` (đã bị gitignore); lấy tên key và
phân loại hiện hành từ `wrangler.sveltekit.jsonc` và mục
[Secrets and Config](#secrets-and-config), không copy production secrets sang local.
Admin overview routes (`/admin`, `/admin/analytics`, `/admin/community`) use the
same local D1 database and same-origin API that `npm run dev` prepares. To test
admin-only pages locally, sign in with an OAuth identity whose app user has been
promoted to `admin` in local D1 data.

Mở `http://127.0.0.1:4173` trên trình duyệt. Dừng server bằng `Ctrl+C`. Các trang
công khai chạy không cần tài khoản Cloudflare hay OAuth provider; credentials chỉ cần khi
kiểm tra đăng nhập thật và các route admin được bảo vệ. Không commit credentials,
`.dev.vars` hoặc `.env` vào git.

Nếu mở local bằng alias `http://localhost:4173`, điểm bắt đầu OAuth sẽ tự
chuyển sang origin chuẩn `http://127.0.0.1:4173` trước khi tạo state và cookie để
callback không bị mất cookie do khác hostname.

### Codex Local/Worktree environment

Dự án lưu Codex local environment tại `.codex/environments/environment.toml`.
Khi tạo managed worktree, setup action chạy `npm ci`. Thanh action có ba lệnh:

```bash
npm run environment:start
npm run environment:start:remote
npm run environment:stop
```

Actions chạy ngay trong checkout đang active: Local dùng project root hiện tại,
Worktree dùng root của worktree hiện tại. Chỉ setup và cleanup mới sử dụng
`CODEX_WORKTREE_PATH`. Mỗi checkout theo dõi runtime của chính nó trong
`.wrangler` để cleanup chỉ dừng đúng tiến trình do action đó khởi chạy. Cả hai chế
độ giữ cổng cố định `4173` để đồng bộ với `APP_ORIGIN` và OAuth callbacks.
Nếu cổng đang được tiến trình khác sử dụng, action sẽ hiển thị owner và dừng lại
thay vì tự đổi cổng hoặc tự kết thúc tiến trình không thuộc checkout. Action
remote dùng binding production thật và có cùng cảnh báo an toàn như
`npm run dev:production-remote`.

### SvelteKit local với D1/R2 production

Chỉ dùng khi cần kiểm tra code local trực tiếp với dữ liệu thật. Ba giá trị
`SESSION_SECRET`, `OAUTH_STATE_SECRET` và `RATE_LIMIT_SALT` đã có mặc định dành
riêng cho local trong Wrangler config, không cần thêm vào file secret. Khi cần
kiểm tra đăng nhập OAuth hoặc Google Drive, tạo `.dev.vars.production-remote`
với đúng credential của tính năng đó:

```dotenv
GOOGLE_CLIENT_ID="[OAuth Web Client ID có callback local]"
GOOGLE_CLIENT_SECRET="[secret]"
FACEBOOK_APP_ID="[Meta app ID có callback local]"
FACEBOOK_APP_SECRET="[secret]"
FACEBOOK_TOKEN_ENCRYPTION_KEY="[random secret tối thiểu 32 byte]"
GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON='[service-account JSON một dòng]'
```

Chỉ giữ credentials cho provider/feature đang kiểm tra. Hai Facebook app values đủ
cho login/linking; token-encryption key chỉ cần khi kiểm tra connector nhập bài.
`FACEBOOK_IMPORT_ENABLED` vẫn phải được bật rõ ràng trong đúng environment config;
không bật flag chỉ để kiểm tra Facebook Login.
`GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON` chỉ cần khi quét thư mục hoặc phát
nội dung lấy trực tiếp từ Google Drive; có thể bỏ dòng này nếu không kiểm tra các
luồng đó. OAuth clients phải khai báo callback local tương ứng đã nêu ở trên. Trên HTTP loopback, auth dùng
cookie host-only không có cờ `Secure` để trình duyệt gửi callback cookie; mọi
origin khác, bao gồm production HTTPS, vẫn dùng cookie `__Host-*` có cờ `Secure`.
Sau đó chạy một command:

```bash
npm run dev:production-remote
```

Command này bỏ qua migration/local SQLite preparation, chạy code SvelteKit trên
máy và chọn environment `production-remote`. Hai binding `DB` và `MEDIA` có
`remote: true`, nên upload, create, edit, update và delete đều tác động trực tiếp
D1/R2 production. Rate limiter vẫn được mô phỏng local vì Cloudflare không hỗ trợ
remote rate-limit binding trong local development. Không dùng command này để áp
migration; dừng bằng `Ctrl+C` ngay khi kiểm tra xong.

### Chạy test trên máy

Kiểm tra nhanh TypeScript/Svelte và unit tests trong lúc phát triển:

```bash
npm run check
npm run test:unit
```

Chạy focused test ở lowest reliable layer trước. Browser E2E chỉ cần khi journey không
thể được chứng minh bằng unit/integration contract; ví dụ luồng thêm/sửa/xóa nội dung
admin:

```bash
npx playwright test tests/e2e/admin-content-managers.spec.ts --config tests/e2e/playwright.config.ts
```

Playwright tự build ứng dụng, tạo D1 tạm, áp migrations, seed dữ liệu kiểm thử và
khởi động runtime ở `http://localhost:8787`; không cần chạy `npm run dev` ở terminal
khác. Trace của test lỗi được giữ lại theo cấu hình tại
[`tests/e2e/playwright.config.ts`](../tests/e2e/playwright.config.ts).

Chạy toàn bộ quality gate không bao gồm browser E2E:

```bash
npm run test:core
```

Chạy browser E2E khi cần xác minh luồng người dùng hoặc điều tra lỗi:

```bash
npm run test:e2e
```

Browser E2E không phải điều kiện bắt buộc cho mỗi lần deploy, nhằm tránh build
lặp lại và kéo dài pipeline. Nếu test browser lỗi, mở trace bằng
`npx playwright show-trace <duong-dan-trace.zip>` và sửa lỗi đã xác định.

### Production path

```bash
npm run check
npm run build
npm run test:core
```

Mô phỏng SvelteKit local phải ghim `platformProxy.configPath` vào
`wrangler.sveltekit.jsonc` trong `svelte.config.js` để bindings local và
`MIGRATION_SEAL_REQUIRED=false` luôn lấy từ cấu hình web runtime. Khởi động lại
dev server sau khi thay đổi tùy chọn adapter này.

`package.json` owns exact test commands. `npm run test:core` là parity gate chính cho
SvelteKit production. Browser E2E và `test:release` vẫn có thể chạy thủ công khi
cần, không nằm trong pipeline deploy tự động.

### Jobs worker

```bash
npm run test:jobs
```

Jobs cleanup is isolated and fails closed unless `JOBS_ENABLED=true` is set explicitly.
The hourly scheduled pass (`17 * * * *`) also purges expired auth records in indexed bounded batches:
expired sessions, revoked sessions, expired OAuth states, consumed OAuth states, and expired OAuth admission buckets
older than the retention window. Each predicate drains at most 10 × 500 rows or 5 seconds;
remaining backlog makes the run fail so monitoring can alert.

## Production Configuration

### Web runtime

`wrangler.sveltekit.jsonc` hiện khai báo:

- SvelteKit Worker `quangtu-web`
- build output `dist-sveltekit/_worker.js`
- production bucket `quangtu`
- `MIGRATION_SEAL_REQUIRED=true` cho production

### D1 migrations và backup gate

Trước migration, cả hai Worker phải qua [release preflight](../scripts/deploy/release-preflight.js)
và có full D1 export được [backup verifier](../scripts/deploy/backup-production-d1.js)
chấp nhận. [Migration wrapper](../scripts/deploy/migrate-production.js) là owner của
approval, target và backup gate cho CLI/CI; migration seal không thay thế backup.
Export thành công nhưng replay/integrity/schema verification lỗi vẫn chưa phải
backup đã verify và không được dùng để tiếp tục migration.

Backup local nằm trong thư mục riêng dưới `.artifacts/backups/`; giữ cả
`database.sql` và `metadata.json` (target, checksum và vị trí file) với quyền truy
cập hạn chế. Release record phải lưu đúng directory hoặc CI run/artifact ID để
operator tìm lại bản export. Không đưa SQL, raw Wrangler output hoặc presigned
export URL vào git, log công khai hay R2 media public; dùng wrapper để tránh lộ
provider output. Giữ nguyên raw export khi verification lỗi để điều tra riêng tư.

[Workflow production](../.github/workflows/deploy-cloudflare-worker.yml) yêu cầu
repository private và upload backup thành công trước apply; repository public
phải dừng, không được bỏ guard để phát hành artifact chứa dữ liệu. Artifact có
thời hạn lưu theo workflow, không phải kho phục hồi vĩnh viễn. Operator cần giữ
bản sao private được phê duyệt trước khi artifact hết hạn hoặc runner/local disk
bị dọn. Khi cần phục hồi, lấy đúng artifact/directory trong release record, kiểm
tra target và checksum; dùng `orderD1ExportForRestore` trong
[backup owner](../scripts/deploy/backup-production-d1.js) cho working copy khi
rehearsal, vì export D1 có thể đặt INSTEAD OF trigger trước view mà nó cần.
Giữ raw export nguyên vẹn, không sửa thứ tự trực tiếp trên bản backup.
Rehearsal trên D1 riêng trước một quyết định restore
production có phê duyệt. Repo chưa cung cấp restore tự động hoặc bảo đảm phục hồi
production; kiểm tra SQLite của export không chứng minh rollback end-to-end và
không sao lưu các byte R2.

`migrations/0017-user-activity-foundations.sql` đến
`migrations/0021-facebook-import-scan-continuation.sql` là một durable rollout boundary
cho reading/practice activity, audio library, Facebook auth/import và practice
community. Migration `0021` phải được áp trước code mới vì runtime yêu cầu
`facebook-import-v1` schema 21 và các cột checkpoint để tiếp tục quét nhiều trang.
Không bật code path phụ thuộc các schema này trên một D1 chưa được backup và migrate
qua approval guard trong `package.json`.

Migration [0022](../migrations/0022-comment-replies-and-album-plays.sql) phải áp trước
code trả lời bình luận và lượt phát album. Migration chỉ thêm cột/bảng/index, không
suy đoán tác giả bình luận cũ hay lượt nghe lịch sử. Khi rollback code, giữ schema
và dữ liệu mới; không drop bảng hay restore toàn DB làm mất các ghi nhận sau deploy.

Migration [0023](../migrations/0023-track-play-events.sql) bổ sung biên nhận lượt phát
từng bài, phải áp sau backup/archival và trước code đếm lượt mới. Giữ nguyên tổng
album và bảng chống lặp cũ; không reset số liệu. Client PWA cũ cần cập nhật để gửi
mã lượt phát và URL bài theo [API contract](./api-contract.md#resource-api).

### Admin dashboard analytics

`migrations/0012-auth-retention-indexes.sql` và
`migrations/0013-admin-dashboard-analytics.sql` phải được áp dụng trước khi bật
dashboard `/admin` trong production. `0013` thêm `visitor_daily_presence` và các cột
`active_visitors` bổ sung mà `GET /api/admin/dashboard` cần để trả traffic và online
visitor aggregates.

`migrations/0014-admin-analytics-pageviews.sql` phải đi kèm cùng batch khi bật
`/admin/analytics` trong production. Migration này thêm `analytics_pageviews`, là
nguồn dữ liệu cho analytics route; nếu nó chưa được áp dụng, analytics writes degrade
về empty state thay vì tạo số giả. `/admin/community` dùng `active_visitors` và dữ
liệu tu tập hiện có, nên không phụ thuộc riêng vào bảng pageview mới.

`migrations/0015-remove-legacy-password-accounts.sql` phải có trong production
check hiện tại. `0012` bổ sung auth-retention indexes và OAuth admission bucket,
`0013`–`0014` là analytics prerequisites, còn `0015` loại bỏ legacy
username/password accounts.

Jobs cleanup is part of this contract: inactive `active_visitors` rows target 24-hour
retention, `visitor_daily_presence` rows target 400 days, and `analytics_pageviews`
rows target 400 days. Mỗi run drain tối đa 10 × 500 analytics rows; `hasMore=true`
làm run fail để monitoring cảnh báo backlog. Keep the jobs worker enabled after
rollout so analytics identifiers cannot accumulate silently.

### Jobs runtime

`wrangler.jobs.jsonc` hiện khai báo:

- scheduled worker `quangtu-jobs`
- cron cleanup hourly at `17 * * * *`
- `JOBS_ENABLED=true` trong production, với kill switch để dừng cleanup khi cần
- production bindings `quangtu-db` và `quangtu`

## Deploy Commands

| Command | Ghi chú |
|---|---|
| `npm run verify:release-preflight` | Kiểm tra read-only cấu hình/target và tên secret của cả hai Worker |
| `npm run backup:production` | Preflight rồi export/verify full D1 vào storage local private; không migrate |
| `CLOUDFLARE_PRODUCTION_APPROVED=yes npm run migrate:production` | Approval, preflight cả hai Worker, backup đã verify rồi mới apply |
| `CLOUDFLARE_PRODUCTION_APPROVED=yes npm run deploy:production` | Áp dụng migrations, build và deploy SvelteKit Worker `quangtu-web` |
| `CLOUDFLARE_PRODUCTION_APPROVED=yes npm run deploy:jobs:production` | Áp dụng migrations rồi deploy scheduled Worker `quangtu-jobs` |
| `npm run verify:production` | Verify production health, OAuth, presence, download gate, manifest và PWA |

Các lệnh deploy web/jobs giữ ownership check rồi đi qua migration wrapper trước
khi thay đổi Worker. Lấy command hiện hành từ [package.json](../package.json);
không thay wrapper bằng lệnh Wrangler apply trực tiếp để bỏ approval, readiness
hoặc backup gate. Readiness kiểm tra tên secret, không chứng minh giá trị secret
hợp lệ, quyền Meta hay khả năng restore.

`main` được GitHub Actions kiểm tra bằng `test:core` trước khi đi qua các gate an
toàn và deploy web/jobs production. Staging workflow đã xóa sau cutover.

## GitHub Actions

Workflow `Deploy SvelteKit Production` chạy trên Node.js 24 LTS và dùng
`cloudflare/wrangler-action@v4`. Workflow cache `node_modules` theo
`package-lock.json`, cài Chromium cho component tests của editor rồi chạy core gate; không chạy E2E hoặc E2E shard tự động.
Sau ownership check, workflow
kiểm tra cả hai Worker, export/verify và lưu backup trong artifact private, rồi
mới migrate và deploy web/jobs. Backup, verification hoặc archival failure phải
dừng trước migration. [Workflow](../.github/workflows/deploy-cloudflare-worker.yml)
sở hữu ordering, retention và artifact outputs; verify URL/ownership chạy sau deploy.
Không workflow nào tái tạo staging.

## Secrets and Config

### Google Sign-In cho bản iOS

Trước khi build bản phát hành iOS trên Mac, phải truyền `VITE_GOOGLE_IOS_CLIENT_ID`
bằng OAuth client ID loại **iOS** đúng bundle của ứng dụng. `build:mobile` dùng cùng
giá trị cho mã client và URL Scheme đảo ngược trong `Info.plist`; không dùng Web
client ID thay thế. Các workflow iOS lấy giá trị từ repository variable
`GOOGLE_IOS_CLIENT_ID`. Build iOS trên CI dừng ngay nếu thiếu hoặc sai định dạng;
sync local thiếu biến chỉ cảnh báo và không xác minh được Google Sign-In iOS.
Giữ allowlist `GOOGLE_NATIVE_CLIENT_IDS` trên backend tương thích với token được
cấp; biến build không tự thay cấu hình backend hoặc xác minh đăng nhập thiết bị thật.

`wrangler.sveltekit.jsonc` là machine owner cho phân loại này:

| Giá trị | Local thường | `production-remote` | Production |
|---|---|---|---|
| `SESSION_SECRET`, `OAUTH_STATE_SECRET`, `RATE_LIMIT_SALT` | Có mặc định chỉ dành cho local | Có mặc định chỉ dành cho local | Bắt buộc là Cloudflare secrets riêng |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Chỉ cần khi kiểm tra Google login | Chỉ cần khi kiểm tra Google login | Bắt buộc |
| `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON` | Chỉ cần khi kiểm tra Drive scan/playback | Chỉ cần khi kiểm tra Drive scan/playback | Bắt buộc |
| `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET` | Chỉ cần khi kiểm tra Facebook login | Chỉ cần khi kiểm tra Facebook login | Cần để bật Facebook login/linking; importer bật cũng bắt buộc |
| `FACEBOOK_TOKEN_ENCRYPTION_KEY` | Chỉ cần khi kiểm tra import connector | Chỉ cần khi kiểm tra import connector | Bắt buộc khi importer bật, không phải điều kiện cho login |

Không thêm secret vào git. Yêu cầu production nền tảng thuộc manifests và
[release preflight](../scripts/deploy/release-preflight.js); local defaults không
được dùng thay production secrets. Mỗi Worker bật `FACEBOOK_IMPORT_ENABLED=true`
phải có đủ ba Facebook secrets cùng Graph/key-version config hợp lệ. Khi import
tắt, thiếu credentials Facebook không chặn deploy phần còn lại, nhưng không có
nghĩa Facebook Login đã sẵn sàng. Không điền secret giả để qua gate.

Production vars không bí mật cũng do `env.production.vars` trong cùng config sở
hữu, gồm các origin/media/migration/presence/Facebook flags và Drive root folder. Jobs
vars nằm trong `wrangler.jobs.jsonc`; không copy chúng sang một danh sách cấu hình
khác.

`PRACTICE_COMMUNITY_ENABLED` là kill switch riêng cho bảng xếp hạng, chiến dịch và
practice presence công khai. Biến này fail closed: chỉ giá trị `true` mới bật bề mặt
cộng đồng. Có thể đặt `false` khi xử lý sự cố dữ liệu nhạy cảm mà không tắt tiến độ
riêng tư, quyền xóa dữ liệu hoặc ghi nhận phiên tu tập tự động.

## Facebook Login Và Import

- Login/linking đi qua Facebook OAuth; connector nhập bài là capability admin riêng.
  Connector cần `user_posts`, và permission này phải có Advanced Access/App Review
  phù hợp trước khi rollout. Thiếu provider approval không được xử lý bằng scraping.
- `FACEBOOK_IMPORT_ENABLED` phải giữ `false` trong web và jobs manifests cho tới khi
  migration/backup, app review, secrets, callback và data-deletion endpoints đã được
  verify. Bật/tắt phải là thay đổi explicit ở cả runtime cần chạy import; login không
  phụ thuộc flag này.
- Access token connector chỉ được lưu encrypted server-side. Secret/key-version
  contract thuộc `src/lib/server/integrations/facebook-token-crypto.ts` và các Wrangler
  manifests; không in token/plaintext trong log, docs hoặc browser payload.
- Chỉ `src/lib/server/integrations/facebook-graph.ts` được gọi provider API; scheduled
  reconciliation thuộc `src/jobs/index.ts`, còn manual operations thuộc
  `src/routes/admin/settings/`,
  `src/lib/components/admin/settings/FacebookImportSettings.svelte` và
  `src/lib/server/services/facebook-integration.ts`.

Executable route boundary và focused verification nằm ở
`src/lib/server/http/api-handler.ts`, `tests/auth/facebook-auth.test.js`,
`tests/server/facebook-integration.test.js` và `src/jobs/index.test.ts`. Lấy command
hiện hành từ `package.json`; chỉ chạy E2E Facebook khi cần chứng minh browser journey.

## Google Drive Pháp Thoại

Khi quét, thư mục dạng `Tên album - Tên tác giả` tự điền phần sau dấu phân cách cuối vào **Giảng sư / tác giả**. Hỗ trợ dấu `-`, `–`, `—` có khoảng trắng hai bên. Tiêu đề album giữ nguyên tên thư mục. Album đã nhập nhưng còn trống tác giả được bổ sung ở lần quét áp dụng tiếp theo, kể cả file không đổi; tác giả có sẵn không bị ghi đè. Xem trước chỉ báo thay đổi, không ghi dữ liệu. Thư mục không đúng mẫu được để trống tác giả.

1. Bật Google Drive API trong project chứa Service Account.
2. Tạo Service Account, tải JSON key vào `.migration-work/secrets/google-drive-service-account.json`.
3. Share root folder cho `client_email` với quyền Viewer.
4. Ghi secret production vào Cloudflare mà không in nội dung key:

```bash
npx wrangler secret put GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON --config wrangler.sveltekit.jsonc --env production \
  < .migration-work/secrets/google-drive-service-account.json
```

5. Áp D1 migration qua approval guard của repository trước khi deploy production:

```bash
CLOUDFLARE_PRODUCTION_APPROVED=yes npm run migrate:production
```

   Nếu deploy kèm admin dashboard và admin overview routes, batch này phải bao gồm ít
   nhất `0012`, `0013`, `0014` và `0015`.

## Verification Checklist

1. Run `npm run test:core`.
2. Run focused browser E2E when needed for a changed journey or a reported bug; it is not a mandatory deploy gate.
3. Run `npm run verify:production` after deploy.
4. Confirm `quangtu-web`, `quangtu-jobs` and active version bindings are correct.
5. Confirm auth, presence, download, admin and media workflows listed above; nếu
   Facebook import vẫn disabled, verify rõ trạng thái disabled thay vì bật tạm.

`npm test` is an alias for `npm run test:core`; it runs check, build, migration,
unit, integration, deployment, PWA, jobs and shared Worker-module suites without
browser E2E.

## Rollback And Cache Version

- SvelteKit build artifacts live under `dist-sveltekit/`; web and jobs Worker configs are independent.
- Repository không còn build/deploy legacy runtime. Production rollback dựa vào
  Cloudflare version history và D1/R2 backups theo quy trình vận hành ngoài repo.
- If browser cache gets sticky, use the update banner flow or clear site data before re-verifying.
- PWA update flow is user-controlled; do not treat a waiting worker as a forced reload.

## Notes

- Mục “Tham gia tu tập” đã rollout production ngày 09/11/2026 sau phê duyệt, backup và migration `0044`; xem [nhật ký rollout](session-logs/2026-11-09_12-34-05_participation-production-rollout.txt). Bản dựng riêng nằm trong `.artifacts/participation-release-20261109`, giữ nguyên request/auth guards, secret và bindings đang chạy. **Không deploy toàn bộ checkout mobile lên shared web bằng cấu hình hiện tại:** cấu hình mobile chưa khai báo đầy đủ các guard production. Lần triển khai sau phải đối chiếu live version/bindings và giữ các owner bảo vệ hiện hành. Khi dựng snapshot trên Windows, materialize `static/manifest.json` và `static/assets` từ nguồn thật, không đưa Gitlink dạng văn bản vào bản chạy.
- Không tự backfill toàn bộ khi nâng schema. `node scripts/practice-participation-backfill-local.mjs --persist-to <thư mục D1 local đang tồn tại bên trong checkout> [--after <cursor>]` chỉ chạy local, mặc định tối đa 20 phiên/lô, có cursor và meta chi phí; lặp đến `examined=0`, replay không lùi dữ liệu mới hơn. Đợt production được duyệt dùng lô 200 qua operator riêng để giảm roundtrip; CLI local không hỗ trợ remote. Các lần migration/deploy/backfill production tiếp theo vẫn cần guard và phê duyệt theo quy trình. Hoàn tác code giữ schema additive và dữ liệu gốc; không tự restore toàn DB hoặc drop dữ liệu người dùng.

- Không còn Vercel trong quy trình chuẩn.
- `supabase/` và `supabase/storage/` chỉ là historical snapshot input và phải được giữ ngoài runtime/build output.
- Staging resources are retired; any future rehearsal must provision isolated resources explicitly.

## Lịch Ăn Chay Thanh Tịnh

Worker riêng `quangtu-vegan-week` dùng `wrangler.vegan-week.jsonc`. Tác vụ chạy
lúc 15:00 giờ Việt Nam mỗi ngày và kiểm tra lại lúc 16:00, 17:00 Chủ nhật.
Worker lấy 100 công thức từ danh mục biên tập, chọn ba món mỗi ngày trong bảy
ngày và ghi lịch tuần tiếp theo vào `vegan/weeks/v1/YYYY-MM-DD.json` trong R2
`quangtu`. Khóa đầu tiên là tuần 23/11/2026. Lịch đã tồn tại được giữ nguyên
khi tác vụ chạy lại. Worker không có binding D1 hoặc route HTTP.

Theo dõi sự kiện `vegan-week` trong Workers Logs. Kết quả `published` là lần
tạo mới và `exists` là lịch đã có sẵn. Kiểm tra tệp trên
`https://media.quangtu.vn/vegan/weeks/v1/YYYY-MM-DD.json` nếu tác vụ báo lỗi.
Khi thay danh mục công thức, triển khai lại đúng Worker này theo cấu hình riêng.
App tiếp tục dùng gói đã tải và giữ tối đa ba tuần trong bộ nhớ cục bộ.
