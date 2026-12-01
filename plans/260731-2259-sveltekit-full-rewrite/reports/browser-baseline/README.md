# Browser production baseline

Captured read-only from `https://quangtu.vn` on 2026-07-31 with the in-app Browser before SvelteKit implementation.

## Canonical routes observed

| Requested | Final URL |
|---|---|
| `/` | `/` |
| `/phap-thoai.html` | `/phap-thoai` |
| `/huong-dan.html` | `/huong-dan` |
| `/tu-tap.html` | `/tu-tap` |

## Artifacts

- `production-home-viewport.png`
- `production-phap-thoai-viewport.png`
- `production-huong-dan-viewport.png`
- `production-tu-tap-viewport.png`
- Full-page captures are retained for structural comparison; the browser backend repeats sticky content in some full-page images, so viewport files are the visual-diff source of truth.

## Visible homepage contract

- Shared logo/header with Pháp Thoại, Hướng Dẫn, Tu Tập, theme and authentication actions.
- Cream/gold hero, current solar/lunar date, search and presence chip.
- Thập Trai notice, article catalog, right sidebar and shared footer.
- Reader remains modal-based; route navigation is unchanged.

## Final comparison result

The in-app Browser recaptured production and the local SvelteKit runtime after remediation:

- all four canonical routes were checked at desktop width and `375×812`
- no route had horizontal overflow
- homepage preserves the cream/gold/brown palette, logo/header, hero, date, search, catalog/sidebar and footer hierarchy
- mobile routes expose the shared bottom navigation and keep the reader within the viewport
- guest EPUB download opens the nested login dialog without dismissing the reader
- every local route has exactly one approved master layout, header and footer; this intentionally standardizes secondary routes that used route-specific legacy shells

Final evidence uses the `final-remediation-*` screenshots in this directory. The production desktop capture generated after viewport reset is narrow due to an in-app Browser full-page capture quirk; `production-home-viewport.png` remains the reliable desktop production reference.
