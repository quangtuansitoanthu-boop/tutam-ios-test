---
title: "Migrate authoring surfaces to Tiptap"
description: "Replace execCommand-based article and chapter editing with one shared Tiptap editor while preserving sanitized HTML storage."
status: completed
priority: P1
effort: 1d
branch: main
tags: [frontend, editor, refactor]
created: 2026-08-28
---

# Migrate authoring surfaces to Tiptap

## Outcome

Article and chapter authoring use one professional Tiptap editing engine and one unified compact toolbar. Existing sanitized HTML, legacy-content rendering, image upload, preview, save, keyboard and accessibility contracts remain intact.

## Constraints and non-goals

- Keep the existing component props, API payloads, D1 schema and HTML sanitizer.
- Do not add Tiptap Cloud, paid extensions, collaboration or a JSON migration.
- Preserve untouched chapter source until the first real edit.
- Keep all current formatting and insertion actions reachable without returning to `document.execCommand`.

## Acceptance criteria

- ArticleContentEditor and ChapterComposer share one Tiptap-backed editor component.
- Font family, font size, color, highlight, alignment, headings, lists, link, image and table output survive sanitization.
- Legacy article/chapter content opens safely; no mount-only change event rewrites stored content.
- Toolbar controls have stable active state, 44px targets, visible focus and contained responsive overflow.
- Focused unit/component tests, typecheck, build and `git diff --check` pass.

## Verification

1. [x] Editor, content-rendering and component parity tests pass.
2. [x] `npm run test:core` passes with 53 unit files and all repository quality gates green.
3. [x] Desktop E2E covers selection, font, size, color, alignment, sanitized paste, image insertion, save and untouched legacy bytes.
4. [x] Browser layout checks pass at 320px and 375px without page-level horizontal overflow.

## Review record

- Spec compliance: passed; both authoring surfaces share Tiptap while storage and component contracts remain HTML-based.
- Edge-case fix: replaced regex legacy-line conversion with DOM normalization so nested alignment and color markup remain structurally valid.
- Code quality: no unresolved critical or important findings. Existing build chunk-size and upstream Vite/Tiptap warnings remain non-blocking and do not affect runtime verification.
