---
title: "Match the official Tiptap UI toolbar"
status: completed
priority: P1
effort: medium
branch: main
tags: [frontend, editor, responsive]
created: 2026-08-29
---

# Match the official Tiptap UI toolbar

## Outcome

The shared article and chapter editor uses the official open Tiptap UI visual language and icon geometry closely enough that the toolbar reads as the Tiptap DOCX editor rather than a custom approximation.

## Constraints

- Keep the existing Svelte/Tiptap behavior and every current editing command.
- Port only public MIT Tiptap UI primitives and icons; do not copy the paid DOCX template source.
- Keep 44px touch targets, keyboard labels, visible focus, dark mode, and contained mobile overflow.
- Do not add controls that have no working command.

## Non-goals

- No DOCX import/export, collaboration, pagination, or Pro-only features.
- No API, schema, persistence, authentication, or unrelated admin changes.

## Implementation

- [x] Add a Svelte icon primitive based on the official Tiptap UI icon set.
- [x] Replace mixed formatting glyphs with the official Tiptap icon geometry.
- [x] Match official toolbar height, control sizing, separators, neutral states, radii, and spacing.
- [x] Preserve responsive behavior and update focused assertions.
- [x] Run focused tests, typecheck, build, responsive contract verification, and source-level comparison with the official Tiptap primitives. Local browser capture was unavailable because localhost access was not granted.

## Acceptance criteria

- Core formatting icons and dropdown arrows match the official Tiptap UI family.
- Toolbar controls use the 44px toolbar rhythm with 32px visual button surfaces.
- Active and hover states are neutral and cohesive, without gold card-like blocks.
- At 375px the editor stays inside its container and all tools remain reachable.
