---
phase: 2
title: "Thiết lập runtime và test harness"
status: completed
priority: P1
dependencies: [1]
effort: "1-2 ngày"
---

# Phase 2: Thiết lập runtime và test harness

## Overview

Thiết lập Worker ES modules, Static Assets build allowlist và test harness Cloudflare. Mọi binding mặc định local; chưa tạo production service.

## Context Links

- Plan: [plan.md](./plan.md)
- [Workers local development](https://developers.cloudflare.com/workers/local-development/)
- [Workers Vitest integration](https://developers.cloudflare.com/workers/testing/vitest-integration/)

## Requirements

- Pin Wrangler/Vitest/Workers test packages trong lockfile.
- Build output chỉ chứa public web assets; tuyệt đối không chứa `supabase/`, docs, plans hoặc migration artifacts.
- Worker chạy trước cho `/api/*`; static assets giữ multi-page URLs và redirects.
- D1/R2 local bindings dùng `.wrangler/state`; remote access luôn opt-in.
- Khai báo Workers Rate Limiting bindings cho auth, comments, views và uploads; Wrangler >=4.36.
- CDN executable dependencies giữ theo yêu cầu nhưng phải pin version, SRI và `crossorigin`.

## Architecture

`source allowlist -> dist/ -> Worker Static Assets`; `/api/* -> Worker router -> local D1/R2`.

## File Inventory

| Action | File | Test impact |
|---|---|---|
| Create | `/Users/chien/Desktop/tutam/package.json` và lockfile | Commands become reproducible |
| Create | `/Users/chien/Desktop/tutam/wrangler.jsonc` | Binding/static routing contract |
| Create | `/Users/chien/Desktop/tutam/vitest.config.js` | Worker runtime tests |
| Create | `/Users/chien/Desktop/tutam/scripts/build-static-assets.js` | Allowlist/security tests |
| Create | `/Users/chien/Desktop/tutam/src/worker/index.js` | Fetch entrypoint tests |
| Create | `/Users/chien/Desktop/tutam/src/worker/router.js` | Route contract tests |
| Create | `/Users/chien/Desktop/tutam/tests/worker/runtime-smoke.test.js` | Local Worker gate |
| Modify | `/Users/chien/Desktop/tutam/.gitignore` | Generated output guard |

## Interface Checklist

- [x] `worker.fetch(request, env, ctx)`.
- [x] `routeRequest(request, env, ctx)`.
- [x] `npm run build`, `test`, `typecheck/check`, `dev`, `deploy:staging`, `deploy:production`.
- [x] Bindings: `DB`, `MEDIA`, secrets/vars per environment.
- [x] `AUTH_RATE_LIMITER`, `COMMENT_RATE_LIMITER`, `VIEW_RATE_LIMITER`, `UPLOAD_RATE_LIMITER`.
- [x] Static routes: `.html`, clean URLs and three legacy redirects.

## Implementation Steps

1. Pin verified current compatible Cloudflare toolchain; use ES modules.
2. Add Wrangler config with assets directory `dist`, explicit `run_worker_first` for `/api/*`, local D1/R2 bindings and staging/production environments.
3. Build static allowlist from four pages, manifest, service worker, `src/scripts`, `src/styles`, branding/audio assets.
4. Fail build if sensitive paths or files over 25 MiB enter `dist`.
5. Add minimal Worker router and `/api/health` local-only-safe response.
6. Configure Workers Vitest pool with D1 migrations and R2 binding isolation.
7. Prove `wrangler dev --local` works without network resources.
8. Add executable-CDN allowlist/SRI audit and CSP compatibility report for current inline scripts.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | Inspect `dist/` | No backup, plans, secrets, `.wrangler` |
| Critical | `/api/*` | Worker invoked, never static-cached |
| High | `/index.html`, clean page URLs | Correct static response |
| High | Legacy URL | Exact redirect contract |
| High | Local bindings | D1/R2 isolated and writable in test |
| Medium | Missing asset/API route | Deterministic 404 JSON/HTML |
| High | CDN script missing/mismatched SRI | Build/test fails |

## Success Criteria

- [x] Clean install reproduces build/test.
- [x] Local Worker serves all pages and API health.
- [x] Static allowlist passes sensitive-file audit.
- [x] No remote binding or Cloudflare mutation required.
- [x] Tool versions and commands documented.

## Dependency Map

Depends on Phase 1 baseline. Provides runtime/test foundation for Phases 3–5.

## Risk Assessment

| Risk | Mitigation |
|---|---|
| Backup deployed as static asset | Allowlist build plus negative tests |
| Accidental remote writes | Local bindings default; explicit env commands |
| Tool version drift | Pin package versions and lockfile |
