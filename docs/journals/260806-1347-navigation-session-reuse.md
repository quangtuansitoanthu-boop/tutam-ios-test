---
title: Navigation session reuse
date: 2026-08-06
scope: sveltekit-navigation
status: completed
---

# Navigation Session Reuse

## Context

Primary client navigation felt server-bound even though article, audio and practice catalogs already loaded through CSR.

## What Happened

- Root `+layout.server.ts` read `url.pathname`, making SvelteKit treat pathname as a server-load dependency.
- The same load called `/api/session`, duplicating session work already completed by `hooks.server.ts`.
- Navigation therefore waited for root route data before swapping the page shell.

## Decision

- Serialize `publicSession(locals.session)` directly in the root server load.
- Derive active navigation state from `page.url.pathname` in the root Svelte layout.
- Keep the HttpOnly cookie, server-side RBAC and CSRF model unchanged.
- Hydrate a per-layout Svelte session store from the trusted server value and reuse it across client navigation.
- Refresh the store through CSR `/api/session` only after login/logout, known expiry or a protected API `401`.
- Keep credentials out of `localStorage`; only non-sensitive preferences and activity state remain there.

## Verification

- Unit/component tests passed: 213/213; auth passed 24/24; API passed 18/18.
- Svelte check reported 0 errors and 0 warnings.
- Production build completed.
- Playwright confirmed homepage → Tu Tập and homepage → Pháp Thoại navigation issued no `__data.json` request while updating the route-specific shell.
- Session-store regression tests confirm hydrated navigation performs no session fetch and `401` triggers one CSR refresh.
- The 194-case E2E release suite passed in two shards (104/104 and 90/90) to avoid a long-running Wrangler 4.115 local-runtime crash.
- Production verification passed for health, auth, download gate, presence, manifest and PWA.
- A direct production smoke test confirmed primary navigation reuses the hydrated session without calling `/api/session`.

## Deployment

- Production Worker: `quangtu-web`
- Version: `a60cecc1-537a-4a90-a647-3995a26f0038`
- URL: `https://quangtu.vn`
- Jobs Worker remained unchanged; steady-state ownership verification passed before deployment.

## Next

- Measure production after deployment before adding route chunk preload or public catalog caching.

## Unresolved Questions

- None.
