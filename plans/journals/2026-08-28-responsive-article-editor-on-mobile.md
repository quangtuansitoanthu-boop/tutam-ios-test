---
title: Responsive article editor on mobile
date: 2026-08-28
summary: Separated the article modal scroll body from its action footer and added mobile regression coverage.
---

# Responsive article editor on mobile

## What happened

The mobile article modal used the full form as its scroll container while the save footer was sticky inside that same container. After the richer Tiptap editor increased the content height, the footer could paint over labels, the editor canvas, and its status bar.

## Decision

`ArticleAdminModal.svelte` now gives the metadata columns, divider, and editor an explicit `.article-admin-body` wrapper. The form is a bounded flex column; only the body scrolls on mobile, while the footer remains a separate flex item with safe-area padding. Desktop keeps the two-column resizable grid. Mobile close and action controls keep a 44px minimum target.

The Playwright regression runs at 320px and 375px, which are stricter than the 390px reference screenshot, and checks body/footer geometry, editor containment, page overflow, and action height.

## Verification

- `svelte-check`: 0 errors and 0 warnings.
- Focused editor/admin tests: 17 passed.
- Production build: passed.
- Playwright discovery: passed; local Chromium rendering was blocked by the macOS sandbox before browser launch, so the browser test remains assigned to CI.
- Independent code and UX review: no findings.

## Next steps

Ship through the existing production workflow and confirm the CI browser shard and deployment verification succeed.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
