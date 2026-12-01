---
phase: 1
title: "Mixed-format WYSIWYG boundary"
status: completed
priority: P1
effort: "3h"
dependencies: []
---

# Phase 1: Mixed-format WYSIWYG boundary

## Overview

Make the existing mixed-format renderer the single compatibility boundary: legacy/custom source or stored HTML becomes sanitized editable/reader HTML. Do not serialize rich HTML back into legacy tokens.

## Requirements and architecture

- Reuse the current `renderReaderContent` path: sanitize input; if no HTML element exists, pass legacy/custom markup through `renderPracticeContent` and sanitize again; otherwise retain only allowlisted stored HTML.
- Initialize ChapterComposer's contenteditable DOM from that sanitized result while retaining the untouched original `content` string and a dirty flag.
- Before the first DOM input, `onChange` is not called for conversion and save retains the exact source. On each real edit, call `onChange(sanitizeStoredHtml(editor.innerHTML))`; later edits/reopens remain HTML.
- Route every direct practice reader/preview caller through `renderReaderContent` so old custom markup and newly edited HTML display through one contract. Keep `renderPracticeContent` as the legacy parser beneath that boundary.
- Keep conversion total and non-destructive: malformed entities and hostile markup are sanitized without throwing, while untouched source remains in parent state until an edit.

## Related files

- Modify: `/Users/chien/Desktop/tutam/src/lib/components/reader/content-renderer.ts` only if a neutral editor initialization helper avoids duplication; preserve `renderReaderContent` behavior.
- Modify: `/Users/chien/Desktop/tutam/src/lib/components/admin/articles/article-content-editor.ts` only to reuse/alias the neutral helper while preserving current exports.
- Modify: `/Users/chien/Desktop/tutam/src/routes/tu-tap/+page.svelte` and `/Users/chien/Desktop/tutam/src/lib/components/practice/reader/PracticePreview.svelte` — replace direct legacy rendering with `renderReaderContent`.
- Modify: `/Users/chien/Desktop/tutam/tests/unit/practice/content-rendering.test.ts`; add focused mixed-format/editor helper coverage beside existing article helper tests if that is the owning suite.

## Implementation and verification

1. Freeze fixtures for legacy alignment/emphasis/color/size/images, existing safe HTML, Unicode/blank lines, and hostile/malformed source.
2. Centralize the sanitized source-or-HTML conversion without duplicating URL/style policy.
3. Update all direct reader callers found by repository search; assert no production caller bypasses the mixed-format boundary.
4. Test legacy and HTML rendering parity, unsafe removal, no-op byte identity, first-input HTML conversion, and repeated HTML save/reopen stability.

## Success criteria and rollback

- [x] Old and new records render consistently; no reverse custom-markup serializer exists.
- [x] Unsanitized HTML/URL/style never reaches contenteditable, preview, reader, or `onChange`.
- [x] Untouched records remain byte-identical; edited records become stable sanitized HTML.

Rollback restores direct legacy rendering and textarea behavior; no stored value requires conversion back.
