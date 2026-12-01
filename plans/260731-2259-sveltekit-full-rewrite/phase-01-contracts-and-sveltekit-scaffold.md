---
phase: 1
title: "Contracts and SvelteKit scaffold"
status: completed
priority: P1
dependencies: []
---

# Phase 1: Contracts and SvelteKit scaffold

## Overview

Đóng băng contract hiện tại, tạo worktree rewrite và scaffold SvelteKit/Cloudflare mà không thay production path.

## Requirements

- Baseline build 19/19, Worker 57/57; ghi riêng 3 migration failures do snapshot protected vắng mặt.
- Pin Svelte 5, Kit 2, adapter-cloudflare, TypeScript, Vitest, Playwright trong lockfile.
- Hybrid SSR/prerender; browser globals chỉ trong `.browser.ts` hoặc `onMount`.
- Root `src/routes/+layout.svelte` is the master layout contract; nested layouts cannot duplicate shared shell state/UI.
- Lập compatibility map cho URL, API, role, visual, local/session storage, IDB và SW.
- Tạo một storage/sync boundary chung trước feature work; Phase 5–7 không được tự ghi snapshot aggregate độc lập.

## Architecture

SvelteKit source mới sống cạnh legacy oracle trên branch `worktree/sveltekit-full-rewrite`. `main` tiếp tục auto-deploy `quangtu-app`; feature branch chỉ local/staging.

## File Inventory

| Action | Path | Purpose / test impact |
|---|---|---|
| Modify | `package.json`, `package-lock.json` | deps/scripts/typecheck |
| Create | `svelte.config.js`, `vite.config.ts`, `tsconfig.json` | adapter/build/types |
| Create | `src/app.html`, `src/app.d.ts`, `src/routes/+layout.svelte` | app skeleton |
| Create | `src/lib/contracts/legacy-compatibility.ts` | frozen contract constants |
| Create | `src/lib/browser/{storage-contract,cloud-sync-coordinator}.ts` | exact keys + single aggregate sync owner |
| Create | `tests/parity/fixtures/*`, `tests/e2e/*` | legacy baseline |
| Preserve | four root HTML files, `src/worker/**`, `service-worker.js` | oracle/rollback |

## Function / Interface Checklist

- [ ] `App.Platform.env` types cover DB, R2, rate limiters and vars without secret values.
- [ ] Route matrix includes `/`, `/index.html`, `/tu-tap.html`, `/phap-thoai.html`, `/huong-dan.html` and unhyphenated legacy aliases with query/hash behavior.
- [ ] Fixtures enumerate exact `tutam_*`, `tt_*`, `pt_*`, `rp_*`, session keys and IDB v1 stores.
- [ ] One sync coordinator owns aggregate practice/bookmark/listening/player/recent snapshots; feature serializers cannot race separate full upserts.
- [ ] No initial SSR import reads DOM, storage, media, notification or wake lock APIs.
- [ ] Master layout boundary and permitted nested-layout responsibilities are documented and component-tested.

## Dependency Map

`legacy production → contract fixtures → SvelteKit skeleton`; Phase 1 blocks all phases.

## Implementation Steps

1. Create worktree/branch; record Worker version, baseline commands and production smoke evidence.
2. Write contract inventories and legacy storage fixtures before framework code.
3. Install/pin dependencies; configure adapter, typed bindings and Vite/Vitest.
4. Build minimal layout/route; run Svelte check and Wrangler dry-run.
5. Add Playwright desktop/mobile projects and visual/flow baseline.

## Test Scenario Matrix

| Priority | Scenario | Gate |
|---|---|---|
| Critical | legacy suites | no new failure |
| Critical | SvelteKit build + Wrangler dry-run | pass |
| High | SSR import routes | no browser-global crash |
| High | storage fixtures serialize/restore | exact shape |
| Medium | 390/430/1440 light/dark | baseline approved |

## Todo

- [ ] Worktree and baseline evidence created.
- [ ] Scaffold builds without production config changes.
- [ ] Compatibility map and fixtures reviewed.
- [ ] Test harness runs locally and in CI dry-run.

## Success Criteria

- Reproducible install/check/build/test workflow exists.
- Every later phase has named parity fixtures and gates.
- Production route, cron, secrets and data remain untouched.

## Risk Assessment / Security

- Supply chain: exact versions + lockfile + Worker size report.
- Secret leak: never read or serialize `.migration-work/secrets`/Cloudflare secrets.
- Regression gate: `npm run check`, legacy build/Worker tests, Svelte check/build/dry-run.

## Next Steps

- Phase 2 ports server/domain logic behind golden tests.
