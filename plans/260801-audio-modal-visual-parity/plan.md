---
title: "Pháp Thoại full-screen album visual parity"
description: "Reproduce the production full-screen Pháp Thoại album, playback states, download gate, and persistent mini-player in the SvelteKit rewrite."
status: pending
priority: P1
branch: "worktree/sveltekit-full-rewrite"
tags: [frontend, audio, visual-parity, accessibility, auth]
blockedBy: []
blocks: [260731-2259-sveltekit-full-rewrite]
created: "2026-08-01T05:41:20.727Z"
createdBy: "ck:plan"
source: skill
---

# Pháp Thoại full-screen album visual parity

## Outcome

Replace the rewrite's centered `760px` album dialog with the production full-viewport album screen shown in `CleanShot 2026-08-01 at 12.26.14@2x.png`. Preserve existing SvelteKit player, offline database, API, and auth behavior; change component anatomy, state rendering, responsive layering, and regression coverage only. `phap-thoai.html` stays the read-only oracle until cutover.

## Production Contract

- Source raster: `3834×1736`; compare at its matching `1917×868 @2x` CSS viewport after confirming browser DPR.
- Fixed album screen: `inset: 0`, production z-layer `450`, warm token background, slide-in/out motion `320ms`.
- Two-row top area: `10px 14px` padding, `8px` row gap; `36px` back button; title/meta `15px/11px`; second-row pill actions aligned after the `46px` back gutter.
- Album banner: `20px 20px 16px`, `16px` gap, art/icon + topic/title/description; title `18px`, topic `10px`, description `12px`.
- Track surface: only it scrolls; list `8px 0`; rows use `12px 18px`, `28px` number/play columns, flexible title, optional duration, `44px` download target; `240px` bottom reserve.
- Persistent mini-player remains above the album screen. Desktop: viewport bottom. Mobile `<=768px`: above the `60px` bottom nav; speed/timer/volume collapse at `<=480px` as already contracted.

## Parity Gaps

| Area | Rewrite now | Production target |
|---|---|---|
| Container | Dimmed overlay + centered `760px`, `88vh` dialog | Edge-to-edge route-like album screen |
| Header | Topic/title + close button | Back/title/meta row + repeat/offline/MP3 action row |
| Banner | Plain description inside dialog | Full-width warm banner with art/icon and album hierarchy |
| Tracks | Two-column dialog rows, text `🔒 MP3` button | Full-width rows with number, circular play state, duration and icon download |
| Playback | Row does not expose global active/playing state | Active gold tint, play/equalizer state, remains synced with mini-player |
| Download | Static lock copy; limited visual auth distinction | Guest lock decoration, authenticated unlocked state, busy/progress/stop/error states |
| Lifecycle | Click-outside close only | Back/Escape/close event, scroll lock, focus containment/return, mobile layer contract |

## Constraints

- No API, D1/R2, IndexedDB v1, storage key, Media Session, or download authorization contract change.
- Public listening stays available to guests. Every official offline/ZIP/track download still calls the server authorization gate; role-driven visuals never replace authorization.
- Reuse `tokens.css`, current system typography, parsed album artwork, `AudioPlayerController`, and shared login modal. No new UI/font/icon package.
- Preserve dark mode, reduced-motion, visible focus, and effective touch targets `>=44×44px`.

## Phases

| Phase | Name | Status |
|-------|------|--------|
| 1 | [Freeze production parity contract](./phase-01-freeze-production-parity-contract.md) | Pending |
| 2 | [Rebuild full-screen album anatomy](./phase-02-rebuild-full-screen-album-anatomy.md) | Pending |
| 3 | [Align playback download and mini-player states](./phase-03-align-playback-download-and-mini-player-states.md) | Pending |
| 4 | [Automate responsive visual acceptance](./phase-04-automate-responsive-visual-acceptance.md) | Pending |

## Dependencies

- Blocks `plans/260731-2259-sveltekit-full-rewrite` Phase 10 parity/cutover approval.
- Phase 7 audio architecture is already complete locally and is the implementation base.

## Acceptance Criteria

- Target album/state renders with matching full-screen anatomy at `1917×868 @2x`; asserted structural geometry stays within `±2 CSS px` of the legacy CSS contract.
- Current album/track/play-pause state is identical in the album rows and persistent mini-player, including repeat, speed, timer, artwork fallback, seek, next/previous, and route survival.
- Guest downloads open the one shared login and restore focus to the initiating action; authenticated downloads show no misleading lock but still pass `/api/downloads/access`.
- `320×812`, `375×812`, `390×844`, `768px`, and desktop have no horizontal overflow, hidden rows, or controls beneath the player/nav/safe area.
- Focused component/E2E gates, `npm run check:sveltekit`, `npm run build:sveltekit`, and `npm run test:rewrite` pass.

## Open Questions

None. Production screenshot + legacy CSS/behavior are the approved parity source; accessibility fixes may improve non-visual behavior without changing its anatomy.
