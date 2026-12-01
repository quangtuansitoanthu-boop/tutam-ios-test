---
phase: 2
title: "Unified compact toolbars"
status: completed
priority: P1
effort: "5h"
dependencies: [1]
---

# Phase 2: Unified compact toolbars

## Overview

Convert ChapterComposer to WYSIWYG and give it and ArticleContentEditor the same screenshot-led toolbar anatomy without merging their distinct save/header/view responsibilities.

## Requirements and architecture

- Replace the tall article ribbon and wrapping chapter toolbar with a compact `52px` command-strip contract: common sizing, separators, tokens, active states and contained horizontal overflow.
- Keep behavior local; extract a small presentational primitive only if it removes real markup/style duplication without coupling command implementations.
- ChapterComposer uses a contenteditable surface initialized by Phase 1, preserves DOM Range before toolbar/overflow focus, emits sanitized HTML only after input, and previews with `renderReaderContent(content)`.
- Preserve all article commands, panels, status, view modes, expanded workspace, sanitizer calls, and public props. Preserve chapter header/save/back, shortcuts, quick marks, image flow, preview, and accessible conversion errors.
- Keep Chapter's `More` trigger permanently visible for secondary utilities; both editors retain every command through tabs or internally scrollable toolbar content and never rely on horizontal page scrolling.

## Related files

- Modify: `/Users/chien/Desktop/tutam/src/lib/components/admin/articles/ArticleContentEditor.svelte`.
- Modify: `/Users/chien/Desktop/tutam/src/lib/components/admin/books/ChapterComposer.svelte`.
- Modify: `/Users/chien/Desktop/tutam/tests/component/admin-books-parity.test.ts`.
- Modify: `/Users/chien/Desktop/tutam/tests/e2e/admin-content-managers.spec.ts` for article overflow/selection and chapter first-edit/save/reopen coverage.

## Implementation and verification

1. Inventory every current command; map primary vs overflow at all target widths before removing old markup.
2. Build semantic toolbars with `aria-expanded`/`aria-controls`, outside/Escape dismissal, focus return, pressed state, and selection preservation.
3. Replace the chapter textarea with sanitized contenteditable initialization and first-real-edit HTML emission; retain original source until then.
4. Apply token-driven light/dark responsive styles; remove obsolete ribbon/tab/group labels only after the capability matrix passes.
5. Capture desktop and mobile screenshots; verify compact height, order, selects, separators, mustard state, no wrapping and contained overflow.
6. Run focused practice/article unit and component tests plus editor Playwright cases, then `npm run check`, `npm run build`, and `git diff --check`.

## Success criteria and rollback

- [x] Both editors share the visual contract while every previous command remains reachable and stateful.
- [x] Chapter normal editing shows formatted content, never raw tokens; no-op, first-edit, save, preview, and reopen contracts pass.
- [x] Keyboard/focus/selection and responsive token-driven checks pass for the validated desktop/mobile surfaces.

If capability parity or first-edit safety fails, retain the current composer/ribbon until the failing gate passes; revert both toolbar rewrites together before release.
