---
phase: 2
title: "Exit confirmation modal parity"
status: complete
priority: P1
dependencies: [1]
---

# Phase 2: Exit Confirmation Modal Parity

## Context

- Raster oracle: `CleanShot 2026-08-02 at 10.27.51@2x.png`, `3836×1710`, equivalent `1918×855` CSS px.
- DOM/CSS oracle: `tutam-old/tu-tap.html:1245-1337,3018-3026`.
- Target: `src/lib/components/practice/dialog/PracticeConfirmDialog.svelte`.
- State/copy owner: `src/routes/tu-tap/+page.svelte`; focused suite: `tests/e2e/tu-tap.spec.ts`.

## Requirements

- Keep exact copy/order: `🚪`, `Thoát chế độ giả lập?`, description, then `Không` / `Có, Thoát`.
- Preserve the visible rosary count, direction, sound preference and bead position behind the dialog. Cancel returns to the same rosary state; confirm alone runs the existing `closeRosary()` path.
- Provide a true modal contract: labelled and described dialog, initial focus on `Không`, contained Tab order, Escape/backdrop cancellation, modal background isolation, and focus restored to `Quay lại tu tập`.
- Keep the exact legacy `42px` rendered action height, responsive within `20px` viewport gutters, and disable entrance motion under `prefers-reduced-motion`.

## Exact Legacy Visual Contract

- Scrim: fixed/inset `0`, z-index `10000`, centered flex, `20px` padding, `rgba(0,0,0,.65)`; fade `opacity .2s`.
- Dialog: `width:100%`, `max-width:340px`, `border-radius:20px`, `padding:28px 24px 22px`, `background:var(--bg)`, `text-align:center`, `box-shadow:0 20px 60px rgba(0,0,0,.4)`; enter from `translateY(10px) scale(.97)` over `.2s`.
- Icon: `40px`, `12px` bottom margin. Title: Lora serif, `18px/700`, `8px` bottom margin. Body: `13px`, `line-height:1.6`, muted, `22px` bottom margin.
- Actions: horizontal flex, `10px` gap. Both flex `1`, `11px` padding, `12px` radius, inherited font, `14px`. Cancel uses `var(--bg2)`, `1.5px solid var(--border)`, `var(--text2)` and gold hover border.
- Confirm uses no border, white `700` text, `linear-gradient(135deg,var(--gold) 0%,#B8843A 100%)`, `0 3px 12px rgba(200,150,62,.35)` shadow and `.9` hover opacity. Focus rings may sit outside the raster contract without changing rest-state geometry.

## Architecture And Files

- Modify `src/lib/components/practice/dialog/PracticeConfirmDialog.svelte`: replace current `430px`/blur/pill treatment with the legacy contract; use native modal behavior or equivalent focus/inert lifecycle; add `aria-describedby`; keep callback props unchanged.
- Modify `tests/e2e/tu-tap.spec.ts`: extend the existing rosary exit flow with state-preservation, keyboard, focus, computed-style and screenshot assertions.
- Read-only `src/routes/tu-tap/+page.svelte`: existing exit copy, cancel assignment and confirm dispatch already match; change only if implementation proves an accessibility hook cannot remain inside the dialog component.
- Create no production assets, APIs, storage migrations or new component variants.

## Implementation Steps

1. Keep the rosary mounted while opening the reusable confirmation component; retain existing cancel/confirm callbacks and exact Vietnamese copy.
2. Implement modal focus/inert/Escape/backdrop/restore behavior without timers that mutate practice state.
3. Port every legacy value above; remove the current `backdrop-filter`, `430px` width, `28px` radius, `24px` title and stacked mobile buttons.
4. At `1918×855`, DPR `2`, seed count `6`, direction `up`, sound off; open via `Quay lại tu tập`, wait for Lora and motion, then compare full viewport plus modal crop with the oracle.
5. Add focused checks for dialog copy/order, `340px` max width, scrim `.65`, radius/padding/type/action styles, cancel state preservation, confirm exit, Escape, Tab containment, focus restoration, `320px` fit and reduced motion.

## Validation

- `npx playwright test --config tests/e2e/playwright.config.ts tests/e2e/tu-tap.spec.ts --project=desktop-1440-light` plus the pinned `1918×855`, DPR `2` case.
- `npm run check:sveltekit`.
- Pixel compare against the `3836×1710` oracle: geometry tolerance `±1 CSS px`; no unexplained scrim, typography, color, shadow, stacking or background-state delta.
- Responsive smoke at `320×812`, `375×812`, `768×1024`; keyboard-only and reduced-motion passes.

## Success Criteria

- [x] Static modal and dimmed rosary match the supplied screenshot and exact legacy CSS values.
- [x] Cancel/Escape/backdrop preserve count `6`, direction, sound and rosary screen; confirm exits through existing behavior.
- [x] Modal naming/description, focus containment, focus restore and background isolation pass.
- [x] Focused E2E and Svelte check pass without weakening phase 1 coverage.

## Risks

- Shared dialog restyling may affect start/reset/practice confirmations: rerun their existing E2E and keep behavior generic.
- Native dialog defaults or blur can shift pixels: fully reset UA styles and do not use `backdrop-filter`.
- Font/DPR/color-profile variance: assert computed CSS first, raster second; capture only after fonts and motion settle.

## Unresolved Questions

None.
