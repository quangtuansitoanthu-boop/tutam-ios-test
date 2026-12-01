# Phase 2 — Normal reader and EPUB parity

## Files

- `src/lib/components/reader/ReaderToolbar.svelte`
- `src/lib/components/library/ReaderBoundary.svelte`
- `src/lib/components/reader/DownloadGate.svelte`
- `src/routes/+page.server.ts` only to harden D1 boolean/count normalization if the real-book fixture does not map correctly.
- `tests/component/reader/reader-phase5.test.ts`
- `tests/e2e/reader-admin-books.spec.ts`

## Implementation

1. Remove normal-reader separator markup and `.toolbar-separator` CSS. Keep production group gaps, `78px` desktop height, mobile horizontal access, and the flexible spacer before Close.
2. Centralize the book predicate as `!pdfUrl && (hasTableOfContents || volumeCount > 0)`. Show the EPUB group from that predicate, not from category, chapter-fetch completion, or a transient blob URL.
3. Create/refresh the EPUB blob after chapter load; keep the button visible while preparing and route progress/result through shared feedback. Revoke the previous object URL on article change/destroy.
4. Match legacy reader settings exactly: `13–45px`, 1px increments, `tutam_read_fontsize`, `tutam_read_bold`, `tutam_read_bg`; update display/content synchronously and retain theme-specific swatch filtering.
5. Match control motion: font press scale `.92`; swatch hover scale `1.1`; active swatch gold ring; bookmark pill active state and desktop ribbon `ribbonDrop 400ms cubic-bezier(.34,1.4,.64,1)`.
6. Port bookmark toast/state and ribbon resume behavior; port TTS loading/playing/stopped state, error notifications, sentence highlighting, and automatic scroll-to-current chunk where supported.
7. Port share copy feedback and auto-scroll start/stop/speed/manual-cancel/end-of-document behavior. Font/bold/background changes rely on visible control/content state as legacy does; do not invent noisy success toasts for them.

## Test matrix

| State | Assertions |
|---|---|
| Ordinary text | No divider, no EPUB, font/bold/background persistence, share/bookmark/TTS/auto-scroll feedback |
| Real EPUB (`has_muc_luc=1`) | `TẢI VỀ / EPUB` visible before chapter fetch settles; generated file contains chapters |
| Count-only imported book (`so_tap>0`) | EPUB remains visible as migration fallback |
| PDF | Normal toolbar and EPUB are absent |
| Guest EPUB | Shared login overlays reader; closing restores reader and trigger focus |
| Authenticated EPUB | Access gate runs, file download starts, preparing/success toast sequence is correct |
| Mobile 320/375/768 | All groups reachable horizontally; no page overflow; no divider; effective touch targets remain usable |
| Reduced motion | No modal/ribbon/press/smooth-scroll animation; state and toast remain visible |

## Acceptance

- Latest live capture overlays without vertical group rules.
- EPUB visibility is based on book data and never disappears because chapter/blob preparation is pending.
- Every setting persists across close/reopen and matches the legacy storage contract.
