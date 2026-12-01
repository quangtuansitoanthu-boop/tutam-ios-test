---
phase: 4
title: "Automate responsive visual validation"
status: pending
priority: P1
dependencies: [1, 2, 3]
---

# Phase 4: Automate responsive visual validation

## Overview

Turn the approved production anatomy into regression gates, then perform a final overlay review against the supplied target at `2048×930` and mobile widths.

## Requirements

- Functional: cover ordinary/TOC/chapter states, guest EPUB lock, back/close/Escape, toolbar actions, auto-scroll speed/stop, and comment FAB/form.
- Visual: deterministic screenshots with animations disabled and fonts/data settled; assert geometry separately from pixel output.
- Accessibility/responsive: focus order, labels/states, contrast, effective targets, safe areas, reduced motion, and zero horizontal page overflow.

## Architecture

Extend the existing Playwright local runtime and D1 seed. Use locator screenshots/attachments for diagnosis and approved `toHaveScreenshot` baselines for CI. Pixel comparison supplements, not replaces, bounding-box and computed-style assertions.

## Related Code Files

- Modify: `tests/e2e/reader-visual-parity.spec.ts`
- Modify: `tests/e2e/mobile-layout.spec.ts`
- Modify: `tests/e2e/reader-admin-books.spec.ts`
- Modify: `tests/component/reader/reader-phase5.test.ts`
- Optional modify: `tests/e2e/playwright.config.ts` only if a reusable `2048×930` project is preferable to per-test viewport setup
- Create after approval: Playwright reader snapshot PNGs under the generated spec snapshot directory

## Implementation Steps

1. At `2048×930`, assert back row ≈48px, toolbar ≥68px, content width 820px, centered body, white paper, metadata/title/TOC order, visible desktop close, and fixed comment FAB.
2. Capture production target and rewrite at identical `2048×930` state; overlay at 50% opacity and inspect edges. Require asserted geometry within ±2 CSS px; approve any remaining text-antialiasing variance before committing a screenshot baseline.
3. At `390×844`, `375×812`, and `320×812`, assert fullscreen dialog, no page overflow, reachable horizontal toolbar groups, hidden toolbar close, persistent back, safe-area FAB/form, readable TOC rows, and effective ≥44px targets.
4. Repeat core palette/contrast checks in dark mode and with `prefers-reduced-motion: reduce`; confirm background selection cannot leave dark text on dark paper or inverse.
5. Exercise all state transitions: TOC → chapter → TOC → close; first/last chapter buttons; auto-scroll each speed/manual stop/end stop; bookmark; mocked share/TTS; guest EPUB login handoff; comment form open/cancel/error/success.
6. Run focused then broad gates:
   - `npx vitest run --config tests/unit/vitest.config.ts tests/component/reader/reader-phase5.test.ts`
   - `npx playwright test --config tests/e2e/playwright.config.ts tests/e2e/reader-visual-parity.spec.ts tests/e2e/mobile-layout.spec.ts tests/e2e/reader-admin-books.spec.ts`
   - `npm run check:sveltekit && npm run build:sveltekit`
   - `npm run test:rewrite` before cutover approval.

## Success Criteria

- [ ] Desktop overlay has no structural drift; geometry assertions stay within tolerance.
- [ ] Mobile screenshots and interactions pass at all three specified widths with no clipped or unreachable controls.
- [ ] Tests prove conditional TOC/EPUB behavior instead of forcing those controls onto ordinary articles.
- [ ] All focused and release-gate commands pass without weakening existing contracts.

## Risk Assessment

Browser/font rasterization makes strict whole-page pixel thresholds brittle. Pin browser/font readiness, crop to the reader, use geometry/style assertions, and accept a snapshot only after manual overlay review. Dynamic counters must be seeded/intercepted, never masked globally.
