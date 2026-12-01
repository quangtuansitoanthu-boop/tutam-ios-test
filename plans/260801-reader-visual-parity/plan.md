---
title: "SvelteKit reader visual and functional parity"
description: "Match the rewrite reader to the live legacy reader before cutover."
status: pending
priority: P1
branch: "worktree/sveltekit-full-rewrite"
tags: [sveltekit, reader, visual-parity, accessibility]
blockedBy: []
blocks: [260731-2259-sveltekit-full-rewrite]
created: "2026-08-01T03:58:12.015Z"
createdBy: "ck:plan"
source: skill
---

# SvelteKit reader visual and functional parity

## Outcome

Make the SvelteKit article reader reproduce the production reader anatomy, states, and responsive behavior. Legacy `index.html`, `src/styles/main.css`, and `src/scripts/main-application.js` stay read-only references. Completion is a UI-parity gate for full-rewrite Phase 10.

## Screenshot Contract

- Current mismatch: `CleanShot 2026-08-01 at 10.43.39@2x.png`.
- Production target: `CleanShot 2026-08-01 at 10.44.05@2x.png`.
- Primary comparison viewport: `2048×930`, light theme, 15px reader size, white paper, multi-chapter book at TOC.
- Responsive gates: `390×844`, `375×812`, and `320×812`; also exercise dark theme.

## Parity Gaps

| Type | Gap |
|---|---|
| CSS/layout | Rewrite hides the 48px back row on desktop, so the 68px+ toolbar and 820px body start too high. |
| State/theme | Rewrite defaults to cream and exposes four swatches; production defaults light readers to white, shows three light swatches, and isolates dark paper. |
| Toolbar behavior | Auto-scroll lacks speed selection, running/stopped feedback, manual-scroll cancellation, and end-of-document stop; mobile overflow affordance and close visibility differ. |
| Metadata UI | Category icon, long Vietnamese date, view-count chip, and production wrapping/alignment are missing. |
| TOC UI | Rewrite uses generic stacked cards; target has tinted shell/header, chapter count, numbered rows, summaries, arrows, and helper text. |
| Navigation/comments | Back always closes instead of returning chapter → TOC; chapter bar and floating comment action do not match production. |
| Data-dependent | Title/content/category/date/author, TOC/EPUB presence, chapter count/summaries, view total, and comment length differ with the selected record and API responses; their absence in an ordinary article is not a CSS failure. |

## Phases

| Phase | Name | Status |
|---|---|---|
| 1 | [Freeze parity contract and fixtures](./phase-01-freeze-parity-contract-and-fixtures.md) | Pending |
| 2 | [Restore shell and toolbar parity](./phase-02-restore-shell-and-toolbar-parity.md) | Pending |
| 3 | [Restore article content and interaction parity](./phase-03-restore-article-content-and-interaction-parity.md) | Pending |
| 4 | [Automate responsive visual validation](./phase-04-automate-responsive-visual-validation.md) | Pending |

## Acceptance Criteria

- Production and rewrite are compared with the same article/state; async chapter, view, comment, and font loading is settled before capture.
- At `2048×930`, shell rows, 820px content measure, metadata, title, TOC, and FAB align with the target within ±2 CSS px for asserted geometry.
- Toolbar controls, theme-safe paper selection, back/chapter navigation, TOC, EPUB gate, auto-scroll speeds, share/TTS/bookmark, view count, and comments remain functional.
- Mobile has no page overflow, preserves horizontal toolbar access, safe-area spacing, ≥44px effective targets, visible focus, Escape/close paths, and readable content.
- Focused component/E2E tests, `npm run check:sveltekit`, `npm run build:sveltekit`, and the relevant rewrite suite pass.

## Open Questions

None. Treat production as the approved product contract; use data-state fixtures to isolate visual defects.
