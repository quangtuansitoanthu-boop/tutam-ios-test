# Admin Content Managers

**Date**: 2026-08-06 19:25
**Severity**: High
**Component**: Admin shell / content managers / browser catalogs
**Status**: Resolved

## What Happened

We turned `/admin/phap-thoai` and `/admin/tu-tap` into dedicated admin inventory pages, but the work only stayed sane because we reused the existing editor surfaces instead of inventing new ones. `AudioAdminPanel` kept handling Pháp thoại, and `ArticleAdminModal` kept handling Tu tập. The public routes still keep inline authoring, so we did not split the product into two competing edit flows.

The ugly part was session expiry. A refresh could race with a forced session check and leave stale admin state mounted long enough to be misleading. We fixed that by treating `getBrowserSession({ force: true })` and `SESSION_CHANGE_EVENT` as hard invalidation points, bumping a refresh generation, aborting the active controller, and redirecting to `/?login=1` immediately on role loss.

## The Brutal Truth

This was one of those changes where the easy version would have been a mess. Forking editor logic would have created two more stale-maintenance traps. Ignoring the expiry race would have left admins looking at content they were no longer allowed to touch. That is exactly the kind of bug that feels small in code review and becomes a support headache later.

## Technical Details

Admin catalog reads now page through existing resource routes with `limit=500&offset=N`, because the default response cap would have truncated the inventories. The offset expansion is backward-compatible and did not add a new endpoint or capability surface.

The admin inventory managers use generation + abort guards around refreshes, plus `SESSION_CHANGE_EVENT` listeners, so stale fetches cannot win after logout or role loss. The responsive layout also had to switch cleanly to table-to-card rendering on narrow screens, with the mobile admin drawer staying usable.

Evidence was solid: `svelte-check` 0/0, focused unit/component 15/15, server 26/26, API 22/22, Playwright `admin-content-managers` 3/3, build pass, and Browser desktop/mobile with 0 warnings/errors. Review found 2 Medium issues; both were fixed before the final pass.

## What We Tried

- Reused the existing audio and article editor components instead of building new admin editors.
- Added bounded paging to admin inventory loaders so the lists are complete.
- Added abort + generation fencing around session refreshes so stale responses cannot overwrite current state.
- Kept the admin shell responsive instead of creating a separate mobile-only path.

## Root Cause Analysis

The root problem was assuming the existing session refresh path was enough for a live admin inventory screen. It is not. Those pages can sit open while session state changes underneath them, so we needed explicit invalidation and cancellation, not just a passive re-fetch.

## Lessons Learned

- Reuse is correct only when the underlying contract really is the same; here it was, so forking would have been self-inflicted damage.
- Admin lists should never trust a single unpaged response when the data can grow.
- Session loss must kill stale authoring state immediately, not “eventually.”
- Narrow-screen admin UI needs browser proof, not optimism.

## Next Steps

None. The feature is covered by the focused regression suite, Browser verification, and the updated docs contract.

## Unresolved Questions

None.
