# Reader, Practice, Font, and PDF Fixes

**Date**: 2026-08-09 14:49
**Severity**: High
**Component**: Reader, Tu Tập practice flow, typography tokens, PDF renderer
**Status**: Resolved

## What Happened

We fixed five regressions in one pass: Tu Tập auto-scroll was fighting the site-wide smooth-scroll rule and had to stop on manual input, EPUB export could explode on a real production chapter, app-wide Bookerly typography was leaking old font choices, dark PDF pages were still rendering like bright paper, and the Tu Tập preview could stay half-light in dark mode because the saved cream selector overrode the global theme.

The EPUB failure was the nastiest one. The production chapter from “BÁO ỨNG HIỆN ĐỜI - Tập 8” is 347,123 characters long, and the old ZIP builder was still trying to feed chapter bytes into `Array.push(...spread)`. That is not a strategy, that is a stack trap.

## The Brutal Truth

This was avoidable pain. We had the wrong scroll primitive, the wrong ZIP assembly shape, and stale font assumptions sitting around long enough to become visible regressions. The frustrating part is that the fix was not glamorous: stop trusting browser smooth scroll for animation frames, stop spreading huge buffers into `push`, and stop carrying old font tokens through the shell.

## Technical Details

- `src/lib/browser/practice-auto-scroll.ts` now uses `window.scrollTo({ behavior: 'instant', left, top })` so each frame lands immediately instead of restarting smooth-scroll animation. Wheel, touch, pointer and scroll-key input stop the controller.
- `src/lib/components/reader/epub.ts` now builds ZIP output with `BlobPart` chunks and a `Uint8Array` central directory. That isolates EPUB generation from JavaScript argument limits.
- `src/lib/styles/tokens.css`, `src/routes/+layout.svelte`, and the reader/PDF surfaces now resolve the app font through `var(--font-app)` instead of ad hoc Lora/Bookerly forks.
- `src/lib/components/reader/PdfCanvasReader.svelte` restores the legacy dark paper treatment with black page beds and `invert(1) hue-rotate(180deg)` on canvases.
- `src/lib/components/practice/reader/PracticePreview.svelte` now forces the preview dark under the dark theme while leaving the light preview and active-practice choices intact, so the saved cream selector no longer bleeds through the dark screenshot.
- Review caught a muted helper/summary contrast issue in the practice preview; it was raised from `4.30:1` to about `4.94:1` before landing.
- Verification: the Tu Tập regression test failed before the fix with `rgb(250, 246, 238)` on the dark preview, then passed after the CSS scoping change on desktop for all `3` saved light-paper values: cream, white, and gray. The dark preview also passed at the two mobile viewport baselines, while light cream remained verified. Full unit and build checks passed, and the earlier reader/practice/font gate evidence remains green.
- Review also found one near-timeout 3-paper E2E. That was split into mocked per-paper cases with a WCAG contrast assertion instead of pretending the slow end-to-end path was a good test.
- Release gate also closed cleanly: the user confirmed the Supabase migration was complete, three protected-snapshot-coupled tests were retired, generic migration coverage stayed in place, `npm test` moved from `ENOENT` failures to `88/88` passing, and the production core plus four shards had already passed. The package version is now `1.2.4`.
- Final ship landed in commit `39965c8` for issue `#21`, and production was verified at `5beae6b7-16c3-402b-9de6-bb10342397a7`.

## What We Tried

- Reproduced the Tu Tập auto-scroll behavior against the smooth-scroll shell and confirmed the animation kept getting reset.
- Reworked EPUB packaging to use discrete binary parts instead of one giant spread.
- Removed the font dependency drift from the shell so Bookerly comes from one token path.
- Switched PDF dark mode back to a black-paper inversion path instead of leaving white canvases on a dark background.

## Root Cause Analysis

The root cause was contract drift. The shell-level smooth-scroll rule and the practice auto-scroll loop were fighting each other. The EPUB exporter assumed small inputs and used an unsafe spread pattern that collapses on a real production chapter. Typography drift happened because components kept their own font opinions instead of honoring the shared application token. PDF dark mode lost its legacy inversion contract and regressed to bright-paper behavior.

## Lessons Learned

- If browser scroll is part of animation control, use explicit instant steps and test it with the global shell CSS in place.
- Never spread large binary buffers into `Array.push` when building archives. Use chunked `BlobPart` assembly.
- One font token should own the app. Component-level font exceptions rot quickly.
- PDF dark mode is not cosmetic. It needs a deliberate inversion contract or it will regress into unreadable white paper.
- Wrangler `4.115.0` is still cranky in long local runs; keep the four-shard restart boundary instead of betting on one big ProxyWorker session.

## Next Steps

- Keep the EPUB large-chapter test in place; it now reads the generated chapter back from the stored ZIP entry and validates the central-directory boundary.
- Keep the Tu Tập auto-scroll test exercising manual wheel interruption against the real shell behavior.
- Watch Bookerly delivery risk outside this change. The code still depends on the existing jsDelivr-hosted font declaration, so licensing and CDN availability remain an external concern.
- Keep the release gate history intact so the retired snapshot-coupled tests do not come back as fake coverage.

## Unresolved Questions

- Bookerly distribution licensing and CDN availability are still outside this fix.
