---
date: 2026-07-31 19:24
session: authenticated-downloads-online-presence
---

# Journal: 2026-07-31 - Authenticated downloads and online presence

## What Happened

We shipped the download gate and presence heartbeat together because the UI and Worker contract were coupled. `POST /api/downloads/access` now blocks official PDF/EPUB/MP3/ZIP/offline actions unless the session has `downloads:use`, while public reading and public playback stay open. `POST /api/presence` writes opaque browser heartbeats into D1 with an atomic batch strategy: cap 20 active slots per network, one overflow slot, min-write reuse for inactive slots, and a 45s per-slot write guard to keep churn down.

The browser side now renders the auth modal, presence chip, and the v37 physical cutover paths. We had to switch to hard file names for CSS/JS because the old cache behavior was too stubborn to trust query-string aliases. That cutover was annoying, but it was the right call.

## The Brutal Truth

This work was more fragile than it should have been. A tiny mistake in auth scope, cache aliasing, or presence writes would have broken either downloads or the online counter in ways that are hard to see until users complain. The review fixes were not cosmetic; they were the difference between a clean boundary and a leaky one. Exhausting, but necessary.

## Technical Details

- Build verification passed `19/19`.
- Worker verification passed `57/57`.
- The known migration suite caveat remains: snapshot-coupled tests still fail when protected `supabase/storage` is absent from the checkout.
- Staging migration `0008-active-visitors.sql` has been applied.
- Direct Wrangler staging deploy hit Cloudflare API `52x`; staging migration remains applied.
- Production migration was applied, GitHub Actions deployed Worker v37, and verifier + Browser smoke passed.

## What We Tried

- Tightened the server-side capability check before any download action.
- Kept guest read/play paths untouched to avoid breaking the public content flow.
- Moved presence writes behind a D1 batch with overflow and inactive-slot reuse instead of naive per-heartbeat inserts.
- Forced physical `v37` asset paths for CSS/JS so stale PWA caches could not alias the old runtime.

## Root Cause Analysis

The real issue was treating deploy and cache behavior like they were boring infrastructure details. They are not. The app only works because the Worker, D1, and browser boot path all agree on the same contract. Once one layer drifted, the whole thing became unreliable.

## Lessons Learned

If a feature depends on auth, cache invalidation, and persistence at the same time, assume the first pass is wrong and verify each boundary separately. Do not trust legacy caches to behave politely. Do not ship presence tracking without a write budget.

## Next Steps

- Monitor presence D1 write usage after real traffic.
- Keep schema migrations as a manual prerequisite for CI Worker deploys.
- Keep the existing build/worker test counts as the regression baseline.

Status: Complete
Summary: Authenticated downloads, presence heartbeat, and v37 cutover are live; tests, CI deploy, production verifier and Browser smoke pass.
Concerns: Known snapshot migration suite caveat remains.
