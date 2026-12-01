---
title: "Unify article and chapter editor toolbars"
description: "Give both authoring surfaces the compact screenshot-led toolbar and migrate chapter edits safely from mixed legacy markup to sanitized HTML."
status: completed
priority: P1
effort: 8h
branch: main
tags: [frontend, refactor]
blockedBy: []
blocks: []
created: 2026-08-28
---

# Unify article and chapter editor toolbars

## Outcome

Apply one coherent compact toolbar language to `ArticleContentEditor` and `ChapterComposer`. Article editing keeps its HTML contract. ChapterComposer loads legacy/custom markup or existing HTML as sanitized WYSIWYG HTML, keeps the original string until the first real edit, then persists sanitized HTML so authors no longer see `{align:center|…}` or `**…**` tokens.

## Constraints and non-goals

- Preserve component props, selection, shortcuts, image upload, preview/save, sanitizer, and the already mixed-format content field; no D1/API migration.
- Do not reverse-convert rich HTML into custom tokens, expand the legacy grammar, fork the editors, or add dependencies unless existing Lucide icons are insufficient.
- No-op chapter open/save remains byte-identical. The first user edit intentionally upgrades that record to sanitized HTML; legacy source remains readable through the compatibility renderer.

## Visual contract

- One `52px` command strip built around `44px` controls: warm off-white token surface, hairline bottom/group separators, compact 16px outline icons, inline Bookerly/font-size selects, mustard active state, and restrained soft-radius controls. Article keeps its compact tab/view row above the strip.
- Reference rhythm: `B / I / U / text color | font | size | quick marks | paragraph | alignment | Aa | image`; use `--bg2`/`--white`, `--border2`, `--text`/`--muted`, and `--gold` so dark mode keeps the same semantics.

## Control mapping

- Both editors keep bold, italic, underline, color, font, size, quick marks, paragraph, alignment, case, and image in the same order where width permits.
- Article keeps complete command reachability through the two ribbon tabs and an internally scrollable single-line strip. Existing link/table panels, views, expand action and image dialog retain their boundaries.
- Chapter keeps primary formatting in the internally scrollable strip and anchors a permanent `More` trigger for undo, redo, clear formatting and preview; save/back remain in the header.
- Every toolbar/overflow action preserves the relevant DOM Range; all prior commands remain reachable even when their primary shortcut is hidden.

## Responsive and accessibility

- `1440px`: full reference order; narrower widths retain the same order in a contained horizontal strip, with Chapter `More` permanently anchored at the right edge.
- Prevent page/toolbar wrapping and page-level horizontal scrolling. Preserve visible focus, accessible names and pressed/expanded states, logical Tab order, Enter/Space, Escape close/focus return, and Ctrl/Cmd shortcuts. Active state is not color-only.

## Phases

1. [Mixed-format WYSIWYG boundary](./phase-01-mixed-format-wysiwyg-boundary.md) — sanitize legacy/custom source or HTML into editable HTML and migrate direct readers.
2. [Unified compact toolbars](./phase-02-unified-compact-toolbars.md) — integrate ChapterComposer's WYSIWYG surface and redesign both responsive toolbars.

## Acceptance criteria

- Both editors match the compact screenshot-led contract, use token-driven light/dark colors, and keep every command reachable without toolbar wrapping.
- Legacy/custom chapter strings and existing HTML render identically in ChapterComposer, practice preview, and active reader; unsafe markup/URLs never enter editable or reader HTML.
- Opening/saving without an edit preserves the exact source; first actual edit emits sanitized HTML; save/reopen/preview retains bold, italic, underline, color, alignment, images, Unicode, and blank lines.
- Regression fixtures cover legacy/custom source, existing HTML, malformed/hostile input, first-edit conversion, sanitized paste, empty editor normalization, and HTML edit/save/reopen stability.
- Focused unit/component/E2E, the full core gate, visual desktop/mobile screenshots, and `git diff --check` pass.

## Risks and rollback

- Data loss is the critical risk: retain original source until a real input event, sanitize every emitted HTML change, and block save while conversion fails.
- Mixed reader behavior is prevented by routing direct callers through `renderReaderContent`; selection loss is covered in both overflow flows.
- Roll back toolbar/WYSIWYG changes together; untouched source stays intact and edited HTML remains readable by the existing mixed-format reader, so no data migration rollback is required.

## Open questions

None.
