---
phase: 8
title: "PWA, storage migration and browser compatibility"
status: completed_locally
priority: P1
dependencies: [5, 6, 7]
---

# Phase 8: PWA, storage migration and browser compatibility

## Overview

Port service worker, install/update flow và toàn bộ browser compatibility; chứng minh v37/legacy controller nâng cấp sang hashed SvelteKit assets không mất state/offline audio.

## Requirements

- SvelteKit `src/service-worker.ts` dùng `$service-worker` build/files/prerendered/version.
- `/api/*`, `/auth/*`, `/oauth/*`, private/no-store/set-cookie/opaque luôn network-only/uncached.
- Documents network-first; hashed assets cache-safe; offline fallback cho routes đã duyệt.
- Giữ exact browser keys/IDB hoặc migration idempotent có rollback; register từ root layout.
- Legacy API compatibility retirement is telemetry/version based, not a fixed calendar cache window; disconnected v37 clients remain supported through rollback/support horizon.
- Prepare a rollback-compatible legacy artifact whose SW install is atomic and only deletes legacy-owned caches; current v37 SW is not accepted unchanged as rollback artifact.

## Architecture

SW mới có cache namespace/version độc lập, activate xóa cache app cũ sau khi bundle mới precache thành công, `skipWaiting`/`clients.claim` và reload đúng một lần. IDB audio nằm ngoài CacheStorage và tuyệt đối không bị xóa.

## File Inventory

| Action | Path | Purpose / test impact |
|---|---|---|
| Create | `src/service-worker.ts`, `src/lib/browser/pwa-registration.ts` | cache/update lifecycle |
| Create | `src/lib/browser/storage-contract.ts` | typed exact-key access/migrations |
| Modify | `manifest.json`, Svelte root layout | new shell registration/start URL compatibility |
| Create | `tests/pwa/{upgrade,cache-policy,offline}.test.ts` | v31/v37/new transitions |
| Create | `tests/e2e/browser-compatibility.spec.ts` | old state across upgrade |
| Preserve | `tests/build/fixtures/legacy-service-worker-v31.js`, v37 fixture | upgrade oracle |
| Create | `tests/pwa/rollback-compatible-legacy-artifact.test.ts` | new→rollback failure injection |
| Delete later | old `service-worker.js`, register script, physical v37 aliases | Phase 10 only |

## Function / Interface Checklist

- [ ] Install failure cannot activate an incomplete shell.
- [ ] API/auth responses never enter CacheStorage under any fallback.
- [ ] `controllerchange`/activation causes at most one reload per version.
- [ ] All routes can register SW on first visit, fixing known non-index gap.
- [ ] Storage access is SSR-safe and preserves falsy/invalid/old values deliberately.
- [ ] IDB v1 tracks/albums/keyPaths remain byte-compatible.
- [ ] Rollback Worker can coexist with new SW and recover through versioned shell policy.
- [ ] Legacy API removal requires telemetry showing old client extinction plus explicit support decision.

## Dependency Map

Completed feature assets/routes 5–7 → generated SW manifest → Phase 9 staging → Phase 10 cutover. Phase 8 cannot finalize before route graph stabilizes.

## Implementation Steps

1. Write executable v31/v37 controlling-page upgrade tests before SW implementation.
2. Centralize exact storage/IDB access and run every legacy fixture through new UI.
3. Implement network/cache policy, atomic install, activation cleanup and update UX.
4. Build rollback-compatible legacy SW artifact; test fresh install, v37→new, new→rollback and injected precache failure.
5. Test iOS/Android/Desktop limitations, standalone display and notifications.
6. Record cache version/asset manifest and emergency unregister/recovery runbook.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | v31/v37 controls open app then deploy new | new hashed bundle loads |
| Critical | offline API/auth request | not served stale/cached |
| Critical | old IDB/local/session storage | no loss/shape drift |
| High | failed precache mid-install | old working controller remains |
| High | rollback to old Worker | usable shell, recovery documented |
| Medium | direct first visit non-index route | SW registers and offline works |

## Todo

- [ ] Legacy upgrade fixtures pass.
- [ ] Cache policy and one-reload invariant pass.
- [ ] All browser storage fixtures pass.
- [ ] Offline/install/update/rollback tested on target browsers.

## Success Criteria

- No blank/stale shell in fresh, upgrade or rollback scenarios.
- API/auth remain network-only and private response-safe.
- Offline audio and user preferences survive untouched.

## Risk Assessment / Security

- A bad SW outlives server rollback; deploy/recovery procedure is release-critical.
- Never clear all origin storage; cache cleanup targets named caches only.
- Gate: service-worker unit simulation + Playwright offline/update + real installed PWA smoke.

## Next Steps

- Phase 9 deploys web/jobs to isolated staging with observability.
