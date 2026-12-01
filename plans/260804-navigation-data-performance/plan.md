---
title: Navigation data performance
status: completed
priority: P1
effort: medium
branch: main
tags: [sveltekit, csr, performance]
created: 2026-08-04
completed: 2026-08-06
---

# Navigation Data Performance

Status: CSR restoration completed on 2026-08-06

## Phases

1. Keep the root SSR session for secure role/CSRF hydration, but remove content/database fetching from page server loads.
2. Fetch complete homepage articles, Pháp Thoại albums/tracks, and Tu Tập catalog through same-origin APIs after client mount.
3. Make admin save/import/scan/delete refresh the affected CSR collection directly.
4. Add focused regression coverage, run SvelteKit checks/build/tests, then measure navigation and shell response behavior.

## Validation

- `npm run check:sveltekit` — passed, 0 errors and 0 warnings.
- Unit/component suites — passed, 213/213, including hydrated-store reuse and `401` refresh coverage.
- Parity/API/server/auth suites — passed, 77/77.
- Focused desktop E2E for homepage, Pháp Thoại and Tu Tập — passed, 30/30.
- `npm run build:sveltekit` — passed.
- Focused primary-navigation E2E — passed; no `__data.json` request for homepage → Tu Tập or homepage → Pháp Thoại.
- Focused admin-login/save E2E — passed with session already supplied by the in-memory store.

## Previous Outcome

- Root layout hydrates directly from `hooks.server.ts` session state, no longer calls nested `/api/session`, and no longer depends on the current URL.
- Root layout owns one in-memory Svelte session store. Login/logout, expiry and protected-request `401` responses refresh that store through the CSR `/api/session` endpoint; routine route navigation performs no session request.
- The shared shell reads `page.url.pathname` in the browser, so primary client navigation reuses root session data without requesting root `__data.json` again.
- The compact/lazy article and album payload experiment was reverted: SSR again sends full article content and full track lists.
- The global navigation progress bar and route-level guest SWR headers were removed.
- Reason: production measurements showed the follow-up detail calls added roughly 0.34–0.37 seconds after a user click, making navigation feel slower despite smaller initial payloads.

## Approved 2026-08-06 Direction

- Page HTML renders the existing visual shell without waiting for article/audio/catalog D1 queries.
- The browser fetches each route's complete collection once after mount, avoiding per-card follow-up latency.
- Session, RBAC and CSRF remain server-derived in the root layout; no client-trusted authorization is introduced.
- Static Hướng Dẫn stays unchanged.

## Acceptance Criteria

- Existing UI, URLs, roles, modal behavior and mutation APIs remain unchanged.
- Homepage, Pháp Thoại and Tu Tập page server loads do not query content data.
- Each page issues one complete client catalog load after mount and exposes loading/error/retry feedback.
- Opening an article/album after the collection load does not wait for a second detail request.
- Admin saves/scans/imports/deletes refresh only the affected CSR collection.
- `/api/session` is not repeated on page mount; SSR layout session remains the source of role and CSRF state.
- No authentication, admin or session token is persisted in `localStorage`.
- SvelteKit typecheck, build, and focused regression tests pass.

## Scope Boundary

- No database migration, auth redesign, deployment architecture change, or visual redesign.
- Public mutation/API contracts remain backward compatible.

## Files

- `src/routes/+layout.svelte`
- `src/routes/+page.svelte`
- `src/routes/phap-thoai/+page.svelte`
- `src/routes/tu-tap/+page.svelte`
- `src/lib/browser/content-catalogs.ts`
- route page server content loaders removed for homepage, Pháp Thoại and Tu Tập
- focused unit, component and E2E tests
