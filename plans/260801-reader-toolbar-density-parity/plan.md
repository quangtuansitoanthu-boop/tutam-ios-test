# Reader toolbar density parity

## Status

Completed. Scope: desktop density correction in `ReaderToolbar.svelte`; no behavior or legacy CSS changes.

## Evidence

- Live production measurement at `quangtu.vn`: toolbar height `78px`, padding `10px 14px`, label line box `16px`, and control row `36px` high.
- SvelteKit before the correction: toolbar height `70px`, padding `6px 14px`; its controls sat `4px` too high and the toolbar ended `8px` too early.
- Labels and controls already match production: label `10px`; group gap `5px`; font/bold buttons `36 × 36px`; swatches `34 × 34px`; action pills `29px` high; select `32px` high.
- Horizontal rhythm already matches: toolbar/group gap `10px`, row/swatch gap `5px`, separators `1 × 18px`, inline padding `14px`. Do not change widths, gaps, font sizes, radii, or separator geometry.
- The current capture includes the conditional `TẢI VỀ / EPUB` group; the reference capture does not. That group plus its separator explains the later horizontal offset and is valid content variance, not a density defect.

## Exact correction

In the desktop/base `.reader-toolbar` rule in `src/lib/components/reader/ReaderToolbar.svelte`:

```css
/* before */ padding: 6px 14px;
/* after  */ padding: 10px 14px;
```

Keep `min-height: 68px`. With the existing tallest group (`16px` label line + `5px` gap + `36px` control), `10px` top + `10px` bottom + `1px` border yields the live production `78px` rendered height. The existing `@media (max-width: 768px)` override (`padding: 8px 12px`) remains unchanged, so mobile behavior does not regress.

Do not edit `src/styles/main.css`; it is comparison evidence only. Do not alter the `{#if download}` block or the `download={isEbook ? ... : undefined}` caller contract: EPUB must remain visible only for EPUB articles.

## Validation

1. Measure the same desktop viewport with a non-EPUB article: toolbar must be `78px` CSS high; label/control bounds should align within `±1px` of production.
2. Capture an EPUB article: toolbar height stays `78px`; the `TẢI VỀ / EPUB` group appears between share and auto-scroll, with horizontal overflow if required.
3. Verify light/dark themes and `<=768px`: swatch filtering, scroll arrows, focus rings, and mobile `8px 12px` padding remain unchanged.
4. Run the focused Svelte check after implementation; no behavior tests need contract changes.

## Acceptance criteria

- Desktop toolbar rendered height: `78px` CSS, matching live `quangtu.vn`.
- Existing control dimensions and horizontal spacing unchanged.
- EPUB download remains conditional; non-EPUB layout matches the reference sequence.
- No changes to legacy CSS, interactions, accessibility attributes, responsive overflow, or reduced-motion behavior.

## Verification completed

- Desktop Playwright measurement: toolbar `78px`; font/bold controls remain `36×36px`.
- Focused reader E2E: passed.
- Reader component suite: `20/20` passed.
- `npm run check:sveltekit`: 0 errors, 0 warnings.

## Unresolved questions

None.
