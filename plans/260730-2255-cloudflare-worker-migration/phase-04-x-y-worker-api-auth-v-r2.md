---
phase: 4
title: "Xây Worker API auth và R2"
status: completed
priority: P1
dependencies: [2, 3]
effort: "4-7 ngày"
---

# Phase 4: Xây Worker API auth và R2

## Overview

Xây API Worker same-origin, Google OAuth, legacy login, server-side RBAC và R2 upload/delete. Giữ frontend contract về hành vi nhưng không tái tạo generic PostgREST proxy.

## Context Links

- Plan: [plan.md](./plan.md)
- Current runtime: `/Users/chien/Desktop/tutam/src/scripts/main-application.js`
- Current inline API: `/Users/chien/Desktop/tutam/tu-tap.html`, `/Users/chien/Desktop/tutam/phap-thoai.html`
- [Workers Web Crypto](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)

## Requirements

- Public: article/chapter/talk reads, comments, atomic views.
- Authenticated owner: user sync/player sync.
- Admin/CTV: create/update/upload/private reads.
- Admin only: delete/import/restricted actions.
- Google OAuth state/nonce/PKCE; exact `(issuer, provider, subject) -> old UUID`; no email-only auto-link.
- Opaque `__Host-quangtu_session` cookie: `HttpOnly; Secure; SameSite=Lax; Path=/`, no `Domain`; store only token hash.
- Unsafe methods require exact `Origin`, acceptable Fetch Metadata, JSON/custom CSRF header and per-session CSRF token; logout is POST-only.
- Validate method, content type, size, schema and object prefix.
- Owner IDs are always derived from authenticated principal; ignore/reject caller-supplied sync IDs.
- Public R2 stores only public media. `private` pháp thoại preserves current catalog-metadata visibility, not confidentiality of Archive.org/public cover URLs.
- Comment public DTO explicitly excludes phone/email; contact PII is admin-only and never logged.
- No secret/client credentials in static assets or logs.

## Architecture

`router -> origin/CSRF + auth/session -> capability guard -> domain service -> D1/R2`; media writes use an operation ledger, immutable keys and delayed garbage collection.

## File Inventory

| Action | File group | Test impact |
|---|---|---|
| Modify | `/Users/chien/Desktop/tutam/src/worker/index.js`, `router.js` | Route integration |
| Create | `/Users/chien/Desktop/tutam/src/worker/http/*.js` | JSON/error/header tests |
| Create | `/Users/chien/Desktop/tutam/src/worker/auth/*.js` | OAuth/session/password/RBAC tests |
| Create | `/Users/chien/Desktop/tutam/src/worker/api/articles.js` | Article/chapter CRUD tests |
| Create | `/Users/chien/Desktop/tutam/src/worker/api/comments-and-views.js` | Public write/atomic tests |
| Create | `/Users/chien/Desktop/tutam/src/worker/api/dharma-talks.js` | Visibility/CRUD tests |
| Create | `/Users/chien/Desktop/tutam/src/worker/api/user-sync.js` | Ownership/merge tests |
| Create | `/Users/chien/Desktop/tutam/src/worker/api/media.js` | R2 upload/delete tests |
| Create | `/Users/chien/Desktop/tutam/src/worker/domain/*.js` | Domain behavior tests |
| Create | `/Users/chien/Desktop/tutam/tests/worker/*.test.js` | Worker runtime suite |
| Create | `/Users/chien/Desktop/tutam/docs/api-contract.md` | Frontend handoff |

## Interface Checklist

- [x] `GET /api/session`; `POST /api/auth/legacy`; `GET /api/auth/google`; callback; logout.
- [x] Article list/detail/upsert/delete and chapter list/detail/upsert.
- [x] `POST /api/articles/:id/views` atomic increment.
- [x] Comment list/create with private contact fields never returned publicly.
- [x] Talk list/detail/CRUD with server-side `visibility`.
- [x] User/player sync key derived server-side from principal; body cannot choose owner.
- [x] Media response resolves stable object key against environment `MEDIA_PUBLIC_BASE_URL`.
- [x] `media_operations`: pending → referenced → retained/deleted; idempotency key required.
- [x] Capability matrix: guest, user, ctv, admin.
- [x] Error envelope and no-store/cache headers documented.

## Implementation Steps

1. Freeze API contract from current PostgREST call inventory.
2. Implement router, JSON parser limits, response errors, CORS denial for untrusted origins and security headers.
3. Implement `__Host-` session, per-session CSRF token, exact-origin/Fetch-Metadata checks, constant-time token verification, expiry/rotation and POST logout.
4. Implement versioned PBKDF2 verification, secret pepper, generic errors and server-side roles.
5. Implement Google OAuth with state/nonce/PKCE and issuer/audience checks; map exact provider subject to UUID, fail closed on collision/unmatched identity.
6. Implement RBAC middleware and exhaustive capability tests.
7. Implement domain APIs; use transactions/batches where invariants span rows.
8. Make views atomic, talks server-filtered and comment public/admin projections separate.
9. Implement immutable/versioned R2 keys. Upload object first with operation ID, commit D1 reference, retain unreferenced objects for GC. Delete/tombstone D1 reference first; retain object at least 30 days before GC.
10. Enforce initial rate limits: legacy login 5/min per normalized-user+IP-hash, comments 3/min per article+IP-hash, views 30/min per article+IP-hash, uploads 2/min per principal. Generic 429/auth errors; tune only from staging evidence.
11. Validate upload prefix/MIME and ≤100 MB request; current PDF UI already caps 50 MB. No overwrite of an existing immutable key.
12. Redact logs; add request ID and structured operational events.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | Guest calls mutation/private talk | 401/403; no data leak |
| Critical | CTV vs admin matrix | Exact existing capability behavior |
| Critical | Google identity callback | Existing UUID restored; new secure session |
| Critical | Legacy password | Same password works; wrong password constant behavior |
| Critical | Sync ID spoof | Denied unless session owns UUID/prefixed ID |
| Critical | Cross-user/body owner ID | Body ID ignored/rejected; principal key used |
| High | Concurrent view increments | No lost update |
| High | 47 MB PDF upload | Streams to allowed `pdfs/` key |
| High | Oversize/wrong MIME/path traversal | Rejected before persistent write |
| High | Cookie/CSRF/OAuth replay/duplicate cookie | Wrong origin, state, audience, cookie toss rejected |
| High | D1 fails after R2 upload | Unreferenced immutable object retained then GC |
| High | R2 delete/rollback | Tombstone + retention restores reference safely |
| High | Rate-limit burst | Endpoint returns 429 at documented threshold |

## Success Criteria

- [x] Worker test suite covers all routes and role transitions.
- [x] No private row/contact/credential exposed to unauthorized client.
- [x] Google and legacy auth pass local/mock integration tests.
- [x] Every mutation is server-authorized.
- [x] API contract is sufficient for Phase 5 without UI redesign.

## Dependency Map

Depends on Phase 2 runtime and Phase 3 schema. Blocks frontend adapter and staging. Phase 5 may use mocks while Phase 4 stabilizes, but final integration is sequential.

## Risk Assessment

| Risk | Mitigation |
|---|---|
| OAuth account takeover/linking error | Exact issuer/provider/sub mapping; no email auto-link |
| Client role spoof | Ignore client role; derive capabilities from D1 session |
| Session theft | HttpOnly/Secure, hashed tokens, rotation, expiry |
| R2/D1 split-brain | Operation ledger, immutable keys, tombstone and retention |
| Public endpoint abuse | Rate limit, payload caps, validation, observability |
