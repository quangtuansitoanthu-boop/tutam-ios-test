---
phase: 2
title: "Rebuild full-screen album anatomy"
status: pending
priority: P1
dependencies: [1]
---

# Phase 2: Rebuild full-screen album anatomy

## Overview

Replace the generic dialog with a modular full-screen album surface matching production while preserving Svelte state and shared shell ownership.

## Requirements

- Fixed `inset:0` screen; fixed header/banner; independently scrolling track list.
- Production two-row header, back control, album meta, repeat/offline/MP3/stop actions.
- Production banner supports parsed artwork/object-position and topic icon fallback.
- Track rows expose index, play/equalizer glyph, title, optional duration, and icon-only download with accessible name.
- Body scroll locked while open; focus enters the album screen, stays contained, Escape/back closes, trigger regains focus.
- Slide motion matches `.32s cubic-bezier(.4,0,.2,1)`; reduced motion removes the transform transition.

## Architecture

Extract a dedicated `AudioAlbumScreen.svelte` from the already oversized `AudioCatalog.svelte`. `AudioCatalog` keeps album grid/filter-facing selection and download orchestration. The screen receives the selected album, current player snapshot, download state, callbacks, and initial focus target. Do not create a second audio element or local playback state.

Layer contract:

| Layer | Desktop | Mobile `<=768px` |
|---|---|---|
| Album screen | z `450`, full viewport | same |
| Mini-player | z `500`, bottom `0` | z `600`, bottom `60px + safe-area` |
| Bottom nav | hidden | production-visible above album screen, z coordinated with player |
| Shared login | existing higher modal layer | existing higher modal layer |

## Related Code Files

- Modify: `src/lib/components/audio/AudioCatalog.svelte`
- Create: `src/lib/components/audio/AudioAlbumScreen.svelte`
- Modify if needed: `src/lib/domain/audio-artwork.ts` only to reuse existing parsing; no contract change
- Modify: `src/lib/styles/master-shell.css` only for coordinated mobile bottom-nav layer/scroll reserve
- Reference only: `phap-thoai.html`

## Implementation Steps

1. Move selected-album markup/style into `AudioAlbumScreen.svelte`; keep typed props/callbacks explicit and avoid duplicating download/player business logic.
2. Build the header exactly from legacy anatomy: row 1 back + ellipsized title/meta; row 2 repeat/offline/ZIP/conditional stop, `46px` desktop gutter and zero gutter at `<=480px`.
3. Build the banner from album artwork parsed with `parseAudioArtwork`; if absent/failed, show the topic icon. Preserve `10/18/12px` topic/title/description hierarchy and dark-token equivalent.
4. Render semantic `<ol>`/`<li>` rows as full-width buttons plus separate download action. Prevent the download click from starting playback. Format `duration_sec` without inventing missing durations.
5. Apply flex containment (`min-height:0`) and make only the list wrapper scroll. Reserve player/nav/safe-area space; ensure the last track is reachable.
6. On open: save trigger, lock body scroll without jump, move focus to back/title region, and announce the dialog. On close/login handoff: release scroll lock, remove listeners, and restore focus once.
7. Add Escape, focus containment, outside component close event, and reduced-motion handling. Do not retain click-outside dismissal because no backdrop exists in production.

## Todo

- [ ] Full-screen surface replaces centered dialog
- [ ] Header and banner geometry match legacy tokens
- [ ] Album art and fallback render correctly
- [ ] Only track list scrolls; last item stays reachable
- [ ] Focus/scroll lifecycle passes keyboard and login handoff
- [ ] No duplicate audio element or player state

## Success Criteria

- [ ] At desktop, the screen fills the viewport and its fixed bands align within `±2 CSS px`.
- [ ] At `320px`, long Vietnamese title/actions wrap without horizontal page overflow.
- [ ] Back/Escape/shared close event all dismiss cleanly and restore focus.
- [ ] Dark/reduced-motion modes preserve readable tokens and stable layout.

## Risks And Mitigations

- Same z-index for mobile nav/player can produce DOM-order surprises. Assert bounding boxes and clickability, not only computed z-index.
- Body locking can erase prior overflow during login takeover. Save and restore the previous inline value; make cleanup idempotent.

## Security Considerations

Treat album text and URLs as data rendered through Svelte bindings. Do not introduce raw HTML or expose private track URLs through new markup/logging.
