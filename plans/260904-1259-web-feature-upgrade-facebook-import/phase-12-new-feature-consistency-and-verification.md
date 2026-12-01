---
title: "Phase 12: Hoàn thiện tính nhất quán và kiểm chứng phần mới"
status: completed_locally
---

# Phase 12: Hoàn thiện tính nhất quán và kiểm chứng phần mới

## Overview

User approved remediation after the 05/09 audit. Reuse the parent contract; this phase supersedes its broad local completion claims wherever the audit found contrary or insufficient evidence. Source: [QA report](../reports/qa-260905-feature-ui-audit.md), [coverage map](../reports/feature-coverage-260905.md).

Outcome: new features fit the existing system visually and work through their user-facing interactions, including keyboard, constrained viewports, persistence and error handling.

Constraints: preserve warm theme and intentional immersive meditation palette; same SvelteKit/Cloudflare monolith, session/CSRF/RBAC/private-by-default contracts; preserve existing dirty changes. No production writes, deploy, commit/push, Meta scraping or bypassing activation/editorial gates.

Non-goals: wholesale redesign, new product features, database schema changes without a proven need, approving doctrine or external Meta permissions on the user's behalf.

## Requirements

- [x] Quote editor and meditation own focus, contain keyboard navigation, restore focus, and retain reachable controls for long text/landscape.
- [x] New controls use readable light/dark theme colors and route-appropriate compact headers; Facebook settings follows existing admin spacing and Vietnamese state copy.
- [x] Destructive import actions confirm their actual consequences; timestamps use consistent Vietnamese two-digit dates.
- [x] Heatmap details work with keyboard/touch and valid semantics; campaign progress has an accessible name; long labels wrap safely.
- [x] Close local behavioral coverage gaps for authenticated reading/quotes, saved audio, PDF offline/speech, accepted practice/community and real editor interactions; repair reproducible implementation defects rather than weakening assertions.
- [x] Focused and full checks pass; before/after visual evidence and independent review verify all changes; owning docs describe current behavior.

## Architecture and files

Direct cause-aligned fixes in existing Svelte components, CSS tokens and route shell. Reuse current dialog patterns; a small shared DOM lifecycle action is allowed only to remove duplicated focus/inert/scroll handling across both overlays. No component library or state subsystem replacement.

Primary touchpoints: `src/routes/trich-dan-cua-toi/+page.svelte`, `MeditationScreen.svelte`, `MeditationChooser.svelte`, `FacebookImportSettings.svelte`, `SiteHeader.svelte`, practice/community components, `guide-page.css`, `tokens.css`. Tests live in existing Vitest/Playwright trees, additions may isolate new-feature behavioral journeys. Docs owner: `docs/design-guidelines.md`, plus only affected routed docs if a discovered bug changes a contract.

## Implementation Steps

1. Revalidate audit against current source; write behavioral regressions for high-severity defects before changes.
2. Fix quote/meditation lifecycle and viewport layout; align admin/personal UI tokens, headings, destructive affordances and accessibility.
3. Execute real local user journeys identified by coverage map, adding persistence/offline/accepted-result assertions and fixing proven bugs.
4. Run narrow tests then check/build/core and E2E serially (shared dist build must not overlap); inspect light/dark mobile/desktop screenshots.
5. Independent reviewer verifies requirements, public contracts, side effects and tests; synchronize phase evidence/docs and report unresolved external verification honestly.

## Todo

- [x] High-severity regression failures captured, fixes verified.
- [x] Consistency/accessibility/confirmation findings repaired and tested.
- [x] Local end-to-end acceptance gaps covered or precise external/device boundary recorded.
- [x] Full verification, visual review, independent code review and docs sync complete.

## Success Criteria

All requirements above proven by executed assertions and rendered evidence, not source-string presence alone. 320/390 mobile and 1440 desktop, light/dark, plus 844×390 landscape. No new failing checks or altered public contracts; do not claim live Meta or physical-device proof from Chromium simulation.

## Current evidence — 2026-09-05

Bounded local acceptance is complete: the fresh 248-case aggregate passed
237 tests with 11 unchanged intentional matrix skips in 8.2 minutes, exit 0.
Independent review accepted this phase at 9.6/10 with zero actionable findings;
this is not a whole-product readiness score. The runner confirmed owned process
cleanup and port 8787 free.
The four required local checks below passed in the final focused run.
The expanded full core exited 0: 886 tests in 125 files, check with 0 errors and 26
preexisting editor warnings, and successful production build. The real QueryClient
principal-cache regression passed 6/6 and is included in the 533 unit/component
tests. The rebuilt focused run passed 34/35; its sole unsettled contrast sample
was corrected to wait for the actual CSS transition, then both light/dark cases
passed 2/2 without lowering the contrast threshold. Earlier editor, Facebook and
offline-remount failures are resolved in the rebuilt journeys.

The controller and independent reviewer accepted 52 fresh captures across 13
routes and four modes: all HTTP 200, no JavaScript errors and no horizontal
overflow. This proves the inspected rendered states, not every possible workflow.
The first full browser run completed with 232 passes, 11 existing matrix skips,
and one old locator ambiguity: the admin delete label also matched the separate
Continue Reading removal label. The exact-name correction passed against the
same persisted data. The fresh baseline rerun exited 0 with 233 passes and 11
existing matrix skips (244 cases, 8.2 minutes), recorded in
[the baseline log](./reports/e2e-baseline-260905.log). It predates the four required
checks below and is not final acceptance of their future test/source state.

Final requirements review identified four additional local wiring checks required
by the accepted audit, now passed in the
[six-case focused run](./reports/required-paths-final-expanded-260905.log):

1. Authenticated reading position from one browser resumes in a second browser
   through the actual Continue Reading/reader controls.
2. An actual source-content revision leaves its displaced annotation visibly
   orphaned, retaining its note without highlighting an unrelated passage.
3. Canceling a PDF download in progress leaves no ready/committed partial copy,
   and retrying can successfully save the complete document.
4. Speak on a real image-only/no-text PDF reports its limitation honestly and
   does not enqueue an utterance.

These are local acceptance requirements, not Meta or physical-device blockers.
The six-case run passed in 31.8 seconds, including both light/dark contrast cases,
strict PDF control hit-testing across three viewports and unoccluded help text
at 844×390. The controller visually confirmed the final PDF panel capture.
[Reading evidence](./reports/reading-convergence-260905.md) proves actual independent
context resume and source-revision orphan preservation. The image-only cleanup
assertion now distinguishes public cache HIT from a fresh manifest read; the
[causal report](./reports/pdf-media-cleanup-260905.md) preserves D1/HTTP evidence
and the passing unchanged-product service regression. No cache policy changed.
The original phase-5 50–80 MB browser measurement remains separately unchecked
in its owning phase: policy tests do not establish measured large-file behavior.
Other deeper matrix combinations remain explicitly unclaimed in the journey
report. All ten phase checkboxes are now backed by the completed fresh aggregate,
focused paths, inspected visuals, docs synchronization and independent acceptance.

- [UI regressions](./reports/ui-regressions-260905.md): preserved red evidence,
  initial passing quote/meditation/header/contrast checks, and heatmap root cause.
- [Saved audio](./reports/saved-audio-sync-260905.md): reproduced lost tombstones,
  normalized-read fix and focused D1/audio checks.
- [Independent source review](./reports/code-review-ui-remediation-260905.md):
  chooser, offline remount/principal safety, PDF annotation contrast and immediate
  editor-state synchronization; distinguishes source resolution from fresh execution.
- [Docs synchronization](./reports/docs-final-260905.md): current owning docs and
  verified links; no full-green claim.
- [Behavioral journeys](./reports/feature-journeys-260905.md) and
  [expanded core log](./reports/core-final-expanded-260905.log): executed representative local
  persistence, offline, accepted-practice, editor and Facebook confirmation checks.
  Retain the journey report's narrower browser and physical-device evidence limits.
- [All-phase reconciliation](./reports/pm-260905-consistency-progress.md): exact
  checklist counts, requirement mappings and unresolved acceptance boundaries.
- [Final full browser log](./reports/e2e-final-260905.log): 237 passed, 11 existing
  intentional skips, zero failures; supersedes the separate baseline aggregate.

## Risks and rollback

Native modal/focus changes can conflict with nested lifecycle and fullscreen: test chooser→session, pause/resume/end, route/unmount and focus restoration. Test server is disposable and owned by one runner; do not run rebuilding suites in parallel. Restore only this phase's scoped edits if rollback is required; never reset the user's dirty worktree. External gates remain with their existing owners and do not excuse incomplete local remediation.
