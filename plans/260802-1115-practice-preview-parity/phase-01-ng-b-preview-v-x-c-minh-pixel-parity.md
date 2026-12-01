---
phase: 1
title: "Đồng bộ preview và xác minh pixel parity"
status: completed
priority: P1
dependencies: []
---

# Phase 1: Đồng bộ preview và xác minh pixel parity

## Context Links

- Oracle ảnh: `/Users/chien/Library/Application Support/CleanShot/media/media_ALOntoohLd/CleanShot 2026-08-02 at 10.48.26@2x.png`
- Oracle code: `tutam-old/tu-tap.html:122`, `:520`, `:859`, `:1719`, `:2597`, `:2762`, `:3270`
- Rewrite: `PracticePreview.svelte`, `SiteHeader.svelte`, `/tu-tap/+page.svelte`, `tests/e2e/tu-tap.spec.ts`

## Overview

Đã khớp anatomy preview/TOC theo CSS legacy tại `1914×863 @2x`. CSS cũ là oracle; token hiện hành dùng cho màu để tránh sai do color profile.

## Requirements

- Giữ nguyên article/chapter fetch, cache, retry và latest-request-wins.
- Không thêm dữ liệu giả vào production; fixture chỉ tồn tại trong Playwright interception.
- Giữ native button semantics, focus-visible, dark mode, reduced motion và không overflow ngang.

## Pixel Contract Đã Đo

| Element | Kết quả |
|---|---|
| Topbar | `x0 y0 w1914 h58`; padding `0 16`; gap `12` |
| Preview wrap | `x597 y58 w720`; inner content `x617 w680`; padding `28 20 120` |
| Start card | `x617 y≈261.17 w680 h≈161.98`; legacy margin/padding/radius giữ nguyên |
| TOC | `x617 y≈433.16 w680`; gap sau start card `10px`; header `≈47.39px`; row `55px` |
| Right topbar | Empty auth host đã ra khỏi flex flow; theme/logo về đúng legacy, logo cách phải `16px` |

## Architecture

`+page.svelte` áp state class để preview không nhận catalog padding. `PracticePreview.svelte` tiếp tục sở hữu UI riêng. `SiteHeader.svelte`/`master-shell.css` giữ `SessionStatus` mounted cho overlay nhưng không tạo ghost flex gap.

## Related Code Files

| Action | File | Result |
|---|---|---|
| Modified | `src/routes/tu-tap/+page.svelte` | Preview bỏ double vertical offset; async/race code không đổi |
| Reviewed/modified | `src/lib/components/practice/reader/PracticePreview.svelte` | Legacy spacing/type/border/state contract |
| Modified | `src/lib/components/layout/SiteHeader.svelte` | Overlay-only auth host không chiếm flex slot |
| Modified | `src/lib/styles/master-shell.css` | Topbar geometry giữ shared ownership |
| Modified | `tests/e2e/tu-tap.spec.ts` | Deterministic fixture + geometry/behavior assertions |

## Implementation Steps

1. Khóa capture: `1914×863`, DPR `2`, light/cream, scroll `0`, 3 chương, chờ API và `document.fonts.ready`.
2. Neutralize `.tt-page` padding chỉ ở preview; catalog/practice/rosary không đổi.
3. Đồng bộ preview selectors với legacy, giữ semantic Svelte tốt hơn clickable `<div>` cũ.
4. Đưa auth host ẩn ra khỏi topbar flex calculation nhưng không unmount session/login overlay.
5. Assert topbar/wrap/start/TOC geometry, copy, chapter count, back/start/chapter flow và no overflow.
6. Chụp full-page/crop, overlay với CleanShot; ưu tiên edge/geometry, bỏ qua antialias/profile noise nhỏ.

## Validation

```bash
npx playwright test --config tests/e2e/playwright.config.ts tests/e2e/tu-tap.spec.ts --project=desktop-1440-light --grep "article preview and table of contents"
npm run check:sveltekit
npm run build:sveltekit
npx playwright test --config tests/e2e/playwright.config.ts tests/e2e/tu-tap.spec.ts --project=desktop-1440-light
```

Focused parity case pass. Measured bounds match oracle contract; start→TOC gap exactly `10px`.

## Success Criteria

- [x] Topbar `58px`, wrap `x597 y58 w720`, inner `680px`.
- [x] Start card `y≈261 h≈162`; TOC starts sau gap `10px`.
- [x] Hidden auth host không còn đẩy theme/logo `12px` sang trái.
- [x] Latest-request-wins, retry, back, start confirmation và chapter loading giữ nguyên.
- [x] No production fake data; focus/semantic buttons/dark/reduced-motion preserved.

## Risk Assessment

- Shared header có blast radius: fix được scope vào overlay-only host; smoke shared routes khi broad suite chạy.
- Screenshot nhạy antialias: geometry/computed-style là hard gate; raster diff dùng review evidence.
- Rollback chỉ cần revert scoped class/style/test edits; legacy oracle read-only.

## Security Considerations

Không đổi auth/API. `SessionStatus` vẫn mounted nên nested login overlay, focus containment và session behavior được giữ.

## Unresolved Questions

Không có.
