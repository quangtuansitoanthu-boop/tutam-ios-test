---
title: Legacy to SvelteKit parity scout
date: 2026-08-02
status: remediated-and-verified
scope: tutam-old versus SvelteKit rewrite
---

# Summary

Đợt scout ban đầu đã kiểm kê bốn trang legacy, mã trình duyệt, Worker/API, PWA, storage, IndexedDB, admin và test hiện có. Toàn bộ gap reachable được xác nhận trong báo cáo này sau đó đã được khắc phục và xác minh; các ngoại lệ kiến trúc được người dùng chấp nhận vẫn giữ nguyên.

Các ngoại lệ đã chấp nhận trước và không tính là gap:

- Sử dụng master layout thay cho header riêng từng trang.
- Không tạo dữ liệu audio mới từ Archive.org; Google Drive là nguồn quản trị mới, R2 là fallback.
- Raw streaming upload, CSRF, CAS/tombstone sync và các hardening bảo mật mới được giữ nguyên.
- Quản trị sách được chuyển sang `/admin/books` thay vì modal tại trang chủ.

# Method

- Legacy inventory: 145 files; `index.html`, `tu-tap.html`, `phap-thoai.html`, `huong-dan.html`, Worker, service worker, manifest, browser scripts and CSS.
- Rewrite inventory: routes, components, browser controllers, server services/repositories, PWA, contracts, migrations and all test suites.
- Reachability rule: chỉ tính là gap khi hành vi được gọi từ UI/route legacy hoặc là public API/storage contract; mã chết không được dùng làm oracle.
- Evidence split: UI/CSS, browser behavior, backend/API/PWA; kết quả được đối chiếu chéo với local source audit.

# Confirmed gaps

## P1 — correctness and compatibility

1. Rosary tap direction is wrong for the upward mode. A tap can decrement instead of incrementing at zero. Evidence: `src/lib/browser/gestures.ts:18-25`, `src/routes/tu-tap/+page.svelte:424-429`; legacy `tutam-old/tu-tap.html:4689-4723`.
2. Rosary sound preference is ignored; the tap sound is always requested. Evidence: `src/routes/tu-tap/+page.svelte:424-429`, `src/lib/browser/practice-audio.ts:108-116`.
3. Saving a zero rosary count creates a count of one instead of rejecting the action. Evidence: `src/routes/tu-tap/+page.svelte:414-420`; legacy `tutam-old/tu-tap.html:4515-4519`.
4. Normal reader bookmarks do not restore chapter and scroll position. Current code only restores the active bookmark boolean. Evidence: `src/lib/components/library/ReaderBoundary.svelte:29-34,71`; legacy `tutam-old/src/scripts/main-application.js:619-646,3703-3765`.
5. Automatic daily Thập Trai notification is not triggered. Current UI checks the date/permission but does not call the legacy once-per-day notification flow. Evidence: `src/lib/components/lunar/ThapTraiBanner.svelte:42-85`; legacy `tutam-old/src/scripts/lunar-calendar.js:496-497,544-588`.
6. User-controlled PWA update flow is absent. Current registration auto-reloads on `controllerchange`; it has no update banner, waiting-worker action, `registration.update()` or 30-minute polling. Evidence: `src/lib/browser/pwa-registration.ts:26-49`, `src/service-worker.ts:44-50`; legacy `tutam-old/src/scripts/register-service-worker.js:7-53`; contract `src/lib/contracts/legacy-compatibility.ts:82`.
7. Legacy `POST /api/data/luot_xem` no longer permits the anonymous same-origin view increment used by old clients. Evidence: `tutam-old/src/worker/router.js:107`; `src/lib/server/http/api-handler.ts:162,368`.
8. `/api/articles` and `/api/talks` no longer preserve legacy collection filters/upsert/status semantics. Evidence: `tutam-old/src/worker/router.js:306`, `tutam-old/src/worker/api/data.js:44`; current `src/lib/server/http/api-handler.ts:330-345`.
9. Practice MP3 files no longer become available offline after first use. Legacy cached fetched MP3 files; current SW neither precaches nor runtime-caches them. Evidence: `tutam-old/service-worker.js:29`; `src/lib/pwa/service-worker-policy.ts:13`, `src/service-worker.ts:66`; consumers `src/lib/browser/practice-audio.ts:2-4`.

## P2 — reachable feature parity

- Reader: missing tags, external-source action, dynamic document metadata and image lightbox. Evidence: legacy `tutam-old/src/scripts/main-application.js:161,543-551,658-667,881-940,3677-3683`; current `src/lib/components/library/article.ts:8-24`, `src/routes/+page.server.ts:5-27`, `src/lib/components/library/ReaderBoundary.svelte:92-116`.
- PDF: missing Ctrl/Meta-wheel zoom, pinch zoom, live transform and automatic white-margin crop. Evidence: legacy `tutam-old/src/scripts/main-application.js:5254-5325,5434-5531`; current button-only zoom `src/lib/components/reader/PdfCanvasReader.svelte:179-211`.
- Comments: missing avatar initials, relative timestamps and legacy success feedback; draggable/snap comment affordance is also absent. Evidence: legacy `tutam-old/src/scripts/main-application.js:2985-3163`; current `src/lib/components/comments/CommentsPanel.svelte:11-60`.
- Account: missing profile modal, avatar/email/activity statistics and explicit logout confirmation. Evidence: `tutam-old/index.html:1353-1400`, legacy logic `tutam-old/src/scripts/main-application.js:6370-6483`; current `src/lib/components/auth/SessionStatus.svelte:117-128`.
- Focus: login, reader and album dialogs do not fully trap Tab as the shared legacy auth dialog did. Evidence: `tutam-old/src/scripts/download-auth-ui.js:97-148`; current `src/lib/components/auth/SessionStatus.svelte:28-106` and full-screen dialogs.
- Tu Tập: missing start/reset/exit confirmation parity, selectable three-track meditation music, autoscroll speed and stop conditions, next-chapter preload, full FAB drag behavior, rosary inertia/bead animation and 108-count toast. The current forced practice-log exit also differs from legacy exit without implicit log creation.
- Pháp Thoại: missing global playback keyboard shortcuts; private/date/broken-art card states are incomplete; album dialog has no focus trap. `ngay_dang` fallback is not used when `created_at` is absent.
- Audio admin: Drive scan/CRUD is present, but non-Archive legacy capabilities such as drag reorder and artwork file/crop/position editing were reduced.
- Admin books: missing import paste/sample/preview/dropzone, full rich editor toolbar/preview, bulk inline-image workflow, cover positioning, several persisted fields (`link_ngoai`, `noi_bat`, `trang_thai`) and unsaved-change confirmation.
- Search tags: legacy used normalized substring matching while current selection uses exact equality.
- iOS PWA: missing standalone/status-bar meta tags from the legacy document.
- Drive scan: legacy 5xx `HttpInputError` codes can be collapsed to `internal_error` by the rewrite adapter.

## P3 — visual polish and proof gaps

- Counter pulse, practice FAB pulse and rosary bounce feedback are absent or reduced.
- Existing visual tests capture screenshots/geometry but do not compare golden images.
- Resume popup tests do not yet prove threshold boundaries, non-zero track index, pre-timeout visibility, neutral close/timer cleanup, active-album suppression or exact focus behavior.
- Real-device proof remains required for iOS PWA install/update, notifications, audio/offline behavior, PDF pinch and mobile fixed controls.

# Proved-present coverage

- Shared master shell, desktop/mobile navigation, dark mode, presence and footer.
- Home hero, search, category tabs, cards, lunar information, popular list, tags, quote and share actions.
- Reader modal, chapters/TOC, display controls, TTS, share, EPUB/PDF downloads, view counting, comments, related/popular content and PDF page bookmarks.
- Tu Tập catalog, tracker/history, practice session, counter, mõ, meditation audio controller, wake lock and rosary storage.
- Pháp Thoại catalog/search/sort/topics, album screen, mini-player, repeat/speed/seek/volume/timer, resume popup, Drive scan, offline IndexedDB, ZIP/single downloads and cloud sync.
- Google/legacy login, roles, nested login preservation, CSRF and strengthened upload/sync contracts.
- Core API, auth, server, PWA, jobs and deployment suites were green during scouting, but those suites do not cover all gaps above.

# Baseline test evidence

Fresh run on 2026-08-02:

- Parity: 12/12 passed.
- API: 10/10 passed.
- Server: 22/22 passed.
- PWA: 11/11 passed.
- Unit/component aggregate: 75/76 passed. The existing reader toolbar contract fails because `ReaderToolbar.svelte` still contains `toolbar-separator` while the accepted visual test requires the dividers to be removed (`tests/component/reader/reader-phase5.test.ts`). This is an additional current-state contradiction; the rewrite suite is not green before parity remediation starts.

# Remediation closure

| Area | Closure |
|---|---|
| Correctness and compatibility | Rosary direction/sound/zero-save, bookmark restore, Thập Trai trigger, legacy API adapters, Drive error propagation, practice-audio cache, iOS metadata and controlled PWA update restored. |
| Reader, PDF and comments | Tags/external actions, metadata, lightbox, chapter/offset bookmarks, PDF wheel/pinch/crop, comment presentation/FAB, related/popular lists and focus containment restored. |
| Tu Tập | Start/reset/exit confirmations, three-track chooser, autoscroll lifecycle, next preload, FAB gestures, rosary feedback and cleanup restored. |
| Pháp Thoại and account | Keyboard controls, card/date/art states, dialog focus, exact resume prompt lifecycle, account/profile/activity/logout and non-Archive audio admin workflows restored. |
| Admin books | Persisted fields, rich editor/preview, inline images, cover positioning, import workflow and unsaved-change guards restored. |
| Lifecycle and data integrity | Initial local-only cloud push, anonymous comment server IDs/timestamps, stale chapter/comment response guards and audio-controller cleanup covered by regressions. |
| Final review hardening | Async audio admin targets, teardown transfer aborts, offline SW upgrade shell, create/delete sync serialization, upload chapter identity and bulk talk policy lookup were fixed and regression-tested. |
| Visual and responsive proof | In-app Browser comparison covered production/local homepage, normal reader, PDF, nested login, Pháp Thoại and Tu Tập; E2E covers desktop 1440 and mobile 320/375/390/430 in light/dark. |

Final verification on 2026-08-02:

- `npm run test:rewrite`: exit 0.
- Rewrite suites: parity 13/13, unit/component 153/153, auth 20/20, API 14/14, server 22/22, PWA 15/15, jobs 7/7 and deployment 7/7.
- Browser E2E: 181/181.
- Legacy suites: build 19/19 and Worker 58/58.
- Total asserted tests in the final gate: 509 passed.
- No deployment or production cutover was performed.

# Recommendations

1. Keep the final regression gates mandatory for staging and production promotion.
2. Validate install/update/notification/audio behavior once on physical iOS hardware before cutover.
3. Keep `tutam-old/` as a read-only parity oracle until the SvelteKit cutover is accepted.
4. Treat deployment, migration rehearsal and production cutover as separate approved work.

# Unresolved questions

- None for reachable implementation parity. Physical-device QA and deployment remain separate release activities.
