---
title: "Reader interaction parity with live quangtu.vn"
status: pending
priority: P1
created: "2026-08-01"
tags: [sveltekit, reader, pdf, epub, motion, notifications]
---

# Reader interaction parity with live quangtu.vn

## Outcome

Port the complete live reader interaction contract into the SvelteKit rewrite: the normal reader has no visual dividers, real books always expose `TẢI VỀ / EPUB`, and text/EPUB/PDF actions reproduce production state changes, motion, and toast feedback without breaking the shared login overlay.

## Source priority

1. Live `https://quangtu.vn` plus the user's 2026-08-01 captures are the visual/behavioral oracle.
2. `src/scripts/main-application.js` defines action semantics and messages.
3. `index.html` and `src/styles/main.css` provide geometry/motion tokens only where they agree with live.
4. The stale legacy `.reader-bar-sep` markup does **not** override the confirmed live rule: no dividers in the normal/EPUB toolbar. PDF group separators remain a separate production contract.

## Legacy contract to port

| Concern | Legacy functions/events/styles |
|---|---|
| Open/feedback | `openModal`, `showToast`; `.modal` + `modalUp .28s cubic-bezier(.34,1.2,.64,1)`, `.toast.show` + `.25s` opacity/translate |
| Reading settings | `applyAllReadSettings`, `changeReaderFontSize`/`applyReaderFont`, `toggleBoldRead`/`applyBoldRead`, `quickSetReadBg`/`_applyReadBg`; `.rbar-fs-btn:active` scale `.92`, `.reader-bg-swatch-btn:hover` scale `1.1`, active ring |
| Text bookmark/share/TTS | `toggleBookmark`, `updateBookmarkUI`, `toggleTTS`, `shareArticle`; `.rbar-bookmark.bookmarked`, `.bm-ribbon-wrap.visible`, `ribbonDrop .4s`; `voiceschanged`, utterance `onstart/onend/onerror` |
| EPUB | `downloadCurrentEbook`; visible only for non-PDF books, login gate first, then preparing/success/error toast |
| PDF | `pdfOpenDocument`, `pdfZoom`/`pdfFitWidth`, `pdfTogglePageBookmark`, `pdfOpenBookmarkList`, `pdfJumpToPage`, `pdfRemoveBookmark`, `downloadCurrentPdf`; `.pdf-tb-btn` hover/active; scroll/wheel/touch/page-observer events |
| Auto-scroll | `toggleAutoScroll`, `changeAutoScrollSpeed`, `stopAutoScroll`; `requestAnimationFrame`, manual `wheel`/`touchstart` cancellation |

## Phases

| Phase | Deliverable | Status |
|---|---|---|
| 1 | [Shared motion and notification contract](./phase-01-shared-motion-and-notification-contract.md) | Pending |
| 2 | [Normal reader and EPUB parity](./phase-02-normal-reader-and-epub-parity.md) | Pending |
| 3 | [PDF parity and validation](./phase-03-pdf-parity-and-validation.md) | Pending |

## Acceptance criteria

- Normal/EPUB toolbar contains no `.toolbar-separator` elements or visible 1px group rules; its production geometry otherwise stays unchanged.
- A non-PDF article with `hasTableOfContents === true` or `volumeCount > 0` always shows `TẢI VỀ / EPUB`; ordinary text and PDF do not.
- Font size (`13–45px`, 1px steps), bold, paper background, bookmark, TTS, share, auto-scroll, EPUB, PDF zoom/fit/bookmarks/share/download all match live states and persistence keys.
- Toast text, duration (`3s`, error `5s`), restart behavior, stacking, and slide/fade motion match production and are announced without moving focus.
- Both reader types use the `280ms` modal entrance; bookmark ribbon and control press/hover motion match live; `prefers-reduced-motion` removes nonessential animation and smooth scrolling while preserving final state/feedback.
- Guest download opens the single shared login without closing the text, EPUB, or PDF reader; closing login restores focus to the triggering download button.
- Focused component/E2E suites, `npm run check:sveltekit`, `npm run build:sveltekit`, and `npm run test:rewrite` pass.

## Unresolved questions

None. Live behavior and the latest user correction supersede stale separator evidence in the checked-in legacy markup.
