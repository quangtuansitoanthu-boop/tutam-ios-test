# Lunar Calendar Correction

**Date**: 2026-08-13 10:58
**Severity**: High
**Component**: Lunar date computation in SvelteKit and legacy PWA shell
**Status**: Resolved

## What Happened

The site rendered the wrong lunar day at the exact boundary that mattered most. On 13/08/2026 the UI showed `2/7` when it should have been `1/7`, and 12/08 should have been `30/6`. That error flowed into hero/banner copy, events, and notifications because the lunar date is a shared input, not a decorative label.

## The Brutal Truth

This was a bad math bug that survived in three places at once. The frustrating part is we were not debugging edge-case polish; we were shipping a calendar that lied about the day. That is the kind of failure that looks tiny in code review and huge in the browser.

## Technical Details

- Root cause was the same broken new-moon correction copied into three implementations: wrong sign handling plus the omitted `sin(3M')` term.
- The fix was to restore the canonical formula in `src/lib/components/lunar/lunar-calendar.ts`, `src/scripts/lunar-calendar.js`, and `src/scripts/main-application.js`.
- The rollback shell was refreshed with a new cache boundary: `tutam-cache-v37-lunar-fix` and `lunar-calendar.js?v=9`.
- Regression coverage added for the current boundary, Tết, and leap month cases.
- `npm ci` restored already-declared icon dependencies; no manifests changed.
- No API or database contract changed. This was calendar math and shell invalidation only.

## What We Tried

- Rechecked the lunar conversion against the canonical equation instead of guessing from symptoms.
- Added focused tests for the bad boundary so the failure could not hide behind broader green suites.
- Kept the correction aligned across rewrite and legacy paths instead of patching one runtime and hoping the other stayed close enough.

## Root Cause Analysis

We copied a flawed formula across the rewrite, dynamic legacy JS, and main application shell, then kept it in sync by duplicating the mistake. The missing `sin(3M')` term and the bad sign grouping shifted the new-moon boundary enough to flip the visible date. This was preventable. One canonical implementation should have existed first, then the other runtimes should have consumed it.

## Lessons Learned

- Shared calendar math must have one source of truth.
- Boundary dates need explicit regression tests, not just broad happy-path coverage.
- If the formula changes in one runtime, the other runtime gets the same review and the same test.
- Shell cache invalidation is part of the fix when user-visible date output is wrong.

## Next Steps

- Keep the boundary tests in place.
- Keep the fresh cache name and `v=9` asset reference until the rollout window is safely past.
- Treat any future lunar-date change as a cross-runtime change, not a local tweak.
