# Audio and automatic-practice E2E failures - Investigation Report

## Executive Summary

- **Issue:** The final Playwright run reported repeated failures in audio resume/mute/header coverage and practice tracker, FAB, navigation, and rosary coverage.
- **Impact:** The browser gate failed even though most affected production contracts were behaving as designed.
- **Root cause:** Resume and FAB fixtures wrote obsolete unscoped local-storage keys; practice tests still expected removed manual logging and three rather than four rosary phrases; album geometry asserted obsolete exact dimensions. The one product defect was that the mobile layout hid the only accessible representation of the mute state.
- **Status:** Resolved in the narrow owning UI and E2E contracts. One final desktop-light geometry rerun was interrupted by a concurrent test runtime taking port 8787; desktop-dark passed the same final assertion and the controller will cover the remaining baseline in its full gate.

## Technical Analysis

### Findings

1. `audio-sync.ts` reads saved positions through `createPrincipalStorage`, while the resume test wrote `tutam_pt_pos_*` after the one-time legacy-copy step had already run. The prompt was correctly absent because the fixture was no longer writing the current anonymous-principal key.
2. The application-wide `M` shortcut worked: controller coverage and desktop Playwright both showed that the player became muted. On viewports below 480px, `.pt-mp-vol { display: none }` removed the mute button and therefore the only accessible mute-state representation from the accessibility tree.
3. The album detail header now contains the supported two-row metadata/action layout. Its measured header was about 107.6px and its action row 37px, while the controls still satisfied their intended minimum size. Exact 105px/34px assertions described an older layout rather than a functional invariant.
4. Phase 6 intentionally removed manual practice entry after automatic evidence producers were introduced. `PracticeTracker` now exposes an automatic badge, read-only legacy history through `Xem mục cũ`, and verified progress through `Tiến độ đã xác minh →` at `/tien-do-tu-tap`.
5. Practice/browser persistence uses principal-scoped storage, so the FAB test's raw `ttr_fab_pos` lookup was stale for the same reason as the audio resume fixture.
6. `ROSARY_PHRASES` intentionally contains four DOCX-required phrases, already protected by unit coverage; the three-option E2E expectation was stale.

### Changes

- Added a visually hidden live status to the persistent audio player so mobile assistive technology receives `Âm thanh đang bật/tắt` after the app-wide mute shortcut.
- Updated audio resume fixtures to derive anonymous keys with the production `principalStorageKey` helper.
- Kept album anatomy checks strict on fullscreen bounds, controls, banner, and compact header/action ranges without pinning obsolete fractional layout output.
- Replaced tracker manual-entry E2E flows with automatic-only assertions, read-only legacy-history coverage, and the verified-progress link contract.
- Updated Tu Tập E2E coverage to use principal-scoped FAB storage, the current history/progress split, and all four supported rosary phrases.

## Verification

- Before fixes, focused reproduction matched the final-suite evidence: audio had 4 failures/2 passes across mobile-light and desktop-light; tracker had 4 failures/0 passes; the three added Tu Tập cases had 3 failures/0 passes.
- Focused cross-project Playwright run after the contract fixes: 21/23 passed. The only two failures were the newly exposed obsolete 34px exact action-row assertion in desktop light/dark; all resume, mute, automatic-tracker, FAB, progress-link, and four-phrase cases passed.
- After replacing that last exact geometry assertion with the owning CSS range, desktop-dark passed. Desktop-light was interrupted before client mount when the separately assigned reader test runtime took port 8787; this was an environment collision, not an assertion failure.
- Nearby audio/practice/principal-storage unit tests: 8 files, 35 tests passed.
- `npm run check`: 0 errors; 26 pre-existing unused-selector warnings in `ProfessionalRichTextEditor.svelte`.
- `git diff --check`: passed.

## Unresolved Questions

- None in product behavior. The controller's next full Playwright gate should supply the missing post-patch desktop-light geometry confirmation.
