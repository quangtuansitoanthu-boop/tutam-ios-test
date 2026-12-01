---
phase: 5
title: "Chuyển frontend PWA khỏi Supabase"
status: completed
priority: P1
dependencies: [2, 4]
effort: "3-5 ngày"
---

# Phase 5: Chuyển frontend PWA khỏi Supabase

## Overview

Thay toàn bộ Supabase SDK/REST/Storage calls bằng một frontend API adapter, giữ nguyên UI/tính năng/URL. Sửa PWA caching để không cache auth/API.

## Context Links

- Plan: [plan.md](./plan.md)
- Main client: `/Users/chien/Desktop/tutam/src/scripts/main-application.js`
- Other pages: `/Users/chien/Desktop/tutam/tu-tap.html`, `/Users/chien/Desktop/tutam/phap-thoai.html`, `/Users/chien/Desktop/tutam/huong-dan.html`
- PWA: `/Users/chien/Desktop/tutam/service-worker.js`

## Requirements

- Không còn Supabase URL/key/SDK/import/runtime request.
- UI DOM, navigation, mobile behavior và feature set giữ nguyên.
- API adapter tập trung error/session/upload handling; không duplicate fetch logic.
- Archive.org track URLs giữ nguyên để bảo toàn IndexedDB offline keys.
- Service worker bypass `/api/*`, OAuth callbacks và authenticated responses.
- Media URL được tạo từ stable key + environment base; production dùng `media.quangtu.vn`.
- Rich content bắt buộc qua pinned sanitizer, escape attribute và allowlist `https:`/approved media origins trước `innerHTML`.
- Mixed-version cutover phải hoạt động khi old service worker vẫn active, không phụ thuộc người dùng bấm “Cập nhật”.

## Architecture

`existing UI handlers -> cloudflare-api-client -> same-origin /api/*`; Worker trả domain models tương thích. Static media URL đi trực tiếp R2 custom domain.

## File Inventory

| Action | File | Test impact |
|---|---|---|
| Create | `/Users/chien/Desktop/tutam/src/scripts/cloudflare-api-client.js` | Adapter contract tests |
| Create | `/Users/chien/Desktop/tutam/src/scripts/cloudflare-application-runtime.js` | New uncached physical path |
| Modify | `/Users/chien/Desktop/tutam/src/scripts/main-application.js` | Main regression suite |
| Modify | `/Users/chien/Desktop/tutam/tu-tap.html` | Reading/practice integration |
| Modify | `/Users/chien/Desktop/tutam/phap-thoai.html` | Player/admin/offline integration |
| Modify | `/Users/chien/Desktop/tutam/huong-dan.html` | Remove unused SDK/config |
| Modify | `/Users/chien/Desktop/tutam/index.html` | Script order/auth callback |
| Modify | `/Users/chien/Desktop/tutam/service-worker.js` | Cache/security tests |
| Modify | `/Users/chien/Desktop/tutam/manifest.json` | Domain/start URL verification |
| Delete | `/Users/chien/Desktop/tutam/api/ping.js` | Remove obsolete keepalive |
| Delete | `/Users/chien/Desktop/tutam/vercel.json` | Remove Vercel runtime |
| Create | `/Users/chien/Desktop/tutam/tests/browser/*.spec.js` | Critical UI flows |

## Interface Checklist

- [x] Adapter: session/login/logout, articles, chapters, comments, views.
- [x] Adapter: talks, sync, player sync, media upload/delete.
- [x] Abort/timeouts and user-facing error normalization.
- [x] Existing merge rules: longer arrays, `savedAt`, empty-content guard.
- [x] Existing `local_<user>` and `google_<uuid>` player IDs.
- [x] Clean URLs, `.html` URLs and legacy redirects.
- [x] PWA install/update/offline shell; API/auth never cached.
- [x] Adapter sends CSRF token/header on every unsafe request.
- [x] Sanitized render contract and blocked active URL/event attributes.

## Implementation Steps

1. Add adapter with explicit functions from `docs/api-contract.md`, credentials include and CSRF header.
2. Protect current behavior with DOM/browser fixtures before replacing each Supabase call group.
3. Migrate main article/chapter/comment/view/admin/storage paths.
4. Migrate Google/legacy auth and `user_sync_data`.
5. Migrate tu-tập reads while preserving chapter index compatibility.
6. Migrate pháp-thoại catalog/admin/player sync; retain Archive.org URLs.
7. Remove SDK tags, embedded Supabase URL/key and storage URL parser.
8. Move migrated boot/runtime to a new physical pathname the old cache cannot contain. New service worker uses controlled `skipWaiting()`/`clients.claim()`, removes old caches and never caches `/api/*`/auth.
9. Preserve Vercel redirect/clean URL behavior in Worker/static redirect config, then delete Vercel-only files.
10. Pin a vetted sanitizer; escape rich-content attributes, validate URL schemes and sanitize before every user-authored `innerHTML`.
11. Add SRI/`crossorigin` to retained CDN scripts and CSP Report-Only baseline; strict CSP migration remains a separately tracked hardening item because current pages contain many inline handlers.
12. Run global search and network tests proving zero Supabase/Vercel runtime dependency.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | Guest browse/read/PDF/comment | Same visible behavior |
| Critical | Google/legacy login/logout/restore | Correct UI and secure server session |
| Critical | Admin/CTV CRUD/upload/private talk | Same capabilities |
| Critical | User sync merge | No bookmark/log/player regression |
| High | Offline launch/update | Shell works; API/auth not stale |
| Critical | Old SW active, no update-banner click | New physical runtime loads; zero Supabase request |
| Critical | Malicious Markdown/image URL/alt | Event/script payload removed; API session cannot be ridden |
| High | Archive.org offline audio | Existing URL keys remain valid |
| High | Clean and legacy URLs | Same navigation/redirects |
| Medium | API offline/error | Clear error, no corrupt local state |

## Success Criteria

- [x] Browser E2E critical flows pass desktop/mobile viewports.
- [x] UI visual/DOM smoke comparisons show no intentional redesign.
- [x] `rg` and captured network logs show zero Supabase/Vercel runtime calls.
- [x] Service worker cache audit shows no API/auth response.
- [x] All four pages and PWA install paths work from Worker local runtime.

## Dependency Map

Depends on Phase 4 API contract and Phase 2 static/runtime harness. Blocks staging acceptance.

## Risk Assessment

| Risk | Mitigation |
|---|---|
| Huge inline scripts cause regression | Adapter seam, narrow replacements, browser tests |
| Old service worker serves Supabase code | New runtime path, takeover worker, old-cache fixture without user click |
| Offline audio state invalidated | Do not rewrite Archive.org track URLs |
| UI role controls diverge | Session capability response plus E2E matrix |
