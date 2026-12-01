---
title: "Adopt the Tiptap DOCX editor visual language"
status: in_progress
priority: P1
effort: medium
branch: main
tags: [frontend, editor, responsive]
created: 2026-08-29
---

# Adopt the Tiptap DOCX editor visual language

## Outcome

The shared article and chapter editor uses the clean Tiptap DOCX visual language: one flat white toolbar, thin dividers and icons, borderless selectors, a quiet gray workspace, and a clearly elevated white document page.

## Constraints

- Preserve the existing Tiptap document model, sanitization, upload, link, table, preview, split, expanded, keyboard, and persistence behavior.
- Reuse the installed Tiptap and Lucide packages; do not copy paid Tiptap Pro code or add dependencies.
- Keep all interactive controls keyboard accessible with visible focus and at least 44px touch targets.
- Preserve article modal section flow and the fixed-flow mobile action footer.

## Non-goals

- No DOCX import/export, collaboration, pagination, headers, footers, or settings sidebar.
- No API, schema, authentication, or environment changes.
- No redesign of unrelated admin surfaces.

## Implementation

- [x] Reorder the shared toolbar into a document-editor sequence and add functional document zoom controls.
- [x] Replace boxed warm controls with Tiptap-like flat selectors, hairline groups, neutral canvas, and paper surface tokens.
- [x] Keep editor actions compact and ensure 320px/375px layouts use contained horizontal overflow without page overflow.
- [x] Update focused component and mobile geometry assertions.
- [x] Run focused tests, typecheck, build, visual verification, and independent UX/code review.
- [ ] Commit, deploy, and verify production.

## Acceptance criteria

- Desktop toolbar visually follows the supplied Tiptap DOCX reference while retaining every current command.
- Font family, size, block type, and line-height controls remain fully readable and no longer look like large boxed form fields.
- Zoom controls change the document view between supported percentages without altering stored content.
- At 320px and 375px, the toolbar stays inside the editor, content remains editable, and the page has no horizontal overflow.
- Article and chapter editors share the same visual contract; dark mode remains legible.
