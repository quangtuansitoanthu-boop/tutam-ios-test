---
phase: 2
title: "Restore shell and toolbar parity"
status: pending
priority: P1
dependencies: [1]
---

# Phase 2: Restore shell and toolbar parity

## Overview

Reproduce the production reader’s fixed top anatomy and toolbar state machine while preserving SvelteKit modal, storage, auth, and accessibility contracts.

## Requirements

- Functional: persistent back row; desktop close control; mobile toolbar overflow access; four auto-scroll speeds; start/stop/manual-interrupt/end behavior.
- Visual: production row heights, separators, labels, 36px visual controls, three light swatches, white light default, and matching warm neutral borders/colors.
- Accessibility: semantic buttons/select, labels, visible focus, effective hit areas ≥44px, reduced-motion-safe feedback, and no content hidden under fixed rows/safe areas.

## Architecture

`ReaderBoundary.svelte` owns reader state, background normalization, scroll element, and back/close behavior. `ReaderToolbar.svelte` owns control rendering and mobile horizontal-scroll affordance. Auto-scroll uses `requestAnimationFrame` with the legacy `0.25/0.5/1/2` px-per-frame scale rather than a fixed interval.

## Related Code Files

- Modify: `src/lib/components/library/ReaderBoundary.svelte`
- Modify: `src/lib/components/reader/ReaderToolbar.svelte`
- Modify: `tests/component/reader/reader-phase5.test.ts`
- Reference only: `src/styles/main.css:1234-1642`, `src/styles/main.css:3763-3798`
- Reference only: `src/scripts/main-application.js:5824-5892`

## Implementation Steps

1. Show the back row at all breakpoints with production gold label/border; route it chapter → TOC when a chapter is open and TOC/ordinary → close otherwise.
2. Keep the toolbar immediately below it, `flex: 0 0 auto`, minimum 68px, horizontal on narrow widths, with production group/separator spacing and desktop-only terminal close group.
3. Normalize no-saved-value background to `white` in light theme and `dark` in dark theme; preserve `tutam_read_bg`; expose only theme-compatible swatches and keep reader text tokens independent from shell theme.
4. Add auto-scroll active state (`Dừng`/pause), speed `<select>` (`Rất chậm`, `Chậm`, `Vừa`, `Nhanh`), frame-rate-independent motion, bottom stop, and cancellation on wheel/touch/pointer/manual navigation.
5. Add/update mobile scroll arrows or equivalent visible affordance only when the toolbar overflows; keep keyboard and touch scrolling native.
6. Preserve bookmark, TTS, share, and conditional DownloadGate callbacks; verify no toolbar action shifts surrounding layout on active/pressed states.

## Success Criteria

- [ ] Desktop content begins below the back row and toolbar; the 820px reader stays centered.
- [ ] Light first-open state is white with three light swatches; dark state exposes dark paper without unreadable mixed tokens.
- [ ] Auto-scroll honors all four speeds, stops correctly, and announces active state through text/ARIA.
- [ ] Desktop close remains at far right; mobile relies on the persistent back row and never loses controls off-screen.

## Risk Assessment

Persisted cream/dark values can make an implementation look wrong even when CSS is correct. Tests must control storage, while runtime migration normalizes only incompatible or missing values and never discards a valid user choice.
