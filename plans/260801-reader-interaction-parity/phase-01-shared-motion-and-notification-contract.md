# Phase 1 — Shared motion and notification contract

## Scope

Create one reader-owned feedback channel used by `ReaderBoundary.svelte`, `ReaderToolbar.svelte`, `PdfCanvasReader.svelte`, and `DownloadGate.svelte`. Do not create competing local toasts or reuse the login modal as feedback.

## Files

- Create `src/lib/components/reader/ReaderFeedbackToast.svelte`.
- Create a small typed helper only if needed, e.g. `src/lib/components/reader/reader-feedback.ts`.
- Update `src/lib/components/library/ReaderBoundary.svelte` to own feedback state/timer and modal entrance.
- Update `src/lib/components/reader/DownloadGate.svelte` to report login, preparing, success, fallback, and failure without changing the existing `quangtu:login-required` contract.

## Implementation

1. Port `showToast(msg)`: replace current message, clear the prior timer, show for `3000ms` or `5000ms` when message begins with `❌`; keep the toast above reader and login layers.
2. Render a stable live region (`role="status"`, `aria-live="polite"`, `aria-atomic="true"`) and use a separate assertive path only for actionable errors. Feedback must never receive focus.
3. Port `.toast`/`.toast.show`: bottom-center, brown pill, opacity + `translateY(10px → 0)`, `250ms`; use the legacy mobile safe-area offset.
4. Port `modalUp`: `280ms cubic-bezier(.34,1.2,.64,1)` on `.reader-modal` whenever a text/EPUB/PDF reader opens. Keep the content interactive during animation.
5. Add a shared reduced-motion check. Under `prefers-reduced-motion: reduce`, remove modal/toast/control/ribbon transitions and replace JS `behavior:'smooth'` with `'auto'` for toolbar, chapter, bookmark, and PDF jumps.
6. Preserve nested-login invariants: reader remains mounted/inert, body stays locked, toast does not dismiss the reader, and focus returns to `DownloadGate`.

## Exact messages to preserve

- Bookmark: `✓ Đã đánh dấu trang!`, `Đã bỏ đánh dấu trang`.
- Share fallback: `Đã copy link bài viết!`; failures retain legacy copy error wording.
- TTS errors: unsupported/no content messages from `toggleTTS`.
- EPUB: `📖 Đang tạo file EPUB...`, then `✓ Đã tải về "<name>.epub"` or explicit failure.
- PDF: load/resume/bookmark/delete/download messages from `pdfOpenDocument`, `pdfTogglePageBookmark`, `pdfRemoveBookmark`, and `downloadCurrentPdf`.

## Validation

- Fake-timer component tests prove replacement, restart, 3s/5s dismissal, live-region semantics, and no focus theft.
- E2E verifies the modal animation name/duration/easing and immediate final state with reduced motion.
- Login-overlay E2E proves reader continuity and focus restoration for EPUB and PDF.

## Risks

- Do not emit success before a download is actually triggered.
- Native `navigator.share` cancellation is silent in legacy; do not show a false failure toast.
