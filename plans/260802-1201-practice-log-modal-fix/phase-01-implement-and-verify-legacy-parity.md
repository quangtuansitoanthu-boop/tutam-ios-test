---
phase: 1
title: "Implement and verify legacy parity"
status: completed
priority: P1
dependencies: []
---

# Phase 1: Implement and Verify Legacy Parity

## Context Links

- Current modal: `src/lib/components/practice/tracker/PracticeLogModal.svelte:1-62`
- Current trigger: `src/lib/components/practice/tracker/PracticeTracker.svelte:53-71`
- Reusable focus model: `src/lib/components/practice/dialog/PracticeConfirmDialog.svelte:26-92`
- Legacy CSS: `tutam-old/tu-tap.html:1245-1339`, `:1998-2021`, `:2246-2288`
- Legacy markup/behavior: `tutam-old/tu-tap.html:2635-2641`, `:2683-2722`, `:4270-4291`

## Requirements

- Visual: port the legacy final-state geometry, spacing, tokens, copy, hover/focus states, and `200ms` scrim/dialog motion; disable motion under `prefers-reduced-motion`.
- Behavior: preserve `PracticeLog` values, rosary prefill, edit title, count clamping, note trimming, storage, and sync callbacks.
- Accessibility: semantic named dialog, labeled controls, visible `:focus-visible`, effective `44px` mobile trigger hit area, keyboard containment, and focus restoration.

## Related Code Files

- Modify: `/Users/chien/Desktop/tutam/src/lib/components/practice/tracker/PracticeLogModal.svelte`
- Modify: `/Users/chien/Desktop/tutam/src/lib/components/practice/tracker/PracticeTracker.svelte`
- Modify: `/Users/chien/Desktop/tutam/tests/e2e/tracker-visual.spec.ts`
- Evidence only: `/Users/chien/Desktop/tutam/plans/260802-1201-practice-log-modal-fix/reports/`

## Implementation Steps

1. Rebuild the conditional modal with legacy classes/anatomy: `.tt-overlay.open` around a `.tt-dialog.tt-dialog-form` form with `role="dialog"`, `aria-modal="true"`, and a stable title id. Add the decorative `📿` at `40px`; use centered Lora `18px` title.
2. Port exact shell geometry: overlay `padding:20px`, `rgba(0,0,0,.65)`, `z-index:10000`; dialog `width:100%`, `max-width:380px`, `padding:28px 24px 22px`, `border-radius:20px`, warm `var(--bg)`, legacy shadow and final transform.
3. Port form anatomy: `14px` group gap via `margin-bottom`; labels `12px/700` with `6px` gap; controls `14px`, `9px 12px`, `1.5px var(--border)`, `10px` radius, `var(--bg2)`; textarea `min-height:60px`, vertical resize. Restore legacy note label/placeholder and option display copy without changing stored values.
4. Restore equal actions (`display:flex; gap:10px`; both `flex:1`, `padding:11px`, `12px` radius): secondary `Hủy`; gold gradient primary `Lưu lại`. Keep form submit semantics so Enter in eligible controls and primary click call `onSave` exactly once; textarea Enter remains text input; invalid required date/count uses native validation.
5. Follow `PracticeConfirmDialog.svelte` locally: capture prior focus on open, focus Cancel after `tick`, cycle Tab/Shift+Tab across all dialog controls, Escape/backdrop/Cancel call `onCancel`, cleanup restores the exact trigger. Add `overscroll-behavior:contain`, short-viewport `max-height:calc(100dvh - 40px)` and internal scrolling.
6. On the tracker trigger, add `aria-label="Ghi nhận công phu"` and the legacy `nav-desktop-only` class to the text span. Preserve desktop `14px` icon, `7px 14px` padding, `13px/700`, `20px` radius; at `<=768px` hide only the label. Extend the transparent hit area if needed so mobile reaches `44px` without changing the visible pill/icon geometry.
7. Extend `tracker-visual.spec.ts`: at `769px` assert label visible and legacy button CSS; at `698px` assert label hidden and accessible icon action. Open the modal at both widths and assert scrim, z-index, width (`380px` when space permits), padding, radius, icon/title, field and equal-action geometry.
8. Test focus and submit: trigger -> modal -> Cancel focused; Tab wraps; Escape/backdrop/cancel closes and restores trigger; invalid form stays open; valid submit writes one normalized log, closes, and does not create a duplicate. Repeat key geometry at `375px` (`viewport - 40px` dialog width), light/dark, and reduced motion.

## Success Criteria

- [x] `698px`, `769px`, and `375px` geometry/copy assertions pass within `±1px`.
- [x] Static comparison captures match the legacy CSS/HTML oracle; evidence stored in `reports/`.
- [x] Keyboard, focus restoration, Escape, backdrop, validation and submit paths pass.
- [x] `npx playwright test tests/e2e/tracker-visual.spec.ts --config tests/e2e/playwright.config.ts` passes.
- [x] `npm run check:sveltekit` and `npm run build:sveltekit` pass.

## Risk Assessment

- Native date/select chrome varies by OS; lock container geometry and compare on the same Chromium/runtime, not glyph pixels.
- Visual parity must not copy legacy deficiencies: retain semantic form/dialog roles and focus visibility even where legacy lacks them.

## Unresolved Questions

None.
