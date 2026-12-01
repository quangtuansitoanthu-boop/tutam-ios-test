# Phase 3 — PDF parity and validation

## Files

- `src/lib/components/reader/PdfCanvasReader.svelte`
- `src/lib/components/reader/DownloadGate.svelte`
- `src/lib/components/library/ReaderBoundary.svelte`
- `tests/component/reader/reader-phase5.test.ts`
- `tests/e2e/reader-admin-books.spec.ts`

## Implementation

1. Keep PDF chrome separate from `ReaderToolbar`: no EPUB group; retain the verified `43px + 49px` back/control stack and PDF group separators only where live shows them.
2. Port `pdfZoom`/`pdfFitWidth`: 5% button steps, `50–400%` clamp, current-point/center anchoring, `100%` Fit display, crisp rerender, and no overlapping render tasks.
3. Port `pdfTogglePageBookmark`, `pdfOpenBookmarkList`, `pdfJumpToPage`, and `pdfRemoveBookmark`: active control state, sorted page list, smooth jump (or auto under reduced motion), focus-safe panel, and exact add/remove/delete toasts.
4. Port `pdfOpenDocument` feedback: progress, load failure, persisted scroll/page restoration, and `📖 Tiếp tục từ vị trí đã đọc` notification without duplicate scroll listeners across reopen cycles.
5. Route PDF share/download through shared feedback. Preserve the access gate; authenticated download emits loading then success, fetch failure opens the legacy save fallback and announces it.
6. Apply live control motion (`150ms` hover/border/active feedback) and modal/toast motion; disable it under reduced motion. Keep page status `aria-live`, bookmark `aria-expanded`, visible focus, and keyboard Escape/back behavior.

## Automated validation

- Component contracts: one shared toast, no normal dividers, EPUB predicate, exact messages, reduced-motion CSS/JS branch, PDF bookmark/download callbacks.
- Desktop E2E: text → close → PDF → close → EPUB sequence has no SQLite/browser error, stale listener, lost modal, or focus leak.
- PDF E2E: zoom `100→105→100`, Fit, bookmark add/list/jump/delete, reopen/resume toast, share fallback, guest and authenticated download.
- Visual geometry at production viewport: normal toolbar `78px`, PDF controls `49px`, existing control/group widths within `±1px`; compare default/hover/active/toast crops.
- Responsive E2E at `320`, `375`, `768`, and desktop; light/dark; reduced motion.
- Run `npm run check:sveltekit`, `npm run build:sveltekit`, focused component/E2E tests, then `npm run test:rewrite`.

## Release gate

Do not call parity complete until browser comparison against live confirms: normal reader has no divider, EPUB is visible on the same real book, both reader types show the same action feedback/animation, and reduced-motion behavior is stable.
