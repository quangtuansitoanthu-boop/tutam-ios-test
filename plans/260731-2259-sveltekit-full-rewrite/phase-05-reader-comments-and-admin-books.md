---
phase: 5
title: "Reader, comments and admin books"
status: completed
priority: P1
dependencies: [3, 4]
---

# Phase 5: Reader, comments and admin books

## Overview

Rebuild text/ebook/PDF reader, comments/views/bookmarks/downloads và toàn bộ admin/CTV book management.

## Requirements

- Keep reader as a modal owned by homepage route state; do not introduce `/sach/[slug]` navigation in this rewrite.
- Giữ reader settings/bookmark/PDF bookmark keys và cloud sync merge.
- Guest đọc PDF/EPUB, chỉ download gate yêu cầu login.
- Giữ admin/CTV CRUD, chapter editor, media saga, JSON import và role matrix.
- Self-host PDF.js worker/cMaps, JSZip and licensed app fonts; Bookerly uses `local()` plus serif fallback unless distribution license is confirmed.
- Replace client parent-then-chapter import with one server-side per-book atomic batch/transaction plus stable content digest/idempotency key and resumable repair report.

## Architecture

Homepage route/server load provides catalog metadata; a client modal controller opens text/ebook/PDF engines without changing route navigation. Admin forms use typed domain models; uploads go through API, never direct R2. PDF.js worker/cMaps and JSZip are bundled/self-hosted; font assets require recorded license.

## File Inventory

| Action | Path | Purpose / test impact |
|---|---|---|
| Modify | `src/routes/+page.{server.ts,svelte}` | homepage modal orchestration |
| Create | `src/lib/components/reader/{reader-modal,text,ebook,pdf,toolbar}/*` | modal + reader engines |
| Create | `static/vendor/{pdfjs,jszip}/`, `static/fonts/` | self-hosted licensed assets |
| Create | `src/lib/components/comments/*` | list/form/FAB |
| Create | `src/lib/components/admin/books/*`, `src/lib/server/services/book-import.ts` | forms/chapters + atomic import |
| Create | `src/lib/browser/{reader-storage,pdf-engine,tts}.ts` | browser lifecycles |
| Create | `tests/component/reader/*`, `tests/e2e/{reader,admin-books}.spec.ts` | parity |
| Preserve | `src/scripts/main-application.js`, PDF/EPUB legacy paths | oracle until Phase 10 |

## Function / Interface Checklist

- [ ] Text settings retain font/background/bold/align/uppercase/autoscroll/TTS.
- [ ] Opening/closing reader preserves homepage scroll/history/body-lock/modal focus behavior without a new canonical route.
- [ ] Ebook lazy chapter/TOC/prev-next/bookmark/EPUB generation matches current data.
- [ ] PDF lazy render/crop/fit/zoom/pinch/bookmarks/resume/dark/mobile lifecycle cleans canvases/tasks.
- [ ] Comment limits/privacy/contact masking and view increment stay server-authorized.
- [ ] CTV cannot delete; admin can delete after D1 update and R2 tombstone.
- [ ] JSON import duplicate/partial-failure behavior is explicit and tested.
- [ ] A book is never reported successful with missing chapters; retry cannot create a duplicate parent.

## Dependency Map

Phase 3 APIs + Phase 4 shell → reader/admin. Browser storage contracts feed Phase 8; Phase 10 removes legacy only after parity.

## Implementation Steps

1. Write storage/component tests for the approved homepage reader modal, focus/history and legacy fixtures.
2. Build text reader, bookmarks, related/share, comments/views and download gate.
3. Build ebook chapter cache/navigation and deterministic EPUB generation.
4. Build PDF.js adapter with memory/cancellation/range/error controls.
5. Rebuild book/chapter editor and RTE; move JSON import to atomic/idempotent server service with boundary-failure tests.
6. Run role, large-document, failure and visual parity suites.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | preseeded bookmark/settings | restored exactly |
| Critical | large PDF/503/retry/close | bounded memory, recoverable |
| Critical | CRUD D1 succeeds/R2 fails and reverse | invariant/ledger preserved |
| High | guest vs logged-in download | read allowed, download gated |
| High | chapter reorder/edit/import retry | no silent loss/duplication |
| Critical | failure at every imported chapter boundary | atomic rollback or deterministic resume |
| Medium | TTS/autoscroll/pinch/keyboard | lifecycle parity |

## Todo

- [ ] Homepage reader modal decision encoded; no `/sach/[slug]` dependency remains.
- [ ] Vendor/font assets are self-hosted with license inventory and no runtime CDN dependency.
- [ ] Text/ebook/PDF engines pass parity.
- [ ] Comments/downloads/bookmarks/sync pass.
- [ ] Admin/CTV book management pass D1/R2 failure tests.

## Success Criteria

- Every current book, chapter, PDF and comment flow works on staging.
- Old browser data opens at the same position/bookmarks.
- Admin CRUD and import preserve current authorization/integrity.

## Risk Assessment / Security

- Sanitize rendered/imported content; no stored XSS through cookie session.
- PDF/ZIP memory and object URLs must be canceled/revoked.
- Gate: unit/component/e2e/visual + real representative PDF/EPUB smoke.

## Next Steps

- Phase 8 finalizes browser storage and PWA upgrade after all feature routes exist.
