---
title: "Reader title font production parity"
status: completed
scope: staging-only
date: 2026-08-02
---

# Reader Title Font Production Parity

## Goal

Make the SvelteKit text/EPUB reader title render with the same effective typeface as production. No redesign, typography-system change, or reader behavior change.

## Verified Evidence

- Production `#modalTitle`: computed `font-family: Bookerly, Georgia, serif`.
- Staging `.reader-body h1`: computed `font-family: Bookerly, Lora, Georgia, serif`.
- Bookerly is unavailable in both environments; production therefore renders Georgia, while staging resolves to Lora.
- Root cause is the staging-only `Lora` fallback inserted before `Georgia`.

## Implementation

1. In `src/lib/components/library/ReaderBoundary.svelte`, set only `.reader-body h1` to `font-family:'Bookerly',Georgia,serif`.
2. Keep the existing reader-body stack unchanged so chapter/content prose still uses its current fallback behavior.
3. Preserve title size, weight, line height, letter spacing, transform, alignment, margins, responsive rules, dark mode, content/state logic, and all reader interactions.
4. Do not load, bundle, or introduce a new font; parity depends on the existing Georgia fallback.

## Focused Tests

- Extend `tests/component/reader/reader-phase5.test.ts` with a source-contract assertion for the exact title selector and ordered stack `Bookerly, Georgia, serif`, including rejection of `Lora` within that rule.
- Run `npx vitest run --config tests/unit/vitest.config.ts tests/component/reader/reader-phase5.test.ts`.
- Run `npm run check:sveltekit` because the Svelte component changes.

## Staging Verification

- Deploy only through the existing SvelteKit staging workflow; do not cut over production.
- Open the same text/EPUB article and reader state used for the baseline capture.
- At desktop and mobile widths, confirm `.reader-body h1` computes to `Bookerly, Georgia, serif` and the rendered face is Georgia when Bookerly remains unavailable.
- Capture a before/after title crop and visually compare glyph shape, wrapping, alignment, and title block height; surrounding reader geometry must remain unchanged.

## Acceptance Criteria

- Staging reader title resolves to Georgia under current font availability, matching production.
- Only the title font-family declaration changes; body copy and all other typography remain unchanged.
- Focused component test and SvelteKit check pass.
- No production deploy, API/storage change, dependency, asset, or unrelated cleanup.

## Rollback

Revert the single title `font-family` declaration and its focused assertion if staging comparison shows a regression.

## Unresolved Questions

None.
