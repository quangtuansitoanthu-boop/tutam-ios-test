---
phase: 3
title: "Restore article content and interaction parity"
status: pending
priority: P1
dependencies: [2]
---

# Phase 3: Restore article content and interaction parity

## Overview

Match the production metadata, TOC, chapter navigation, and floating comment interaction without confusing missing record data with missing UI.

## Requirements

- Functional: render the incremented view result, load ordered chapters, navigate TOC/previous/next, preserve EPUB gating, and open the existing comment form from a fixed FAB.
- Visual: production metadata wrapping, centered uppercase title, tinted TOC header/count/list rows, numbered gold circles, one-line summaries, arrows, and fixed 50px desktop/46px mobile comment action.
- Resilience: preserve readable ordinary-article content when `hasTableOfContents` is false; show a recoverable loading/error/empty state when a flagged book’s chapter request fails.

## Architecture

Keep API contracts unchanged. Make `registerView` return `so_luot` into local reader state; no homepage DTO join is required. Import the existing `categoryIcon` mapping. `CommentsPanel.svelte` retains comment fetching/submission ownership but exposes the form through a viewport-fixed trigger and safe-area-aware panel.

## Related Code Files

- Modify: `src/lib/components/library/ReaderBoundary.svelte`
- Modify: `src/lib/components/comments/CommentsPanel.svelte`
- Modify: `tests/component/reader/reader-phase5.test.ts`
- Modify: `tests/e2e/reader-admin-books.spec.ts`
- Reference only: `src/lib/components/library/article.ts`, `src/routes/+page.server.ts`
- Reference only: `src/styles/main.css:1474-1509`, `src/styles/main.css:3879-3907`, `src/styles/main.css:4484-4595`

## Implementation Steps

1. Render category icon + uppercase category, production Vietnamese weekday/date (`Thứ …, ngày d/m/yyyy`), author, and a view chip populated from `POST /api/articles/:id/views`; hide only when the request has no usable count.
2. Preserve natural flex wrapping: short author stays at row end; long translator attribution wraps beneath category/date with the view chip following it, as in the target.
3. Replace generic TOC cards with a semantic `<nav>` shell: list icon/title, `${chapters.length} phần`, ordered button rows, 24px number badge, title, ellipsized summary, arrow, and “Nhấn vào phẩm để đọc nội dung”.
4. Bring chapter navigation to the legacy shape: previous, TOC control/panel, current title, next; disable boundaries; persistent back returns to the TOC without closing the reader.
5. Keep EPUB visible only for `hasTableOfContents && !pdfUrl`; chapter fetch/content differences remain explicit data states, not unconditional placeholders.
6. Move comment composition behind a labeled floating action matching production placement and safe areas; retain the inline list/count, focus the first field on open, restore focus on close, and keep submission/error behavior.

## Success Criteria

- [ ] The target article state shows category, full date, author, incremented views, title, `27 phần`, chapter summaries, and comment FAB in the correct hierarchy.
- [ ] Ordinary articles do not acquire fake TOC/download metadata.
- [ ] TOC and chapter navigation work with mouse, touch, keyboard, Back/Escape, and first/last boundaries.
- [ ] Comment form remains fully labeled, focus-managed, and usable at 320px without horizontal overflow.

## Risk Assessment

The screenshot’s long translator line is record data, while its wrap is layout. Test both long and short author values. Do not add fields or alter API schemas unless the view POST stops returning `so_luot`.
