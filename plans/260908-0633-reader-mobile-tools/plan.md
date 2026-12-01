---
title: Reader mobile tools and PDF bookmarks
status: completed
---

# Reader mobile tools and PDF bookmarks

Accepted design: user approved removing the PDF scrubber in favor of an explicit page input; mobile PDF/ebook tools open from a floating labeled button in a vertical panel; bookmark save and list remain separate and visible. Preserve desktop functionality, stored reading/bookmark data, zoom/pinch, speech, offline/download and comments. No deployment, server/API/schema changes, or unrelated audio edits.

Evidence: Svelte/TypeScript; owners PdfCanvasReader.svelte, ReaderToolbar.svelte, ReaderBoundary.svelte. PDF range oninput navigates immediately inside a horizontal overflow toolbar. Bookmark panel is its absolute child below its bottom; native Chromium at 375px confirmed overflow-y:auto clips the panel and prevents hit testing. Ebook hides action labels at mobile width. Existing e2e tests save/remove but do not open the PDF bookmark list.

Implementation plan (reviewed against accepted design): shared responsive tools wrapper with mobile toggle, vertical controls, close/Escape/focus return; explicit validated PDF page form; bookmark list outside overflow with labeled controls and reachable rows; preserve desktop layout. Existing reader modal owns global focus containment. Mobile tools must not overlap comment button or hide the page permanently.

Acceptance: 375px PDF and ebook show Tools closed initially, all labeled controls reachable when opened, Escape closes tools without closing reader, bookmark list rows can be clicked, explicit page submit navigates without range, no loss of existing bookmarks or desktop controls.

- [x] Diagnosis and accepted design.
- [x] Implement scoped components and regression tests.
- [x] Focused browser/core verification and local review.
- [x] Record outcome; production unchanged.

Results: shared mobile ReaderToolsPanel, explicit validated PDF page form, unclipped bookmark region and scoped Escape handling implemented. Existing desktop toolbar remains. Outer reader focus containment now excludes CSS-hidden controls and includes input/textarea controls. Secondary PDF panels hide mobile tools so they remain reachable.

Verification: 55 focused tests passed; full core 1,015 passed, build successful, typecheck 0 errors with 26 pre-existing editor CSS warnings. Reader/admin/default/mobile browser suite 23 passed; after sticky header stacking adjustment, 5 final mobile/bookmark/orientation/speech tests passed. Browser screenshot review confirmed labeled controls, separate comment trigger, clickable bookmarks, and persistent close header. The bookmark regression uses reduced motion so it does not click during the existing smooth page scroll transition.

Review: acceptance checked against source, browser actions and screenshot evidence. No API, storage key, database or download authorization changes. Source-string tests for the old scrubber intentionally updated to the approved explicit-submit contract. No production mutation, commit, push or deployment. Local E2E servers cleaned up. Physical iPhone/Safari verification remains a release check, not claimed by Chromium viewport tests.
