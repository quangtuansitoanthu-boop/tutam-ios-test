---
title: "Phase 10: Editor audit and Svelte guide rebuild"
status: blocked_external
---

# Phase 10: Editor audit and Svelte guide rebuild

## Overview

Verify the existing CKEditor/smart-paste implementation against real article/chapter workflows, fix only proven regressions, then replace raw guide HTML injection with accessible Svelte sections, search, navigation and editorially reviewable content.

## Requirements

- Audit article/chapter formatting, paste normalization, images, links, lists, tables, headings, preview/split/zoom and mobile containment.
- Every editor change begins with a reproducible case and failing regression test; no framework migration or speculative redesign.
- Remove `guide-page.html?raw`, string slicing and `{@html}` from the guide route.
- Sticky jump bar and instant search navigate/focus/open matching sections/FAQ.
- Document rosary, draggable FAB, Google sync and all newly shipped capabilities.
- Add practical content requested in DOCX: misconceptions/fear, drowsiness/distraction, bowing, 108 bows, dedication texts and five specified FAQ answers; isolate doctrinal copy for named editorial approval.

## Files

- Audit/modify only as proven: `src/lib/components/admin/articles/ArticleContentEditor.svelte`, `src/lib/components/admin/editor/ProfessionalRichTextEditor.svelte`, `paste-cleaner.ts`, `src/lib/domain/content-sanitizer.ts`, chapter editor helpers.
- Replace `src/routes/huong-dan/+page.svelte`, `src/lib/content/guide-page.html`, `src/lib/styles/guide-page.css` with section data/native Svelte components under established content/component conventions.
- Update editor unit/component/E2E tests and guide/library accessibility/E2E tests.
- Update user-visible docs only after implementation behavior is verified.

## Guide contracts

- Each section/FAQ has a stable ID, title, keywords and structured body; search never relies on unsafe HTML matching.
- A selected search result expands ancestor accordion, moves focus and preserves a shareable hash where appropriate.
- Sticky navigation remains usable at 320px, keyboard and screen reader sizes.
- Editorial status is explicit for doctrinal copy; software instructions can ship independently only if incomplete doctrinal sections are not represented as approved.

## Implementation steps

1. Build an editor behavior matrix from DOCX/current tests and reproduce reported issues with representative Word paste fixtures.
2. Add failing tests and minimal root-cause fixes; run article and chapter regression suites after each change.
3. Model guide sections/FAQs as typed content and build Svelte section/accordion/search/jump components.
4. Port and parity-test sections incrementally behind the native component tree, but keep the legacy render as the only public owner until parity is complete.
5. Atomically switch the route to native Svelte and remove the raw import/string slicing/`{@html}` in the same change; never ship dual public owners.
6. Add new feature instructions and requested practical topics.
7. Run editorial approval pass for doctrinal/safety content and record owner/date outside runtime code.
8. Verify hash navigation, search focus, sticky behavior, no unsafe HTML injection and mobile/a11y.

## Todo

- [x] Audit editor and capture only reproducible failures.
- [x] Add regression tests and minimal fixes.
- [x] Replace raw guide injection with native Svelte data/components.
- [x] Add jump bar, search, FAQ behavior and full requested content.
- [ ] Obtain/document named human editorial approval for doctrinal copy.
- [x] Verify accessibility/responsiveness.

## Success criteria

Article and chapter editors pass the agreed behavior matrix without regressions; guide contains no raw HTML injection/string slicing, search and sticky jumps work accessibly, and every shipped feature has accurate instructions.

## Risks and rollback

- Editor surface is recently stabilized. Revert individual proven fix if it breaks shared behavior; do not reopen migration work.
- Doctrinal wording is product content, not an engineering inference. Keep content data separable and block unapproved claims from publication.
