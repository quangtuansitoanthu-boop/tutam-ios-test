# Codebase Summary

Tài liệu này là bản đồ entry point và ownership. Chi tiết hành vi thuộc về source,
tests và manifests được liên kết bên dưới.

## Runtime Boundaries

| Path | Ownership |
|---|---|
| `package.json` | npm command surface và dependency versions |
| `wrangler.sveltekit.jsonc` | local/remote/production web bindings, vars và required production secrets |
| `wrangler.jobs.jsonc` | scheduled cleanup Worker, bindings và kill switch |
| `src/routes/` | SvelteKit pages, layouts, redirects và HTTP route handlers |
| `src/lib/server/` | auth, HTTP, repositories, integrations và application services |
| `src/worker/` | JavaScript domain/API modules được server bridge và Worker-focused tests tái sử dụng; không phải runtime entry độc lập |
| `src/jobs/` | scheduled cleanup entry và tests |
| `src/service-worker.ts` | PWA cache/update runtime; `/service-worker.js` được sinh bởi build |

Web production chỉ có SvelteKit. Jobs được tách để cleanup có lifecycle và kill
switch riêng. Recovery production dựa vào Cloudflare version history và D1/R2
backups; repository không còn legacy rollback runtime.

## UI And Authoring

| Path | Ownership |
|---|---|
| `src/routes/+layout.svelte` và `src/lib/components/layout/` | shared shell, session hydration, PWA và presence bootstrap |
| `src/lib/styles/` | design tokens và styles theo domain |
| [`src/lib/components/admin/editor/ProfessionalRichTextEditor.svelte`](../src/lib/components/admin/editor/ProfessionalRichTextEditor.svelte) | shared CKEditor, synchronous serialized authoring state và derived preview |
| [`src/lib/browser/modal-dialog.ts`](../src/lib/browser/modal-dialog.ts) | native modality, keyboard/scroll lifecycle và focus handoff cho chooser, meditation và quote editor |
| `src/lib/components/admin/articles/ArticleContentEditor.svelte` | shared rich-text article authoring surface |
| `src/lib/components/admin/articles/article-content-editor.ts` | editor input normalization, image markup và safe-link policy |
| `src/lib/components/admin/books/ChapterComposer.svelte` | full-screen WYSIWYG chapter authoring surface |
| `src/lib/components/admin/books/chapter-content-editor.ts` | mixed-format chapter input, sanitized HTML output và image insertion boundary |
| `src/lib/components/reader/content-renderer.ts` | shared legacy/custom-markup and HTML reader compatibility boundary |
| `src/lib/browser/offline-pdf-database.ts` + `pdf-offline-downloads.ts` | principal-scoped PDF offline storage/download lifecycle |
| [`src/lib/browser/offline-pdf-library.ts`](../src/lib/browser/offline-pdf-library.ts) + [`src/routes/+page.svelte`](../src/routes/+page.svelte) | verified downloaded-PDF metadata fallback và read-only homepage boundary |
| `src/lib/stores/audio-player.svelte.ts` + `src/lib/browser/audio-player-controller.ts` | root-owned persistent audio player lifecycle |
| `src/lib/browser/native-talk-audio.ts` + `android/.../audio/DharmaPlaybackService.java` | Android Media3 owns the full background playlist; explicit Play all starts one pass, repeat/sleep retain their own rules. Verification: `plans/2026-10-23-audio-continuity/verification.md` |
| `src/lib/browser/audio-sync.ts` | local/cloud audio playback and library convergence |
| `src/lib/components/reader/` + `src/routes/trich-dan-cua-toi/` | reading progress, PDF/text annotations and saved-quote UI |
| `src/routes/phap-thoai/` + `src/lib/components/audio/` | persistent player, audio library and offline controls |
| `src/routes/tien-do-tu-tap/` + `src/lib/components/practice/community/` | private progress, public opt-in leaderboard and campaigns UI |
| `src/routes/tu-tap/chep-kinh/`, `src/lib/browser/scripture-copying-*`, `src/lib/server/services/scripture-copying.ts` | chép kinh: tự lưu local, chỉ ghi D1 khi bấm lưu và đã đăng nhập; không autosync |
| `src/routes/admin/practice/` + `src/lib/components/admin/practice/` | admin campaign management |
| `src/routes/admin/settings/` + `src/lib/components/admin/settings/FacebookImportSettings.svelte` | Facebook connector/settings UI |
| `src/lib/domain/content-sanitizer.ts` | TypeScript HTML storage boundary |
| `src/worker/domain/content.js` | JavaScript mirror used by shared Worker-side contracts |
| `src/lib/components/admin/articles/ArticleAdminModal.svelte` | shared article create/edit modal used by public and admin flows |

Editor behavior is covered by the adjacent unit/component contracts and the
authoring cases under `tests/e2e/`. Add behavior to these owners instead of
creating another editor stack.

## Data And API

| Path | Ownership |
|---|---|
| `migrations/` | D1 schema and migration history |
| `src/routes/api/[...path]/+server.ts` | same-origin API bridge |
| `src/lib/server/http/api-handler.ts` | allowlisted API dispatch and security gates |
| [`src/lib/server/repositories/sync-repository.ts`](../src/lib/server/repositories/sync-repository.ts) | normalized saved-audio membership/deletion authority for compatible sync reads |
| `src/lib/domain/reading/` + reading browser/service/repository modules | progress and annotation contracts |
| `src/lib/domain/practice/` + practice browser/service/repository modules | automatic sessions, verification, progress, achievements and campaigns |
| `src/lib/server/auth/facebook-oauth.ts` | Facebook login, explicit linking and connector consent |
| `src/lib/server/integrations/facebook-graph.ts` + `facebook-token-crypto.ts` | official Graph API and encrypted server-side token boundary |
| `src/lib/server/services/facebook-integration.ts` + `src/jobs/index.ts` | admin/manual and scheduled Facebook reconciliation |
| `docs/api-contract.md` | business/security rules that callers must preserve |
| `docs/migration-source-boundary.md` | protected historical migration-source constraint |
| `assets/` and `static/` | checked-in public assets; `static/assets` and `static/manifest.json` point to canonical root assets |

Provider APIs must not be called directly from browser code. D1, R2, OAuth, Drive
and Facebook Graph access stay behind the same-origin server boundary; Facebook
scraping is not an integration path.

## Compatibility Boundaries

| Path | Purpose |
|---|---|
| `src/routes/[legacy=legacyPage]/+server.ts` | permanent, query-preserving redirects from historical `.html` URLs to canonical SvelteKit routes |
| `src/lib/contracts/legacy-compatibility.ts` | storage/layout/PWA upgrade contracts still required by existing clients |
| `src/lib/browser/storage-contract.ts` | stable browser storage keys and upgrade handling |

Compatibility code protects old links and installed clients; it must not be used
to reintroduce a second web runtime.

## Verification And Delivery

| Path | Ownership |
|---|---|
| `tests/` | unit, integration, deployment, PWA, Worker and browser contracts |
| `.github/workflows/deploy-cloudflare-worker.yml` | release ordering and CI gates |
| `scripts/dev/` | local runtime orchestration |
| `scripts/deploy/` | approval, ownership, promotion and production verification helpers |
| `docs/deployment-guide.md` | operator decisions and safe local/production workflow |

Use the scripts declared in `package.json` rather than copying their command bodies
or test inventory into new documentation. Select the lowest reliable focused suite
for changed behavior; `package.json` owns the broader core and release gates.

## Documentation Route

- Product intent and constraints: `docs/project-overview-pdr.md`
- Architecture and module boundaries: `docs/system-architecture.md`
- Engineering rules: `docs/code-standards.md`
- UI and authoring decisions: `docs/design-guidelines.md`
- API/security contract: `docs/api-contract.md`
- Operations: `docs/deployment-guide.md`
- Stateful priorities and evidence: `docs/project-roadmap.md`, `plans/`,
  `plans/reports/` and `docs/journals/`
