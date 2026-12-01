---
status: passed
---

# Browser verification

## Environment

- In-app Browser against a disposable Wrangler/D1/R2 runtime at
  `http://localhost:8787`.
- All 18 local migrations applied and the canonical E2E fixture seeded.
- Desktop default viewport plus explicit 390 × 844 mobile verification; the
  viewport override was reset after testing.
- No production database, deployment, Meta account or durable user data was
  changed.

## Verified flows

- Homepage catalog, search surface, continue-reading entry and guest privacy
  boundaries.
- Pháp thoại catalog/filter controls, playback, seeking controls, recent state,
  authenticated favorites/listen-later persistence and uninterrupted playback
  through client-side navigation.
- Native guide search, result focus/hash navigation and expanded PDF/offline
  guidance.
- Tu tập recommendations, automatic-only tracker, meditation chooser, rosary
  options/counting and safe exit.
- PDF one/two-page responsive behavior, thumbnails, outline empty state, sepia,
  per-page TTS, annotations panel and an actual offline save/reclaim cycle.
- Private My Quotes and practice-progress boundaries for guests and authenticated
  users, including the 365-day heatmap, badges, dedication card and opt-in privacy
  controls.
- Admin books/editor, Pháp thoại speaker metadata, practice content, campaigns,
  community, members and the mobile admin drawer/table layout.
- Facebook settings retained the editable source
  `https://www.facebook.com/tranan.buhd`, review-first policy, disabled activation
  controls without secrets/permissions, and an empty import ledger. Saving the
  unchanged setting completed successfully through authenticated CSRF protection.

## Defect found and repaired

Authenticated navigation to `/tien-do-tu-tap` initially returned `500` because
both the root authenticated layout and the page loader attempted to set the same
`cache-control` header. The page-level duplicate was removed; the root layout
remains the single owner of `private, no-store`. A Playwright regression now opens
the authenticated dashboard and asserts a `200` response.

The repaired route was rechecked in Browser with its complete private dashboard,
and Browser console error logs were empty for every final route group. Same-origin
presence, player-sync and Facebook-settings writes returned `200` in the final
runtime log.

## Automated closeout

- `npm run test:core`: passed typecheck/build and all 858 tests.
- `npm run test:e2e`: 206 passed, 11 intentional skips, 0 failed.
- The Browser tab was closed, the viewport reset and all temporary runtime/cookie
  bridge processes stopped.

## Full regression revalidation

The current worktree was revalidated from a fresh disposable D1/R2 runtime after
the implementation closeout:

- `npm run test:core` passed again: typecheck reported 0 errors, the production
  build completed, and all 858 migration/parity/unit/auth/API/server/PWA/jobs/
  deployment/worker tests passed.
- `npm run test:e2e` passed again: 206 passed, 11 intentional cross-matrix skips,
  and 0 failed across desktop/mobile plus light/dark projects.
- The in-app Browser then exercised homepage search, persistent Pháp thoại
  playback, favorites/listen-later, native guide search and hash focus, guided
  meditation, rosary counting and safe exit, private practice progress, My
  Quotes, PDF spread/TTS/offline save, continue-reading persistence, every admin
  route, the Facebook settings save path, the speaker/author editor field, and
  the 390 × 844 admin drawer/table layout.
- The Browser console contained no errors at the final checkpoint. Same-origin
  runtime writes for presence, player sync, practice sessions, reading progress,
  article views, and Facebook settings returned successful responses.
- One intentionally discarded `127.0.0.1` probe produced origin-policy `403`
  responses because the disposable runtime declares `APP_ORIGIN` as
  `http://localhost:8787`; the canonical same-origin run immediately before and
  after it returned `200`/`201`. A reading-progress `409` was the designed causal
  conflict/rebase path and is covered by its unit regression test; it did not
  surface as a UI or console failure.
- The temporary Browser tabs were closed, the viewport override reset, and the
  disposable runtime shut down cleanly.
