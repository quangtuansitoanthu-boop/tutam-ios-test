---
title: "PDF reader toolbar production parity"
status: pending
priority: P1
created: "2026-08-01"
tags: [sveltekit, pdf-reader, visual-parity, accessibility]
---

# PDF reader toolbar production parity

## Outcome

Make the SvelteKit PDF chrome match live legacy production at the same `1916px` CSS viewport. The supplied `3832×212` `@2x` screenshot records the current local mismatch; `index.html`, `src/styles/main.css`, and measured `quangtu.vn` computed geometry define the target. Preserve PDF.js, bookmark storage, sharing, and authenticated download behavior.

## Audited contract

| Area | Production target | Current local gap |
|---|---|---|
| Back row | `43px` high; `10px 16px`; `22px` arrow; `8px` gap; system UI `17px/700`; `--bg2`, gold text, `1px --border2` bottom rule | Geometry already aligned; retain in `ReaderBoundary.svelte`. |
| Toolbar | `49px` high (`32 + 16 + 1`); full width; `8px 10px`; `6px` group gap; white/card surface; `1px --border`; no shadow | Local screenshot/code forces `min-height:52px`, adding 3px. |
| Zoom group | `146px`: `32 / 38 / 32 / 32px` controls/output with `4px` gaps | Local group is wider; `Fit` inherits `14px` and `0 8px`; plus glyph is full-width `＋`. |
| Page status | Flexible center group; `12px`, normal weight, `19.2px` line-height, `--muted`; `4px` inline padding; `Trang 1 / 3` for the seeded fixture | Keep live region and flex centering; do not hardcode the page total. |
| Bookmark group | `81px` including `1px` separator + `8px` inset; bookmark `36px`, list `32px`, `4px` gap | Local bookmark is `32px`; group is 4px too narrow. |
| Action group | `159.328px` including separator/inset; share `77.141px`, download `69.188px`; `4px` gap | Local labels/icons use different inheritance and guest lock widens the group. |
| Action type | Toolbar controls use explicit Arial-equivalent metrics; action icon `13px/1`, label `11px/600/1`; base controls `14px`, `32px` high, `1px` border, `6px` radius | Svelte forces inherited system font and sizes the whole share/download contents at `11px`. |
| States | Default white/ink; hover `--hover` + gold border; active bookmark/list gold with white text; disabled `.35` opacity and default cursor; guest download looks normal but exposes `aria-label="Đăng nhập để tải PDF"` and opens login | Disabled hover is not excluded; no disabled opacity; guest button shows a visible `🔒`. |

Use semantic tokens (`--card`, `--text`, `--muted`, `--border`, `--border2`, `--gold`, `--hover`) rather than screenshot-sampled, color-managed pixels. Keep the global visible `:focus-visible` outline and `prefers-reduced-motion` rule.

## Implementation

1. In `PdfCanvasReader.svelte`, remove the `52px` minimum so padding/content/border resolve to `49px`; keep `flex:0 0 auto`, desktop full-width layout, and narrow-screen horizontal access.
2. Replace `＋` with ASCII `+`. Give `Fit` a dedicated class/rule (`12px`, `0 6px`) and make toolbar button font metrics explicit. Add a bookmark-toggle class with `36px` width; keep all other square controls at `32px`.
3. Mark action icon and label spans separately. Apply production `13px` icon and `11px/600` label metrics without changing the 32px button height or 4px internal gap.
4. In `DownloadGate.svelte`, keep the visible guest label identical to production (no lock glyph), express the gate via accessible name/title/state, and preserve the existing shared-login event and authenticated access request. Use the same split icon/label markup and `…` for the busy label.
5. Add `:hover:not(:disabled)`, disabled opacity/cursor, active, focus-visible, and reduced-motion coverage without layout-changing transforms. Do not change `ReaderBoundary.svelte`, tokens, legacy markup, or legacy CSS unless validation proves an inherited contract is missing.

## Verification

- Extend `tests/e2e/reader-admin-books.spec.ts` using existing `e2e-pdf`/3-page fixture. At desktop assert back `43px`, toolbar `49px`, zoom `146px`, bookmark `81px`, actions within `±1px` of `159.328px`, toolbar right inset `10px`, and exact `+`, `Fit`, `Trang 1 / 3`, `Chia sẻ`, `Tải về` text.
- Assert computed Fit typography/padding, bookmark/list widths, action icon/label metrics, separators, border/radius/colors, and vertical centering. Capture a toolbar-only screenshot after PDF page count settles; compare against a production crop with `±1 CSS px` geometry tolerance.
- Exercise default, hover, keyboard focus, bookmark active, bookmark-list expanded, guest download/login handoff, authenticated download, and busy/disabled states. Verify `aria-expanded`, page-status `aria-live`, accessible guest-download name, and no visible lock.
- At `390px` and `320px`, confirm every group remains reachable by horizontal scrolling, no page-level horizontal overflow, visible focus, and at least `44px` effective touch targets without changing desktop geometry.
- Run focused gates, then broad checks: component reader test, PDF Playwright scenario, `npm run check:sveltekit`, `npm run build:sveltekit`, and `npm run test:rewrite`.

## Acceptance criteria

- Desktop live-vs-rewrite overlay shows no toolbar edge, separator, or control drift beyond `±1 CSS px`; back/toolbar stack is exactly `43px + 49px`.
- Zoom, bookmark, and action groups match `146px`, `81px`, and `159.328px` respectively; the final action ends `10px` from the right edge.
- Typography, padding, borders, radii, alignment, palette tokens, and all interaction states match production while keyboard focus remains visible.
- Guest download remains visually identical to the production action, is announced as login-required, and still opens the shared login; authenticated download behavior is unchanged.
- Existing PDF rendering, zoom steps/range, fit-width, page tracking, bookmarks, share, and download tests pass; mobile controls remain reachable and usable.

## Risks and rollback

- Emoji widths vary by OS/browser. Pin button widths and text metrics; do not let emoji intrinsic width determine group geometry.
- Whole-image snapshots are brittle around font antialiasing and dynamic PDF rendering. Gate geometry/computed styles first and crop snapshots to the chrome.
- Rollback is limited to the scoped Svelte toolbar/download markup and styles plus their tests; legacy production files remain reference-only.

## Unresolved questions

None. Live legacy production is the approved target; the supplied screenshot is current-state evidence.
