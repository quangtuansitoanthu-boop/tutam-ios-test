---
title: Reader mobile tools and PDF bookmarks
date: 2026-09-07
summary: Replaced mobile toolbar swiping with labeled tools and repaired clipped PDF bookmark access.
---

# Reader mobile tools and PDF bookmarks

## What happened
PDF page scrubber reacted to accidental swipes; its bookmark popover was clipped by the toolbar overflow. Added shared mobile tools panel, explicit page submit, and a bookmark region outside clipping. Preserved existing storage and desktop behavior.

## Verification
Core: 1,015 passed, build successful, 0 type errors with 26 existing CSS warnings. Browser: 23 reader/admin/default/mobile tests plus 5 final targeted tests passed. Screenshot review caught and resolved sticky header stacking. Reduced-motion bookmark test avoids acting during the existing smooth-scroll transition.

## Next
Local implementation only; no commit, deploy or production writes. Physical Safari/device check remains for release. AgentWiki publish skipped.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
