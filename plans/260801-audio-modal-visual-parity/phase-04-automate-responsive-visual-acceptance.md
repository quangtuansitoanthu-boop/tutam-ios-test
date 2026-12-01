---
phase: 4
title: "Automate responsive visual acceptance"
status: pending
priority: P1
dependencies: [1, 2, 3]
---

# Phase 4: Automate responsive visual acceptance

## Overview

Convert production anatomy and state transitions into focused regression gates, then run the full rewrite release suite.

## Requirements

- Geometry assertions supplement screenshots: viewport fill, band positions, row height, list bounds, player/nav stacking, last-row reachability.
- Visual matrix covers target desktop, `768px`, `390×844`, `375×812`, `320×812`, light/dark and reduced motion.
- Interaction matrix covers back/Escape/focus, active/playing rows, repeat, all download auth/transfer outcomes, mini-player controls and route persistence.
- Accessibility checks cover dialog name, focus order/containment, icon button names, visible focus, contrast, `>=44px` effective targets, and live status announcements.

## Acceptance Matrix

| Priority | Scenario | Gate |
|---|---|---|
| Critical | Full-screen open/close, body lock, focus return | component + Playwright |
| Critical | Guest play vs download auth handoff | Playwright real API/session |
| Critical | Active track and mini-player synchronization | Playwright + controller unit |
| High | Target desktop light screenshot | geometry `±2px` + approved snapshot |
| High | 320/375/390 mobile layer and overflow | Playwright bounding boxes/screenshots |
| High | Partial/busy/cancel/quota/network states | unit + deterministic failure E2E |
| Medium | Dark and reduced motion | computed style + screenshot |
| Medium | 20-track keyboard traversal/last row | Playwright accessibility flow |

## Related Code Files

- Create: `tests/e2e/audio-album-visual-parity.spec.ts`
- Modify: `tests/e2e/audio.spec.ts`
- Modify: `tests/e2e/mobile-layout.spec.ts`
- Modify: `tests/e2e/fixtures/local-runtime-seed.sql`
- Modify: relevant `tests/unit/audio/*.test.ts`
- Create after review: Playwright snapshot PNGs in the generated spec snapshot directory

## Implementation Steps

1. Add component-level contract assertions for semantic dialog/list/button structure and player-derived class/state mappings.
2. At `1917×868 @2x` (after Phase 1 confirmation), open the 20-track album, play track 4, seek to the deterministic position, and compare against target. Assert screen/rows/player geometry independently.
3. Produce a 50% overlay/difference image for manual review. Approve snapshot only after edges, typography hierarchy, colors and controls align; document unavoidable OS text rasterization variance.
4. At `768`, `390`, `375`, and `320`, assert no horizontal document overflow; reachable wrapped actions; bottom nav/player separation; list bottom reserve; long-title ellipsis/wrap; all targets at least `44px` effective area.
5. Exercise keyboard: open from card, focus moves in, Tab/Shift+Tab stays contained, icon controls have names, Escape closes, trigger regains focus. Repeat with login takeover.
6. Exercise playback/auth state transitions: active paused/playing, track switch, repeat modes, download `401`, authenticated authorize/success, non-reentrant click, partial resume, abort, quota/network error.
7. Run focused gates, then full release gates:
   - `npx vitest run --config tests/unit/vitest.config.ts tests/unit/audio`
   - `npx playwright test --config tests/e2e/playwright.config.ts tests/e2e/audio-album-visual-parity.spec.ts tests/e2e/audio.spec.ts tests/e2e/mobile-layout.spec.ts`
   - `npm run check:sveltekit && npm run build:sveltekit`
   - `npm run test:rewrite`

## Todo

- [ ] Desktop geometry and approved snapshot pass
- [ ] All mobile widths have no overflow/overlap
- [ ] Keyboard/focus/accessibility gates pass
- [ ] Auth and transfer failure matrix passes
- [ ] Full rewrite suite passes
- [ ] Production/legacy sources remain unchanged

## Success Criteria

- [ ] Visual target has no unexplained structural drift; measured anchors stay within tolerance.
- [ ] Every visible lock, active, playback, busy, error and offline state is backed by functional assertions.
- [ ] Existing mini-player route-survival and mobile-collapse tests remain green.
- [ ] No test is weakened, skipped, or masked to accept the change.

## Risks And Mitigations

- Whole-page pixels are brittle around audio time and font antialiasing. Freeze time/state, use locator screenshots, and make geometry/style assertions primary.
- Autoplay can be blocked. Start playback from an actual Playwright click and wait on UI state, never a fixed timeout.

## Security Considerations

Use only test sessions and local fixture media. Assert response/status behavior without recording session cookie or CSRF material in screenshots/traces.
