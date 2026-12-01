---
title: "Phase 3: PDF spread, navigation and visual modes"
status: completed_locally
---

# Phase 3: PDF spread, navigation and visual modes

## Overview

Extend the mature PDF.js reader with responsive two-page spreads, lazy thumbnails, a page scrubber, sepia mode and embedded document outline navigation.

## Requirements

- Desktop/tablet landscape automatically uses a two-page spread; narrow/portrait stays single page.
- Define cover pairing and odd/even last-page behavior; preserve current page, zoom and bookmark semantics.
- Lazy, memory-bounded thumbnail rail plus direct page scrubber.
- Warm/sepia theme that keeps controls/text contrast accessible.
- Resolve `pdfDocument.getOutline()` destinations, including named destinations; show a clear empty-outline state.

## Files

- Modify `src/lib/components/reader/PdfCanvasReader.svelte` and reader toolbar/styles.
- Add focused helpers under `src/lib/components/reader/` only where spread pairing, outline resolution or thumbnail scheduling reduces component complexity.
- Reuse `src/lib/browser/pdf-gesture-controller.ts`, `src/lib/browser/pdf-crop.ts` where applicable; do not duplicate gesture/crop logic.
- Update `tests/unit/reader/pdf-*.test.ts`, `tests/component/reader/reader-phase5.test.ts`, `tests/e2e/library.spec.ts`, `tests/e2e/mobile-layout.spec.ts`.

## UI and state contracts

- Layout mode follows viewport/orientation by default with a temporary user override scoped to the document session.
- A spread has one canonical current-page value so resume/bookmark/share links remain compatible.
- Thumbnail rendering has a bounded concurrency/cache policy and is cancelled when document changes.
- Theme is visual only; it must not mutate source canvas pixels used by annotations/download.

## Implementation steps

1. Extract/test deterministic page-pair calculation including cover and last-page cases.
2. Adapt render/observer/scroll logic to spread containers without double-rendering pages.
3. Add virtualized/lazy thumbnails and scrubber with keyboard and touch operation.
4. Load, flatten and resolve outline destinations with cancellation on document switch.
5. Add sepia tokens/filter and verify contrast/canvas readability.
6. Stress-test page changes, zoom, gestures and memory on representative long PDFs.

## Todo

- [x] Implement and test spread pairing/responsive transition.
- [x] Implement lazy thumbnails and scrubber.
- [x] Implement outline tree and destination navigation.
- [x] Implement sepia mode.
- [x] Verify current bookmarks, crop, comments, share and download remain functional.

## Tests and success criteria

- Landscape desktop/tablet shows correct spreads; phone/portrait shows one page with no overflow.
- Direct thumbnail/scrubber/outline selection lands at the correct canonical page.
- Rapid document/viewport changes cancel stale work and keep memory bounded.
- Sepia, light and dark modes pass contrast and regression checks.

## Risks and rollback

- PDF.js canvases are memory-heavy. Retain lazy page rendering and cap thumbnail resources.
- Each capability is independently feature-detectable; fall back to the existing single-page reader on fatal layout errors.
