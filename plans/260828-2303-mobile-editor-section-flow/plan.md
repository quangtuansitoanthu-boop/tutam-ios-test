---
title: "Keep mobile article sections in document flow"
status: completed
priority: P1
effort: small
branch: main
tags: [frontend, editor, responsive]
created: 2026-08-28
---

# Keep mobile article sections in document flow

## Outcome

The article modal renders metadata, cover upload, editor heading, toolbar, canvas, author field, and action footer in a clear single-column sequence on phones without overlap or clipped controls.

## Constraints

- Preserve article save/delete, upload, focus containment, HTML storage, and desktop column resizing.
- Keep the shared Tiptap editor and current visual language.
- Preserve 44px touch targets and the fixed-flow safe-area footer.
- Do not change APIs, schemas, environment variables, authentication, or content semantics.

## Non-goals

- No toolbar feature redesign or desktop visual overhaul.
- No changes to chapter composer behavior beyond regression verification.
- No new dependencies.

## Root cause

At `max-width: 1023px`, `.article-admin-body` becomes a vertical flex container, but `.article-admin-left` and `.article-admin-right` retain the default `flex-shrink: 1`. Their content is taller than the available body, so Safari shrinks their flex boxes while `overflow: visible` lets their descendants paint outside those boxes. The right-column heading/editor therefore paints over the cover field. At `max-width: 560px`, five fixed-width view controls remain beside the formatting strip and consume roughly two thirds of the editor width, leaving the strip visibly clipped. The existing E2E assertion checks body-versus-footer geometry only and does not assert section order or toolbar allocation.

## Implementation

- [x] Add a failing regression assertion for metadata/right-column vertical order.
- [x] Prevent the mobile metadata and editor sections from shrinking out of document flow.
- [x] Tune article-editor mobile height and toolbar containment only if the corrected flow still exceeds the usability target.
- [x] Run focused component/E2E checks, typecheck, build, independent UI/code review, and side-effect sweep.

## Acceptance criteria

- At 320px and 375px, the metadata section bottom is at or above the editor section top.
- The cover label/upload zone ends before the “NỘI DUNG CHI TIẾT” heading begins.
- The editor toolbar and canvas remain within the editor section and page viewport.
- Footer actions remain visible, respect the safe area, and never cover body content.
- Desktop resizing, chapter editing, article persistence, public APIs, schemas, and environment contracts remain unchanged.
