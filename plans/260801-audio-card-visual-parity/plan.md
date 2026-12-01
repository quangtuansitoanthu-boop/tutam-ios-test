---
title: "Pháp Thoại card visual parity"
description: "Align SvelteKit audio catalog cards with the live legacy production contract."
status: pending
priority: P1
branch: "worktree/sveltekit-full-rewrite"
tags: [frontend, audio, visual-parity, accessibility]
blockedBy: []
blocks: [260731-2259-sveltekit-full-rewrite]
created: "2026-08-01"
---

# Pháp Thoại card visual parity

## Outcome

Make `AudioCatalog.svelte` reproduce the production card in `phap-thoai.html` without changing playback, offline, auth, or API behavior. Production remains the read-only visual oracle.

## Root Cause

- The screenshots are not a controlled A/B: production is `1978×758` with two real albums, artwork and dates; local is `958×838` with one test album, no artwork/date, and a guest-download status. Those differences are fixture/state/viewport, not all CSS defects.
- Rewrite discards artwork `#pos=` metadata in card view (`split('#pos=')`) although the legacy renderer applies it as `object-position`; crop parity can therefore fail.
- Legacy always keeps the topic icon behind optional artwork; rewrite renders image or icon exclusively, so a failed image has no graceful visual fallback.
- Card CSS copy is incomplete: dark thumbnail/card overrides, play-icon scale transition, gold-button hover, and reduced-motion coverage are missing.
- Rewrite formats only `created_at`; production displays `ngay_dang`. Fixtures or migrated rows with only the legacy field render a blank date and alter the footer balance.

## Implementation Plan

1. Freeze a deterministic parity fixture with two production-shaped albums: artwork URLs including one `#pos=`, `ngay_dang`, `created_at`, long Vietnamese title/description, and no transient download status.
2. Extend the `TalkAlbum`/page normalization contract to retain `ngay_dang`; display `ngay_dang` first and fall back to `created_at`, formatted through `Intl.DateTimeFormat('vi-VN')` with hydration-stable input.
3. Reuse `parseAudioArtwork()` per card. Keep the decorative topic icon in the thumbnail layer, place optional `<img alt="">` above it, apply parsed `object-position`, lazy-load below-fold art, and hide failed images to reveal the fallback.
4. Keep semantic Svelte markup: `<article>` container, thumbnail `<button>` with album label, decorative icons `aria-hidden`, heading, metadata, date, and separate play `<button>`. Do not restore the legacy clickable `<div>` or nested actions.
5. Restore only missing legacy card selectors and tokens in `AudioCatalog.svelte`; avoid redesign, new font, new palette, or component dependency.
6. Add focused component/E2E visual assertions, then run Svelte checks and the relevant rewrite audio suite.

## CSS / Markup Contract To Preserve

- Grid: `width:min(900px, calc(100% - 40px))`, `auto-fill/minmax(280px,1fr)`, `20px` gap; at `≤600px`, one column and `14px` gap.
- Card: token surface/border/shadow, `14px` radius, clipped column layout; hover `translateY(-2px)`, stronger shadow and border, without layout shift.
- Thumbnail: `aspect-ratio:16/7`, `object-fit:cover`, parsed crop position; badge at `10px` top/right; fallback icon `44px`.
- Body: `14px 16px 16px`, `6px` rhythm; topic `10px`, title `15px/1.4`, description `12.5px/1.55` clamped to two lines, meta `11.5px`.
- Footer: `8px` top padding and token divider; date/play remain opposite ends; play pill `11px`, `5px 12px`, gold to brown hover.
- Match legacy SVG music/play glyph geometry instead of font-dependent `♫`/`▶` where it affects baseline or raster diff.

## Responsive / Interaction

- Validate `320`, `375`, `390`, `600`, `768`, and desktop widths; no horizontal overflow, clipped Vietnamese text, or footer collision.
- Hover/focus reveals the centered play overlay; play glyph scales to `1.08`; button hover darkens. Keyboard focus remains visible and opening/playing remain distinct actions.
- Touch targets stay effectively `≥44×44px`; do not rely on hover for access. Under `prefers-reduced-motion`, remove card/icon/play transforms and nonessential transitions.
- Restore token-equivalent dark surfaces/thumbnail gradient and verify text, badge, divider, focus, and button contrast in both themes.

## Acceptance Tests

- Capture production and rewrite with identical fixture, viewport, DPR, theme, scroll position, font-ready state, and no hover/transient status; asserted card geometry differs by at most `±2 CSS px`.
- Pixel comparison confirms matching crop, aspect ratio, radius, padding, typography hierarchy, badge, metadata, divider, date and play pill; investigate only intentional anti-aliasing variance.
- Broken/missing artwork reveals the warm fallback without a broken-image glyph; `#pos=` artwork matches the legacy crop.
- Long title/description and `ngay_dang`-only records keep stable card/footer alignment; empty description remains valid.
- Hover, focus-visible, Enter/Space, play, open-album, dark mode, reduced motion, guest/auth states all work without introducing baseline status copy.
- `npm run check:sveltekit`, focused audio component/E2E tests, and `npm run test:rewrite` pass.

## Concerns / Unresolved Questions

None. Compare like-for-like data/state before accepting or rejecting CSS parity.
