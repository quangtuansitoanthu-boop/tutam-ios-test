---
title: "Keep the article editor usable on mobile"
status: completed
priority: P1
effort: small
branch: main
tags: [frontend, editor, responsive]
created: 2026-08-28
---

# Keep the article editor usable on mobile

## Outcome

The article authoring modal has a single mobile scroll region between its header and action footer. Editor labels, toolbar, canvas, status bar, and save actions remain visible and never overlap at phone widths down to 320px.

## Constraints

- Preserve article form state, save/delete behavior, focus trapping, HTML storage, and desktop resizing.
- Keep the shared Tiptap editor and current visual language.
- Do not change APIs, database schema, environment variables, or authentication.

## Non-goals

- No editor toolbar redesign or new authoring features.
- No changes to chapter composer layout beyond regression verification.

## Root cause

At `max-width: 1023px`, `.article-admin-form` is both the vertical scroll container and the containing block for a sticky footer. The sticky footer therefore paints over the stacked left/right form content. Tiptap's taller document canvas makes the overlap visible on phones.

## Implementation

- [x] Add a regression assertion for non-overlapping mobile modal regions and 44px action targets.
- [x] Add an explicit scrollable article body wrapper and keep the footer outside that scroll region.
- [x] Preserve desktop two-column resizing and narrow-phone horizontal containment.
- [x] Refresh the responsive editor guidance that still describes the retired tabbed toolbar.
- [x] Run focused mobile E2E discovery, editor/admin tests, typecheck, build, and review before shipping.

## Acceptance criteria

- At 320px and 375px, the modal body ends at or above the footer top edge; these widths are stricter than the 390px reference capture.
- The footer remains visible without covering editor content and its buttons are at least 44px high.
- The modal, command bar, and document canvas introduce no page-level horizontal overflow.
- Desktop article CRUD, article formatting, and chapter composer behavior remain unchanged.
