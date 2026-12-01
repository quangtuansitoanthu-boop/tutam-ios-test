# Reader E2E failures - Investigation Report

## Executive Summary

- **Issue:** Three `reader-admin-books.spec.ts` assertions failed after the principal-scoped reading and responsive PDF work.
- **Impact:** Full Playwright verification reported three reader failures; the underlying reader flows remained functional.
- **Root cause:** All three failures asserted retired storage/layout contracts. No reader product regression was found.
- **Status:** Resolved in focused E2E coverage.
- **Fix:** Assert principal-scoped bookmark/progress data, account-switch isolation, cover-first spread geometry, and observable PDF teardown/resume behavior.

## Technical Analysis

### Findings

1. **EPUB bookmark failure — stale test.**
   - Reproduction returned `undefined` for `id`, `chapIdx`, `chapTitle`, and `scrollTop` at the origin-wide `tutam_bookmarks_v1` key.
   - `createReaderBookmarkAdapter` copies a legacy envelope once to anonymous storage, then reads/writes only `principalStorageKey(principal, "tutam_bookmarks_v1")`.
   - Updated coverage asserts the anonymous scoped value, confirms no new global write, and switches anonymous → account A → account B → anonymous to prove isolation in the rendered reader.
   - Typed automatic progress is now the reopen authority. After the reader backs from the chapter to the table of contents, reopening correctly shows that latest progress; the fixed bookmark ribbon still restores `Phẩm Hai` at scroll offset `420`.

2. **PDF geometry failure — stale test.**
   - The obsolete assertion compared the whole `.pdf-pages` bed with one canvas and measured a `753px` difference.
   - Desktop auto layout intentionally builds `[1]` then `[2, 3]`: cover first, followed by a two-page spread.
   - Updated coverage asserts the spread class, two spread containers, one cover page, paired pages 2/3, both rendered canvases, equal page widths, and the configured `8px` gutter filling the spread.

3. **PDF lifecycle persistence failure — stale test.**
   - The viewer accepted the requested scroll and the pre-close `scrollTop > 10` assertion passed.
   - Failure occurred only after close when the test read origin-wide `tutam_pdf_bookmarks_v1.lastScrollY`. Automatic writes to that envelope are intentionally retired; typed `quangtu_reading_progress_v1` is the sole progress writer.
   - Updated coverage asserts the scoped typed PDF progress, verifies the global legacy key remains unwritten, reopens at the persisted offset with resume feedback, confirms `.pdf-shell` is removed after close and after opening the EPUB, and retains the page-error assertion.

### Source evidence

- `src/lib/browser/principal-storage.ts`: deterministic principal namespace and explicit legacy/adoption boundaries.
- `src/lib/browser/reader-bookmarks.ts`: principal-scoped compatibility adapter; no parallel global write.
- `src/lib/components/reader/pdf-reading-model.ts`: cover-first spread pairing and canonical pages.
- `src/lib/components/reader/PdfCanvasReader.svelte`: typed progress-only automatic persistence and teardown cancellation/destroy sequence.
- `tests/e2e/reader-admin-books.spec.ts`: updated browser contract assertions.

## Verification

- Initial focused reproduction: `3 failed` with the reported undefined bookmark, `753px` geometry delta, and zero legacy `lastScrollY`.
- Final focused Playwright run: `3 passed (20.7s)` for bookmark, desktop geometry, and close/reopen lifecycle cases.
- Nearby unit suites: `7 files passed`, `32 tests passed` covering principal storage, reader bookmarks, PDF reading model, reading activity, PDF offline/text/TTS.
- Nearby component suites: `2 files passed`, `54 tests passed` covering reader phase contracts and library components.
- `git diff --check -- tests/e2e/reader-admin-books.spec.ts`: clean.

## Unresolved Questions

- None.
