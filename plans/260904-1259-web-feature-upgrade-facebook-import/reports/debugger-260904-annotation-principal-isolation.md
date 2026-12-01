# Private reader principal isolation - Investigation Report

## Executive Summary

- **Issue:** Reader annotations, reading resumes, and the practice dashboard retained account A state during an authenticated A→B switch.
- **Impact:** A private note/resume/dashboard could remain visible or clickable until a later request settled; stale A work could overwrite B/guest state, and interim B reading writes could reuse A's revision/location.
- **Root cause:** Components changed the client session before synchronously clearing the rendered state, while several async owners checked only content/request generations or did not check a principal generation at all.
- **Status:** Resolved in the owned reader, annotation, quote, PDF, and practice-dashboard surfaces.
- **Fix:** Added a shared principal token/generation guard, synchronous private-state resets, stale result/write fencing, progress readiness gates, and fail-closed dashboard reload behavior.

## Timeline

- **16:29** - Traced session change listeners and async result publication across the owned surfaces.
- **16:35** - Captured RED evidence: the new lifecycle module was absent and all five initial component contracts failed.
- **16:36–16:42** - Added principal generation fencing, synchronous resets, dashboard query removal/reload, and reader/PDF progress gates.
- **16:43** - Focused reader/library/practice suite passed: 68/68 tests.
- **16:44** - Full unit suite passed: 437/437 tests; `svelte-check` remained at 0 errors and the 26 known CKEditor warnings.
- **16:52** - Reproduced the residual PDF startup race with a deferred A session lookup that resolved after an A→B transition.
- **16:53–16:55** - Fenced storage-principal discovery and every offline refresh publication by principal token, request generation, and expected principal; the focused reader/Facebook suite passed 61/61 tests and `svelte-check` remained clean.

## Technical Analysis

### Confirmed failure paths

1. `ReadingAnnotations.svelte` assigned the awaited A list before checking `loadGeneration`; a late A result could repaint highlights after a switch.
2. `PdfAnnotations.svelte` fenced loads by request number but retained A text, annotations, editor, selection, and open panel until B's request completed.
3. `trich-dan-cua-toi/+page.svelte` retained A quote/source/filter/editor state while B loaded; stale write callbacks could also republish cached state.
4. `ReaderBoundary.svelte` canceled only the pending writer. It retained A `progressRevision`, pending resume, chapter, and scroll while B `getProgress` was unresolved.
5. `PdfCanvasReader.svelte` changed the reading client before resetting A's page/revision/scroll, did not fence `readTypedProgress`, and allowed interim scroll scheduling.
6. `PracticeProgressDashboard.svelte` returned early for every authenticated session event, including A→B. A's SSR fallback, personal queries, profile controls, and campaign mutations remained active.
7. `PdfCanvasReader.svelte` awaited its initial browser-session lookup without capturing the reader principal generation. A delayed startup lookup could therefore restore A's storage namespace after the session event had already selected B; its newer offline refresh could then win the request-generation race.

### Fix boundaries

- `private-reading-principal-lifecycle.ts` identifies authenticated principals and invalidates captured tokens only when the principal changes. Same-account CSRF refreshes remain current.
- All three annotation owners clear annotations, errors, drafts/editors, notes, selection, and panel/loading state before installing the next session. Async load/save/delete callbacks publish only with a current principal token.
- Inline highlight DOM is synchronously unwrapped on principal change. PDF annotation panels close and discard their selectable text.
- Text and PDF readers cancel pending writers/timers, clear A resume/revision/location, and reject stale A/B progress results and delayed animation-frame resumes.
- Text/PDF automatic progress writes remain disabled until the new principal's progress request has settled and its resume has been applied. Interim B scroll therefore cannot use A's revision or location.
- PDF startup storage discovery returns no principal when its captured lifecycle token is stale. Offline reads and version probes publish only while their request generation, principal token, and expected storage namespace all remain current; startup retries the currently selected namespace after a principal race without backdating trust to the stale lookup.
- The practice dashboard immediately disables its personal queries/actions and removes A's progress and principal-specific campaign cache. Logout keeps the login redirect; authenticated mismatch uses a same-origin reload for fresh B SSR data. The transition DOM contains no A data or clickable A actions.

### Retry and failure behavior

- A delayed A response after A→B/guest is ignored even when the reading client returns its captured A cache.
- A B failure followed by a guest switch cannot publish B's error or fallback state into the guest surface.
- Same-principal credential refresh does not discard valid state or invalidate in-flight work.
- A failed current-principal progress request enables new writes only after the failure is known; it never falls back to the previous principal's revision/location.

## Evidence

### RED reproduction

`npx vitest run --config tests/unit/vitest.config.ts tests/unit/reading/private-reading-principal-lifecycle.test.ts tests/component/library/reader-principal-isolation.test.ts`

- Lifecycle suite failed to import the absent guard.
- 5/5 initial source contracts failed: inline annotations, PDF annotations, My Quotes, ReaderBoundary, and the practice dashboard.
- Source inspection separately confirmed the same unfenced `readTypedProgress`/interim-scroll sequence in `PdfCanvasReader.svelte`; its regression was added to the same deterministic lifecycle suite.
- The residual PDF test then failed 1/4 because the production `resolvePdfStoragePrincipal` boundary did not yet exist. Its deferred A lookup resolved after the guard selected B, proving the exact startup ordering without sleeps.

### GREEN verification

- Focused: `npx vitest run --config tests/unit/vitest.config.ts tests/unit/reading/private-reading-principal-lifecycle.test.ts tests/component/library/reader-principal-isolation.test.ts tests/component/reader/reader-phase5.test.ts tests/component/library/library-components.test.ts tests/component/practice/practice-community.test.ts` → 5 files, 68 tests passed.
- Full unit/component: `npm run test:unit` → 82 files, 437 tests passed.
- Static/Svelte: `npm run check` → 0 errors, 26 known unused-selector warnings, all in `ProfessionalRichTextEditor.svelte`.
- Production compilation: `npm run build` → passed; emitted only the same CKEditor selector warnings and the existing large-chunk advisory.
- Residual focused verification: `npx vitest run --config tests/unit/vitest.config.ts tests/component/library/reader-principal-isolation.test.ts tests/component/reader/reader-phase5.test.ts tests/unit/reader/pdf-offline-storage.test.ts tests/unit/reading/private-reading-principal-lifecycle.test.ts tests/component/facebook-import-settings.test.ts` → 5 files, 61 tests passed.
- Current full unit/component suite: `npm run test:unit` → 85 files, 455 tests passed.
- Frontend verification method: deterministic project-native Vitest component contracts plus Svelte compilation. Visual screenshot testing was not used because the defect is a sub-request principal race, not a stable visual layout state.

## Unresolved Questions

- None in the owned scope.

Status: DONE
Summary: Principal changes synchronously remove account A private UI, fence stale async work, block unsafe progress writes, and prevent a delayed PDF startup/offline lookup from restoring A's namespace after B is selected.
Concerns/Blockers: None; no commit, deploy, remote database, or secret access performed.
