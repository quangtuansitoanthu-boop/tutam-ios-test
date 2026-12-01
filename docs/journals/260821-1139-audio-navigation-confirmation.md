---
title: "Audio Navigation Confirmation"
date: "2026-08-21 11:39"
severity: "Medium"
component: "Pháp Thoại audio navigation"
status: "Resolved"
---

# Audio Navigation Confirmation

## Context

We finished the Pháp Thoại exit confirmation work after the player had already become route-aware. The requirement was narrow but easy to get wrong: protect only active playback when leaving `/phap-thoai`, not every navigation event around it.

## What Happened

`AudioMiniPlayer.svelte` now intercepts `beforeNavigate` only when audio is actually playing and the route transition leaves the `/phap-thoai` family. Same-route navigation and paused playback bypass the guard. The dialog reuses the existing practice confirm surface, so cancel, Escape, and backdrop all mean stay on the page and keep listening.

Confirm is best-effort, not transactional theater: it calls the existing close flow, then navigates. The close path now swallows browser storage failures instead of letting them block teardown, which matters when `writeStoredPlayerState` or `writeStoredAlbumPosition` hits `SecurityError` or quota pressure. Custom unload, tab-switch, and reload handling stayed out of scope on purpose.

## Reflection

The annoying part was making this feel strict without making it brittle. If we had treated every exit like a hard stop, we would have broken harmless same-route moves and paused-state transitions for no real user benefit. The bigger trap was storage: persistence failure should never hold the player hostage. Teardown has to win.

## Decisions

- Guard only active playback exits from `/phap-thoai`.
- Let paused playback and same-route navigation proceed normally.
- Treat cancel, Escape, and backdrop as soft dismissals that preserve state.
- On confirm, save progress, stop playback, and navigate away using the existing close flow.
- Keep unload and tab-switch behavior out of scope instead of half-implementing it.
- Make storage writes best-effort so teardown still succeeds when browser storage is blocked.

## Next

Keep the behavior pinned to the current route contract and regression tests. The current verification was strong enough to ship: Svelte diagnostics `0/0`, unit/component `19/19`, E2E navigation Back/Forward `18/18` across 6 configs, same-route E2E `6/6`, production build passed, and final code review had no actionable findings.

## Unresolved Questions

None.
