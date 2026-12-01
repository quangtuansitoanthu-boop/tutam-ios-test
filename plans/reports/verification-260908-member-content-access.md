---
type: tester
date: 2026-09-08
status: passed
version: 1.2.8
---

# Member content access verification

## Summary

Website-only login gating is verified on the local seeded Cloudflare runtime. Guests retain catalogs and public PDF/MP3 URLs; book/practice/album entry, audio, meditation and rosary require login. A real seeded ordinary member session exercises authenticated behavior. No production writes were performed by these tests.

Final source includes synchronous event dispatch isolation and cancellation clearing the abandoned album selection. Browser failures were repaired and rerun; the evidence below combines the broad run with focused file/case reruns, rather than claiming a single uninterrupted green broad run.

## Results

| Verification | Result | Local log |
|---|---|---|
| Final `npm run test:core` after all source edits | 1,018 passed across 131 files; exit 0 | `/tmp/tutam-member-core-release.log` |
| Final member gate suite, including cancel then search and OAuth hit targets | 5 passed | `/tmp/tutam-member-gates-final.log` |
| Affected desktop broad run | 113 passed, 4 failed in reader-admin, 4 intentional skips | `/tmp/tutam-member-desktop-final.log` |
| Final complete reader-admin file, repairing all four failures | 18 passed | `/tmp/tutam-member-reader-complete.log` |
| Audio: mobile light/dark and desktop dark | 36 passed, 3 intentional skips | `/tmp/tutam-member-audio-viewports.log` |
| Reader-admin plus all visual baselines during repair | 58 passed, 4 failed, 8 intentional skips | `/tmp/tutam-member-reader-visual-final.log` |
| Remaining reader/visual cases after repair | 4 passed, 2 intentional skips | `/tmp/tutam-member-reader-targeted.log` |

Together, every affected desktop test is verified: 117 passed and 4 intentional dark-only skips. Cross-viewport audio and visual coverage is green through the listed reruns. Audio cross-viewport preceded the final cancellation-only cleanup; the final desktop audio suite and mobile cancellation regression verified that cleanup afterward.

Final core finished at approximately 11:25:47 Asia/Ho_Chi_Minh. Svelte check: zero errors and 26 existing editor CSS warnings. Build passed with existing CSS/chunk-size warnings. Coverage percentages and performance metrics were not measured.

### Commands

```sh
npm run test:core
npm run test:e2e -- --project=desktop-1440-light member-content-access.spec.ts
npm run test:e2e -- --project=desktop-1440-light member-content-access.spec.ts audio.spec.ts tu-tap.spec.ts library.spec.ts reader-defaults.spec.ts reader-admin-books.spec.ts mobile-layout.spec.ts visual-baseline.spec.ts new-feature-journeys.spec.ts new-feature-accessibility.spec.ts community-popularity.spec.ts reader-mobile-tools.spec.ts
npm run test:e2e -- --project=mobile-390-light --project=mobile-390-dark --project=desktop-1440-dark audio.spec.ts
npm run test:e2e -- reader-admin-books.spec.ts visual-baseline.spec.ts
npm run test:e2e -- reader-admin-books.spec.ts visual-baseline.spec.ts --grep 'reader bookmark reopens|PDF reader toolbar|dark PDF reader'
npm run test:e2e -- --project=desktop-1440-light reader-admin-books.spec.ts
```

## Findings and resolutions

| Failure observed | Cause and verified resolution |
|---|---|
| New session fixtures rejected; book title not found | CSRF hashes must be derived per token using the local session secret. Fixed hashes; used the actual accessible book button rather than mixed-case rendered title. |
| Guest album login reopened immediately after cancellation; opener did not regain focus | Synchronous event listeners added modal state as a dependency of the album effect. Shared guard now dispatches within `untrack`; cancellation/focus regression passes. |
| Cancel then search reopened album login | Pending album selection survived cancellation. Closing guest login clears the abandoned selection; mobile cancel/search regression passes. |
| Album banner expected 113px, received approximately 127px | Existing public play-count row adds height. Assert count text and the current 127px desktop anatomy. |
| Community playback expected zero, received previous tests' plays | Real shared runtime totals persist. Assert increments relative to the observed album baseline. |
| Guide copy missing; 390px player missing | Updated intended guide copy; supplied missing real member precondition before playback. |
| Mobile PDF annotation control hidden | Open the new mobile tools panel before its annotation action. |
| Sepia toggle expected true but received false; pure dark expected black but received warm brown | Approved warm default now starts selected. Selected-state tests avoid toggling it off; pure-dark rendering sets explicit default paper. |
| Cold offline shell did not automatically show login | No catalog candidate is available to trigger entry. Explicit available login opens the shared dialog; no reader opens, saved bytes remain, and authenticated reconnect works. |
| Practice completion expected empty log but received one confirmed repetition | Old assertion read the obsolete unscoped key. Existing source records positive confirmed counts. Test now proves canceled start creates no log and confirmed count creates exactly one correct record. |
| EPUB/PDF download expected focus after export | Old flow closed a login dialog. Real export disables the button while packaging. Actual downloads plus enabled/not-busy completion are verified. |
| Synthetic guest event did not gate reopening | Event alone did not alter actual session context. Clear the real cookie and reload for guest verification, then restore the seeded member cookie. |
| Reader catalog click intercepted after member reload | Preserved article deep link correctly reopened the reader. Navigate to the catalog explicitly before a separate catalog-entry assertion. |
| PDF geometry/cleanup expected page 1 but resumed page 2 | Member cloud position is authoritative. Establish page 1 through the actual UI before geometry checks; bookmark test establishes initial PDF state before verifying ebook isolation. |

All listed failures have passing subsequent coverage; none were suppressed or converted to skips. Existing principal isolation, session CSRF, real media playback, export payloads, and admin scenarios remain exercised. Authenticated practice evidence checks include both delivered requests and queued operations, keyed by session/operation, because successful delivery removes outbox entries.

## Browser artifact and cleanup

[Settled 390×844 guest login over the public audio catalog](../../.artifacts/member-access/mobile-guest-login.png). The dialog owns focus; both Google and Facebook links pass center-point hit testing. The screenshot was inspected after entrance animation settled.

Skips are existing dark-theme-only cases on light projects and the principal logout scenario restricted to desktop light. No skip was introduced to hide a failure.

All disposable test runtimes were stopped. Port 8787 is free and no owned `start-local-runtime.mjs`/Wrangler server remains. No production browser fixture suite was run. `git diff --check` passes.

## Recommendations and unresolved questions

Ready for the parent-controlled release workflow. No unresolved verification blocker. Local `/tmp` logs and ignored screenshot are workstation artifacts, not committed release assets.
