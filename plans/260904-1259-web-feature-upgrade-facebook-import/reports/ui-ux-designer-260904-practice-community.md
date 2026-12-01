# Phase 8 practice progress, achievements and community UI

## Status

DONE_WITH_CONCERNS

## Delivered

- Added `/tien-do-tu-tap` with an explicit privacy split. Guests receive only the opt-in Top 10 and aggregate active campaigns plus login CTAs; the loader returns before it calls `/api/practice/progress`. Authenticated users receive the private, `no-store` progress dashboard.
- Added a timezone-labelled 365-day journal. Every day has a Vietnamese accessible label and a visible `✓` or `·`, so activity is not encoded by color alone. The dashboard shows current/longest streak, verified all-time count, sessions and duration.
- Added earned states for the four domain badges (7/21/100-day streak and 10,000 counts), selection through the server profile, and selected-badge decoration on the account avatar.
- Added independent ranking and live-presence opt-ins, both reflecting the server profile defaults. Ranking copy comes from `metric.description` and each row shows both accepted count and sessions; no UI ranking rule is hard-coded.
- Added campaign browse/join/leave states. Guest controls request login; authenticated controls use CSRF-protected membership endpoints and update the principal-specific `joined` state.
- Added `/admin/practice` for admin-only campaign create/edit/delete, explicit `includeDrafts=1` loading, status/date/metric fields, aggregate progress and member contribution inspection. Member identity is replaced with `Thành viên ẩn danh` whenever `identityVisible` is false.
- Added a 1200 × 630 PNG dedication-card renderer that uses the same-origin Tu Tập logo, validates the PNG signature before download and does not load cross-origin image data into the canvas.
- Extended the existing presence heartbeat from active meditation, rosary, model-chant and scripture screens; teardown clears the projection. The recommendation handler's full recommendation object and keyword/category behavior were preserved.
- Made the new surfaces discoverable from the account dialog, Tu Tập tracker and admin top bar. Removed the unscoped `tt_practice_logs_v1` summary from `SessionStatus`; private practice progress now comes only from the server-derived dashboard.

## Design decisions

The frontend-design workflow led to a restrained “nhật lịch tu tập” dashboard: existing cream/gold/brown tokens and Be Vietnam Pro typography, compact evidence-first metric panels, the 365-day grid as the distinctive visual, and utilitarian admin inventory rather than decorative cards everywhere. Spacing, radii and type use a small local token ladder; controls are at least 44 px, focus styles are visible, responsive layouts cover 390/760/820 px boundaries, and decorative movement is disabled under reduced motion.

## Privacy boundaries

- Guest SSR fetches only public leaderboard and campaign endpoints and returns `progress: null`, `user: null`.
- Protected Svelte Query keys include the authenticated user ID; logout/session downgrade removes protected cache and exits the surface.
- Public ranking renders only the public DTO and its server-provided metric/window explanation.
- Campaign member rows are available only on the admin route and honor `identityVisible` in presentation.
- The legacy local practice-log key is no longer read from the shared profile dialog.

## Validation

- Focused Vitest: 3 files, 23 tests passed. Coverage includes 365 accessible grid cells, non-color marks, server-described ranking with accepted counts and sessions, guest/auth campaign controls, CSRF mutation routes, admin draft/member routes, PNG signature bytes, routing privacy boundaries, presence wiring and removal of the legacy practice summary.
- `npm run check`: passed with 0 errors. The remaining 26 warnings all belong to pre-existing CKEditor dark-theme selectors in `ProfessionalRichTextEditor.svelte`; no Phase 8 file reports a diagnostic.
- `npm run build`: passed. Existing CKEditor selector and large-chunk warnings remain.
- Browser smoke check on the local D1 runtime: guest route returned HTTP 200 at 1440 × 1000 and 390 × 844; the public H1 and login CTA were visible, no private heatmap text was present, no horizontal overflow was detected and no browser console/page errors occurred. Desktop and mobile screenshots were inspected; the runtime was stopped afterward.
- Scoped `git diff --check`: passed for tracked Phase 8 integration files.

## Concerns

- Authenticated/private and admin screens were verified through typecheck, production build, SSR/component contracts and API-client tests, but not through a live OAuth browser session because the local environment has no safe authenticated fixture.
- The dedication card's only bitmap dependency is the bundled same-origin logo, so canvas export cannot be image-CORS-tainted. Its Be Vietnam Pro face is the already loaded application webfont with platform fallback; the repository currently has no locally bundled font file, so a fully offline exact-font guarantee remains unavailable.

Status: DONE_WITH_CONCERNS
Summary: Phase 8 UI now provides a guest-safe public community view, authenticated private progress/achievements, campaign membership/admin management, opt-in presence and verified PNG export with focused tests and a passing build.
Concerns/Blockers: Live authenticated visual verification needs an OAuth fixture; the repository has no local Be Vietnam Pro font asset, so dedication-card typography falls back safely when the app webfont is unavailable.
