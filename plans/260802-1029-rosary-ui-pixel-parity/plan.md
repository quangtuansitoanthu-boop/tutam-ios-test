---
title: "Rosary UI pixel parity"
description: "Port the legacy full-screen rosary anatomy and exact geometry into the SvelteKit practice flow."
status: complete
priority: P1
branch: "worktree/sveltekit-full-rewrite"
tags: [frontend, sveltekit, visual-parity, accessibility]
blockedBy: []
blocks: [260731-2259-sveltekit-full-rewrite]
created: "2026-08-02"
createdBy: "ck:plan"
source: skill
---

# Rosary UI Pixel Parity

## Outcome

Make the SvelteKit rosary screen and its exit confirmation reproduce the supplied legacy oracles. Keep Svelte state, callbacks, storage, sound, vibration and log behavior intact.

## Baseline Gap

- Rewrite is a centered dark card-like grid with detached exit/settings/actions.
- Oracle is a warm full-viewport flex screen: header actions, inline settings, count/info, then a flexible bead track with string and bottom hint.
- Rewrite beads use `104px` and `112px` spacing; oracle uses `110px` and `140px`.

## Phase

| Phase | Deliverable | Status |
|---|---|---|
| 1 | [Implementation and visual verification](./phase-01-implementation-and-visual-verification.md) | Complete |
| 2 | [Exit confirmation modal parity](./phase-02-exit-confirmation-modal-parity.md) | Complete |

## Scope

- Phase 1 owns `RosaryScreen.svelte` and `rosary-bead-controller.ts`; phase 2 owns the shared confirmation dialog and focused E2E coverage.
- Treat `tutam-old/tu-tap.html` and the CleanShot as read-only oracles.
- No API, storage-key, logging, sound, vibration or shell changes. Opening/canceling the exit dialog must not reset or unmount rosary state.

## Acceptance

- Desktop anatomy/copy/computed geometry matches oracle within `±1 CSS px` at `1918×863`.
- Exit modal matches the `3836×1710 @2x` oracle at `1918×855` CSS: exact legacy scrim, box, type, spacing, actions, gradient and shadow.
- Mobile `320/375/390/430`, tablet `768`, light/dark: full viewport, no horizontal overflow, all controls operable.
- Existing rosary behavioral E2E remains green; focused geometry/copy/dialog-accessibility assertions and screenshot diffs added.
- Focused Playwright, `npm run check:sveltekit`, and browser screenshot comparison pass.

## Unresolved Questions

None.
