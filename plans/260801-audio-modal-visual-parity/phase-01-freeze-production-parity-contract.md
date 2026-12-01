---
phase: 1
title: "Freeze production parity contract"
status: pending
priority: P1
dependencies: []
---

# Phase 1: Freeze production parity contract

## Overview

Freeze one deterministic album/playback/auth state so visual work is compared against production structure, not different data or async timing.

## Context Links

- Target: `/Users/chien/Library/Application Support/CleanShot/media/media_CPcIAKdM5n/CleanShot 2026-08-01 at 12.26.14@2x.png`
- Oracle: `phap-thoai.html:497-819`, `phap-thoai.html:933-1179`, `phap-thoai.html:2133-2265`, `phap-thoai.html:3368-3504`
- Current UI: `src/lib/components/audio/AudioCatalog.svelte`, `src/lib/components/audio/AudioMiniPlayer.svelte`
- Existing gates: `tests/e2e/audio.spec.ts`, `tests/e2e/mobile-layout.spec.ts`, `tests/e2e/visual-baseline.spec.ts`

## Key Findings

- Screenshot is a `3834×1736` @2x raster; working CSS viewport `1917×868`. Confirm DPR/viewport before approving snapshots.
- Visible target state: album “LỤC TỔ ĐÀN KINH GIẢNG – HT. TUYÊN HOÁ”, 20 tracks, track 4 active, mini-player at `0:02 / 45:14`, light theme, download controls locked.
- Legacy screen is a fixed flex column. Header and banner do not scroll; `.pt-as-track-list-wrap` is the only vertical scroll surface.
- Production source values are authoritative for component geometry. Screenshot pixels are authoritative for actual data/state and final visual review.

## Requirements

- Deterministic fixture must contain enough rows to prove scroll/player overlap; include duration and artwork positioning paths.
- Capture states: closed, open/no player, open active-paused, open active-playing, guest locked, authenticated, offline partial/downloaded, transfer busy/stopped/error, dark, reduced motion.
- Settle fonts, SSR hydration, album data, audio metadata and download-state lookup before screenshots.
- Separate structural diffs from record-dependent text/artwork and OS font rasterization.

## Architecture

Extend the existing local-runtime audio fixture and Playwright helpers. Do not intercept core playback/auth APIs for happy paths; reserve routing stubs for deterministic network/quota failures. Save screenshots as Playwright diagnostic attachments first; accept committed baselines only after overlay review.

## Related Code Files

- Modify later: `tests/e2e/fixtures/local-runtime-seed.sql`
- Create later: `tests/e2e/audio-album-visual-parity.spec.ts`
- Optional modify later: `tests/e2e/runtime-helpers.ts`
- Reference only: supplied PNG and `phap-thoai.html`

## Implementation Steps

1. Record a geometry sheet from legacy selectors: overlay/z-index; header padding/gaps; `36px` back; `46px` action gutter; action pill sizing; banner typography; `28px` play cells; `44px` download target; `240px` scroll reserve; mini-player and bottom-nav offsets.
2. Extend the existing E2E album with 20 stable tracks, one long title, durations, and an artwork `#pos=` value. Keep URLs local and use the existing audio asset.
3. Add state helpers that open the album, seed/clear saved position, wait for the offline snapshot, and drive the real player controller into paused/playing track 4.
4. Add auth helpers using the existing session fixture. Assert `/api/downloads/access`, not merely role-prop rendering.
5. Capture target/current screenshots with identical light theme, viewport, DPR, scrollTop and active track. Record any DPR mismatch instead of compensating with arbitrary CSS.

## Todo

- [ ] Geometry contract recorded beside tests
- [ ] 20-row deterministic fixture available
- [ ] Playback/auth/offline states reproducible
- [ ] Screenshot settling has no arbitrary long sleeps
- [ ] Legacy and target assets remain read-only

## Success Criteria

- [ ] Re-running the fixture produces identical album structure and active state.
- [ ] Structural measurements are expressed in CSS pixels and tied to legacy selectors.
- [ ] Screenshot noise sources are controlled before implementation starts.

## Risks And Mitigations

- CleanShot raster scale may not equal browser DPR. Validate `innerWidth`, `innerHeight`, and device scale before using `1917×868` as snapshot viewport.
- HTML audio metadata/autoplay varies by browser. Prefer explicit paused state for geometry; only assert playing animation after Playwright has observed the `play` event.

## Security Considerations

Use only local test accounts/assets. Never copy production cookies, media credentials, or private audio into fixtures.
