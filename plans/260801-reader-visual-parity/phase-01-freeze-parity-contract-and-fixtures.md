---
phase: 1
title: "Freeze parity contract and fixtures"
status: pending
priority: P1
dependencies: []
---

# Phase 1: Freeze parity contract and fixtures

## Overview

Remove false diffs caused by comparing two different articles. Establish deterministic ordinary-article, TOC-book, chapter, and dark-reader states before changing UI.

## Requirements

- Functional: seed or intercept stable category/date/author, 27 chapter summaries, view total `37` before increment, empty comments, and authenticated/guest download states.
- Non-functional: clear reader storage or explicitly seed `15px`, non-bold, white/light paper; wait for `document.fonts.ready` plus chapter/view/comment responses.
- Classification: record content and conditional controls are data-dependent; component structure, placement, formatting, and interaction are implementation defects.

## Architecture

Use the local D1 E2E fixture for true API flow. Keep a small route-intercept option only for deterministic error/loading cases. Capture the production article and rewrite fixture in the same state: TOC root, scrollTop `0`, light theme, no open nested dialog.

## Related Code Files

- Modify: `tests/e2e/fixtures/local-runtime-seed.sql`
- Create: `tests/e2e/reader-visual-parity.spec.ts`
- Reference only: `index.html`, `src/styles/main.css`, `src/scripts/main-application.js`
- Reference only: the two supplied CleanShot PNGs

## Implementation Steps

1. Extend the E2E reader seed with a representative long author, 27 ordered chapters, stable summaries, and `luot_xem.so_luot = 37`; retain the existing ordinary and two-chapter cases.
2. Add helpers that seed reader localStorage before navigation and wait for chapter, view, comments, and font completion without arbitrary sleeps.
3. Define a state matrix: ordinary article (no TOC/EPUB), TOC root (TOC/EPUB), opened chapter (chapter navigation/content), guest download (lock), and dark reader.
4. Record target geometry from legacy CSS and screenshot: 48px back row, ≥68px toolbar, 820px body, 40px/30px desktop body padding, white scroll surface, fixed comment action.
5. Attach current and target screenshots to the test/report output; do not turn differing copy or record length into CSS assertions.

## Success Criteria

- [ ] The same structural data state can be reproduced locally on every run.
- [ ] TOC/EPUB/view/comment assertions state whether their source is API data or UI code.
- [ ] Screenshot capture occurs only after deterministic settling and at scrollTop `0`.
- [ ] Legacy production files remain unchanged.

## Risk Assessment

Dynamic view increments and external fonts create noisy screenshots. Seed the pre-increment count, assert the POST response, wait for fonts, and use geometry assertions alongside pixels.
