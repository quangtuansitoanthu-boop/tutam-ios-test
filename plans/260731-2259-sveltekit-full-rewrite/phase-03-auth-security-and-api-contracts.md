---
phase: 3
title: "Auth, security and API contracts"
status: completed
priority: P1
dependencies: [1, 2]
---

# Phase 3: Auth, security and API contracts

## Overview

Port toàn bộ API/auth vào `+server.ts` và hooks, giữ cookie, CSRF, RBAC, headers, redirects và JSON envelope.

## Requirements

- Giữ mọi method/path/status/DTO/error code, `Cache-Control: no-store`, `X-Request-Id`.
- Raw cookie parser vẫn phát hiện duplicate `__Host-quangtu_session`.
- Giữ Google PKCE/state/nonce/signature/identity mapping và legacy PBKDF2 60.000 vòng.
- Giữ `/api/data/:table` qua rollback/support horizon; chỉ retire khi telemetry/version evidence cho thấy old PWA clients đã tuyệt chủng và có quyết định support rõ ràng.
- Bind OAuth state atomically to an initiating-browser one-time `__Host-` transaction cookie; normalize `returnTo` against exact `APP_ORIGIN` and reject backslash/control-char variants.
- Define separate internal credential, `AuthPrincipal` and serializable `PageSessionDTO` types; raw token never survives validation into page locals.
- Multipart must have a trusted hard byte boundary/streaming parser, otherwise remove multipart and retain raw streaming upload only.

## Architecture

`hooks.server.ts` chỉ tạo context, load session, seal guard và headers; không đọc body. `api-handler.ts` bọc exception thành contract JSON. Endpoints mỏng gọi Phase 2 services.

## File Inventory

| Action | Path | Purpose / test impact |
|---|---|---|
| Create | `src/hooks.server.ts`, `src/lib/server/http/api-handler.ts` | request pipeline |
| Create | `src/lib/server/auth/*`, `src/lib/server/http/{security,responses}.ts` | exact TS ports |
| Create | `src/routes/api/**/+server.ts` | all API routes |
| Create | explicit `/index.html`, kebab `.html`, unhyphenated compatibility routes | complete public URL matrix |
| Create | `tests/api/*`, `tests/auth/*` | route/security matrix |
| Preserve | `src/worker/router.js`, `src/worker/api/**`, `src/worker/auth/**` | oracle |

## Function / Interface Checklist

- [x] Health bypasses seal; all other APIs honor `MIGRATION_SEAL_REQUIRED`.
- [x] Public/login/session mutation CSRF and Fetch Metadata rules match current behavior.
- [x] Duplicate cookie fails closed; `event.cookies.get()` is not sole parser.
- [x] Session token, CSRF secret and bindings never serialize in page data.
- [x] Two-browser OAuth login-CSRF and `/\\evil`, encoded/mixed-slash return paths fail.
- [x] Guest/user/CTV/admin capability matrix and private 404 behavior match.
- [x] GET/HEAD/206/416 and catch-all R2 keys are covered.
- [x] API errors never fall through to SvelteKit HTML errors.
- [x] Missing/spoofed `Content-Length`; multipart and oversized raw bodies fail before buffering.

## Dependency Map

Phase 2 services → hooks/auth/endpoints → Phase 4 session shell and Phase 5–7 clients; Phase 9 deploys isolated staging.

## Implementation Steps

1. Generate route-method contract tests from docs and current router branches.
2. Port request/cookie/security/response/session helpers.
3. Add hooks with explicit route exclusions and untouched upload streams.
4. Port Google/legacy auth lifecycle; browser-bind state and enforce parsed same-origin returnTo.
5. Port content, comments/views, sync, download, presence, media, Drive routes.
6. Differential replay legacy vs SvelteKit local Worker.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | duplicate cookie/cross-site mutation | rejected identically |
| Critical | OAuth replay/invalid nonce/audience | safe exact response |
| Critical | attacker start + victim callback | transaction cookie mismatch rejected |
| Critical | exception/404/wrong method | JSON envelope |
| Critical | streamed upload | hook leaves body readable |
| Critical | chunked/oversized multipart | bounded reject, no full-memory parse |
| High | role matrix/private content | exact parity |
| High | Drive/R2 GET/HEAD/Range | headers/body parity |

## Todo

- [x] Contract tests written first.
- [x] Hooks/auth/API transports implemented.
- [x] Differential suite has zero accepted drift.
- [x] Staging callback requirement documented.
- [x] Full current `.html`/legacy route matrix preserves query/hash/returnTo.

## Success Criteria

- All current API requests replay with equivalent public result.
- Auth, CSRF, RBAC, seal and limiter suites pass in Workers runtime.
- Production domain/secrets/cron unchanged.

## Risk Assessment / Security

- Framework CSRF/error/cookie abstractions cannot weaken existing custom defenses.
- Rate limiter fail-open remains test-only behavior where explicitly expected.
- Regression gate: typecheck/build/dry-run + legacy 57/57 + complete API differential suite.

## Next Steps

- Phase 4 builds the shared Svelte UI against frozen server contracts.
