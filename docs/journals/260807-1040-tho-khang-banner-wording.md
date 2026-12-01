# Thọ Khang Banner Wording Fix

**Date**: 2026-08-07 10:41
**Severity**: Medium
**Component**: `src/lib/components/lunar/ThapTraiBanner.svelte` / `src/lib/components/lunar/ThapTraiBannerMessage.svelte`
**Status**: Resolved

## What Happened

This was the official ship session for the Thọ Khang banner wording fix on branch `worktree/fix-tho-khang-banner`, linked to GitHub issue #5 and targeting `main`. The lunar banner was still phrasing a Thọ Khang-only day as if it were Thập Trai. On 2026-08-07, with lunar date 25/6, `isThapTrai=false`, and `Tho Khang Nguyet Hoi`, the copy path was wrong because the old Svelte markup was unconditional and tied devotional wording to the presence of event data instead of the actual event type.

## The Brutal Truth

This was a bad wording bug, not a subtle one. The data was present, but the component lied about it. That is exactly the kind of mistake that slips past casual review and then looks stupid once someone checks a fixed date in the browser. The fix therefore required fixed-date verification plus the full release gate before landing.

## Technical Details

- Root cause was inline Svelte copy that assumed every event with `kiengDam` should still be framed as Thập Trai.
- The fix split the message into an SSR-testable renderer and separated devotional copy from Thọ-Khang-only copy.
- Focused red/green test cycle: 1 failure before the fix, then 5/5 passing after.
- Full verification passed: 218/218 unit/component tests, `svelte-check` 0/0, build pass.
- Browser check on the fixed date verified the DOM and showed no page errors.
- Code review came back at 9/10, then the remaining concerns were resolved.
- The full project release gate passed, including 194/194 E2E tests.

## What We Tried

- Pulled the banner wording out of the main component so the text could be tested independently.
- Added a regression test for the exact Thọ Khang-only case.
- Kept the existing devotional wording for genuine Thập Trai and vía combinations.
- Kept the ship scoped to the journaled fix instead of broadening it into unrelated banner cleanup.

## Root Cause Analysis

The component mixed event detection and prose generation in one branch. That made the render logic brittle and hid the bug behind a broad condition instead of a specific message contract. In short: we shipped one branch too many and no clean boundary between calendar state and copy.

## Lessons Learned

- Date-sensitive religious copy needs its own renderer and a regression test, not inline branching.
- A negative case matters here as much as the happy path.
- If the UI can misstate a day’s meaning, it needs a fixed-date browser check, not just snapshot-level confidence.
- Ship notes need to distinguish a calendar-data bug from a presentation bug.

## Next Steps

Keep the regression in place and treat any future banner wording edits as test-covered changes. The official ship is tracked by issue #5 and uses a pull request targeting `main`.

## Unresolved Questions

None.
