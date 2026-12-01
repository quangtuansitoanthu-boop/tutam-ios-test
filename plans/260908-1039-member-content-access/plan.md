---
title: Member content access
status: in-progress
priority: P1
effort: medium
branch: feature/member-content-access
tags: [auth, reader, audio, release]
created: 2026-09-08
---

# Member content access

Accepted outcome: guests can browse every published book, practice item and talk album. Opening a book or practice, starting meditation/rosary or playing audio requires login through the existing modal. Authenticated members retain all existing behavior. User explicitly chose website login gating only; public API payloads and direct PDF/MP3 URLs remain unchanged.

Evidence: SvelteKit/Svelte 5 with a shared session context and quangtu:login-required event. Homepage has multiple article selection paths; practice has article/meditation/rosary entry points; AudioCatalog opens albums and AudioPlayerController owns every playback path. Existing principal-change cleanup stops active work on logout. No schema change is needed for this feature.

Reviewed approach: use a small shared synchronous login guard, gate entry points and reader rendering, protect controller playback, preserve catalog queries and existing member/session cleanup. Verify guest catalog visibility, click and deep-link gates, member use, and logout. Do not implement media authorization, remove catalog entries, reset totals, or modify unrelated documents.

- [x] Inspect owners and confirm website-only scope.
- [ ] Implement guards and focused regression tests.
- [ ] Review and run focused browser tests plus core gates.
- [ ] Ship scoped changes with prior approved reader/play-count fixes; verified database backup before migration 0023; verify production.

Release includes the already approved, locally verified reader tools and track counting fixes. Preserve unrelated completion records and smdv.docx. Production remains unchanged until verification and release checks pass.

Source review: member entry gates implemented and controller load/play blocked for guests. Reader is not mounted for guests. Practice uses existing principal-change cleanup. Review found album selection survived logout; corrected by clearing selected album and URL aliases on principal transition. Re-review found no remaining concrete blocking source defects. Focused helper/controller tests: 18 passed. Full core and browser verification remain pending.

Verification progress: initial core passed 1,018 tests across 131 files, build passed, typecheck 0 errors/26 existing editor CSS warnings. Initial affected desktop browser run: 87 passed, 11 failed, 4 existing skips. Browser evidence found a real album-login cancel/reopen loop: synchronous login event listeners made modal state a dependency of the catalog effect. Guard dispatch now uses Svelte untrack; authentication checks remain reactive. Other failing expectations are being migrated to the accepted member-only use and prior mobile-reader controls, without removing coverage. OAuth return links now preserve content query parameters. Version prepared as 1.2.8. Final core/browser reruns are pending; do not ship until green.

Final source review: PASS. Canceling guest album login now clears the abandoned album selection/URL, preventing later search changes from reopening the login modal. Real authenticated selection and OAuth return intent are preserved. Latest member gate suite passed 5/5, including cancellation/search, provider-button hit tests, deep links, member use and logout. Cross-viewport audio passed 36 with 3 intentional principal-lifecycle skips. The affected desktop batch passed 113 with 4 fixture/precondition failures and 4 intentional dark-baseline skips; all remaining failures were resolved by authenticating real member fixtures, avoiding duplicate deep-link opens, explicitly selecting PDF page 1 and selecting non-warm paper when testing pure black. Final reader-admin file passed 18/18; remaining targeted reader/visual cases passed 4 with 2 light-theme skips. Production paper defaults were not changed. Final core verification is running serially after browser runtime cleanup.

Final core gate passed on the final source (including cancellation cleanup): 1,018 tests across 131 files, build successful, check 0 errors with 26 existing editor CSS warnings. Log: `/tmp/tutam-member-core-release.log`, completed 2026-09-08 11:25:47 local. Local implementation, test and source-review gates are complete. Release and production verification remain pending; the plan stays in progress until those outcomes are verified. See [verification report](../../plans/reports/verification-260908-member-content-access.md).
