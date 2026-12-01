---
phase: 1
title: "Implementation and visual verification"
status: complete
priority: P1
dependencies: []
---

# Phase 1: Implementation and Visual Verification

## Context

- Raster oracle: `CleanShot 2026-08-02 at 10.27.05@2x.png`, `3836×1726`, equivalent `1918×863` CSS px.
- DOM/CSS oracle: `tutam-old/tu-tap.html:2393-2585,2909-2955`.
- Target: `src/lib/components/practice/rosary/RosaryScreen.svelte`.
- Gesture geometry: `src/lib/browser/rosary-bead-controller.ts`.
- Regression suite: `tests/e2e/tu-tap.spec.ts`.

## Exact DOM And Copy Contract

Render, in order: fixed full-screen `<section aria-label="Chế độ lần chuỗi">`; header; settings; info; flexible swipe area. Header contains one semantic back button with 24px arrow SVG + `Quay lại tu tập`, then `Đặt lại` and `Ghi nhận`. Settings order/copy: `⬇️ Vuốt xuống`, `⬆️ Vuốt lên`, `🪘 Âm thanh`. Info: 64px count and `Đã qua: N chuỗi (108 hạt)`. Swipe area contains a centered 140px track, 4px vertical string, five beads `-2…2`, and hint `Vuốt {lên|xuống} hoặc chạm màn hình (hoặc phím {↑|↓}) để đếm số`.

Keep Svelte semantics: real buttons, wrapped label/input pairs, `aria-live="polite"` count, named radio group, region label. Decorative SVG/emoji must not corrupt accessible names; retain visible `:focus-visible` treatment.

## Exact CSS Geometry

- Screen: `position:fixed; inset:0; z-index:9999; display:flex; flex-direction:column; background:var(--bg)`; dark background `#111`; entrance fade `300ms ease` with reduced-motion fallback.
- Header: flex center/space-between, `padding:16px`, `background:var(--bg2)`, `1px solid var(--border2)` bottom border. Back hit target `44×44px`; arrow `24×24`, `2.5px` stroke; title `18px/700`, left gap `4px`. Action row gap `8px`; buttons `14px/600`, `6px 12px`, `8px` radius, `1.5px` border; reset transparent/text/border2, save gold/white.
- Settings: centered flex, `padding:10px 0 0`, `14px`; each label flex with `6px` gap; adjacent labels `12px` apart.
- Info: `padding:30px 20px 20px`; count `64px/800/1 Lora`, gold, `8px` bottom margin; cycle `15px/600`, muted.
- Swipe area: `flex:1; position:relative; overflow:hidden; display:flex; justify-content:center; touch-action:none`. Track `width:140px; height:100%`; string `top:0; bottom:0; left:50%; width:4px; margin-left:-2px`, brown, inset shadow.
- Beads: absolute center, `110×110px`, margins `-55px`, circle, oracle radial gradient, `1.5px #3e2723` border, three oracle shadows. Dark gradient exactly `#8b5a2b → #2e1a11`.
- Hint: absolute `left/right:0; bottom:40px`, centered, `14px`, muted, opacity `.6`, pointer-events none; oracle bounce `2s infinite`. Hide only `.tt-rs-hint-desk` at `max-width:768px`; disable bounce/fade under reduced motion.

## Gesture And Responsive Guardrails

Set bead spacing to `140` in both render calculation and controller constant. Align scale/opacity with oracle: `scale=max(.3,1-|y|/400)`, `opacity=max(0,1-|y|/250)`, z-index `round(100-|y|)`. Preserve the current tested tap, swipe, arrow-key and direction semantics; do not restore any legacy behavior that conflicts with existing E2E. Keep the 160ms reset, non-negative count, `tt_rosary_*` persistence, 108-bead toast/vibration, optional sound, reset/exit confirmation, zero-log guard and save-log flow.

At `≤768px`, hide the parenthesized keyboard hint only. At `320/375/390/430/768`, keep full viewport and all header actions reachable, allow the back label to wrap before shrinking hit targets, respect safe-area insets, and assert no page-level horizontal overflow.

## Implementation Steps

1. Reorder `RosaryScreen.svelte` markup to the oracle anatomy; map existing callbacks/state to semantic controls.
2. Replace component CSS with the exact oracle selectors/values above; add focus, safe-area and reduced-motion guards without changing desktop raster geometry.
3. Add string + five-bead track; update bead transforms and controller `BEAD_GAP` to `140` while preserving controller lifecycle.
4. Extend `tu-tap.spec.ts`: seed count `5`, direction `up`, sound off; assert exact visible copy/order and computed bounds/styles at `1918×863` with `±1px` tolerance.
5. Retain and rerun existing cross-108, tap/direction/sound, exit, reset and log-zero scenarios; add mobile overflow/control reachability assertions.
6. Capture deterministic light desktop screenshot after fonts/motion settle; compare full rosary plus header/info/bead/hint crops against oracle. Inspect dark and mobile screenshots separately; classify fixture/DPR variance before changing CSS.

## Validation

- Focused: `npx playwright test --config tests/e2e/playwright.config.ts tests/e2e/tu-tap.spec.ts --project=desktop-1440-light` plus the pinned `1918×863` parity case.
- Static: `npm run check:sveltekit`.
- Visual: DPR-aware screenshot diff at `1918×863`; geometry tolerance `±1 CSS px`; no unexplained clipping, color, typography or stacking delta.
- Responsive smoke: `320×812`, `375×812`, `390×844`, `430×932`, `768×1024`, light and dark.

## Success Criteria

- [x] DOM order, copy, palette, type, spacing, bead/string construction and z-layer match oracle.
- [x] Existing interaction/storage/audio/vibration/log contracts unchanged.
- [x] Desktop geometry and screenshot diff pass; mobile has no overflow or unreachable action.
- [x] Focused E2E and Svelte check pass without weakened assertions.

## Risks

- Font/DPR/color-profile variance can look like CSS drift: compare computed CSS px first, raster second.
- Changing bead gap without both files causes visual/gesture desync: update component and controller atomically.
- Header parity can crowd 320px: allow text wrapping; never reduce controls below 44px effective targets.
