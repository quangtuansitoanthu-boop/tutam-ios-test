---
phase: 3
title: "Visual and regression validation"
status: pending
priority: P1
dependencies: [1, 2]
---

# Phase 03 — Visual And Regression Validation

## Overview

Prove desktop screenshot parity, mobile safety, interactions, and no regression to the surrounding Tu Tập flow.

## Requirements

- Functional: automate geometry and interaction contracts, then compare a deterministic capture with the supplied oracle.
- Non-functional: stable font loading, no private screenshot committed, focused-first verification, no weakened regression assertions.

## Architecture

Unit tests cover controllers/storage; route-level Playwright owns geometry, responsive, accessibility, and lifecycle proof; local ImageMagick comparison is the pixel calibration gate.

## Related Code Files

- Modify: practice unit tests, `tests/e2e/tu-tap.spec.ts`, and mobile/visual E2E only if shared coverage is clearer.
- Create: optional Playwright helper/fixture owned by tests; no production fixture or committed private oracle.
- Delete: none.

## Implementation Steps

1. Extend focused unit contracts before changing visual assertions.
2. Add deterministic desktop/mobile Playwright setup and geometry/interactions below.
3. Run local screenshot overlay/RMSE comparison after fonts settle.
4. Run focused gates, then Svelte check/build and surrounding Tu Tập regressions.

## Automated Tests

### Unit

- Extend `tests/unit/practice/practice-auto-scroll.test.ts`: `.25/.5/1/2`, live speed change, manual-control exclusion, bottom/hidden/destroy stop.
- Extend `tests/unit/practice/practice-interactions.test.ts`: restored FAB clamp/snap at desktop and `320×812`; panel clicks never initiate drag.
- Retain `tests/unit/practice/storage.test.ts`: `tt_fs`, `tt_practice_bg`, `tt_practice_bold`, `ttr_fab_pos` round-trip and bounds.
- Do not change content sanitizer expectations in `content-rendering.test.ts`.

### Playwright (`tests/e2e/tu-tap.spec.ts`)

Use a deterministic routed article matching the CleanShot title/chapter and wait for `document.fonts.ready`.

1. Desktop `1908×862` light/cream geometry:
   - session fills viewport width; header `y=0,h=58`; toolbar `y=58,h≈45`; paper begins at `≈103`.
   - reading column `w=680,x=614`; top padding `32`; title Lora and content Bookerly/Lora at saved `15px`, line-height `2.1`.
   - header title/badge, ruled texture, glow, divider, four swatches, speed `Chậm`, and expanded left FAB are visible.
   - FAB default `left≈12`, vertically centered as a group; control diameters `46/58`; plus/count/minus order matches oracle.
2. Interaction matrix:
   - A−/A+ clamp and persist; bold pressed state and descendant weight; all backgrounds and reload persistence.
   - scroll start/stop label, speed select, manual stop, bottom stop, exit cleanup.
   - count `0→1→0`, zero clamp, live badge copy; mõ/music active dot/dialog/cleanup.
   - FAB collapse/expand, drag/snap/persist; chapter next/prev and body title.
3. Mobile `320×812` and `375×812`:
   - `scrollWidth <= clientWidth + 1` for page; toolbar itself scrolls horizontally.
   - header controls remain visible, title ellipsizes, content uses 24px gutters, FAB stays viewport-safe.
   - 44px effective touch targets; focus order follows header → toolbar → content → floating controls.
   - repeat with bottom nav visible and mini-player active; neither hides controls/final content.
4. Regression:
   - preview geometry and no-preview-toolbar assertion stay green.
   - start/cancel/exit/no-forced-log, chapter preload, audio chooser, rosary, catalog, and tracker tests stay green.

## Pixel Comparison

1. Capture only after fonts and routed content settle at `1908×862`, DPR 2, light theme, `tt_fs=15`, `tt_practice_bg=cream`, bold off, count zero, FAB default/open.
2. Compare the Playwright capture against the supplied `3816×1724` CleanShot using an alpha overlay and ImageMagick `compare`; inspect header/toolbar baselines, column x/width, line wrapping, rule spacing, and FAB centers.
3. Geometry tolerance: fixed bars/column/control sizes ±1 CSS px; font raster/color RMSE documented separately because browser/OS antialiasing varies.
4. Keep the private CleanShot outside the repo; attach the generated capture/diff to the local test report. Commit structural assertions, not an environment-bound binary.

## Commands

```bash
npx vitest run --config tests/unit/practice/vitest.config.ts
npx playwright test tests/e2e/tu-tap.spec.ts --config tests/e2e/playwright.config.ts --project desktop-1440-light
npx playwright test tests/e2e/mobile-layout.spec.ts --config tests/e2e/playwright.config.ts
npm run check:sveltekit
npm run build:sveltekit
```

## Exit Criteria

- [ ] Focused tests pass at desktop + both narrow widths; full Tu Tập E2E stays green.
- [ ] Screenshot overlay shows no structural drift; any font-rendering-only residual is recorded with metric.
- [ ] No horizontal page overflow, obscured controls/content, console errors, or accessibility regression.

## Risk Assessment

- OS font rasterization makes raw pixel equality unstable; geometry is ±1 CSS px and color/font residual is documented via RMSE.
- External CleanShot path is local-only; CI relies on structural assertions unless a reviewed portable baseline is later approved.

## Unresolved Questions

None.
