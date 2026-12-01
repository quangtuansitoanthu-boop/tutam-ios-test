# Consistency progress reconciliation — 05 September 2026

Status: DONE_WITH_CONCERNS for this reconciliation; overall plan IN PROGRESS.
Phase 12 is accepted at 9.6/10 with zero actionable findings, including the fresh
248-case aggregate. Original phase-5 large-PDF measurement remains unperformed.

## All-phase sweep

Read the main plan and all twelve phase files. Preserve earlier local completion;
phase 12 owns newly discovered defects and stronger acceptance, rather than
silently rewriting prior evidence. Review found an omitted original phase-5
measurement criterion; it is now explicitly unchecked alongside the three
external gates in phases 9/10. This corrects the prior 58/71 accounting.

| Phase | File status | Checked / total | Reconciliation |
|---|---|---:|---|
| 01 Contracts/privacy/migrations | completed_locally | 7/7 | Historical foundation retained; new offline principal/cache hardening maps to 12 and phase 01 privacy contract. |
| 02 Audio/library | completed_locally | 5/5 | Saved-audio tombstone fix and two-context save/remove journey passed, including accepted final aggregate. |
| 03 PDF reader | completed_locally | 5/5 | Historical spread/navigation preserved; current annotation control and visual confirmation map to 12. |
| 04 Reading/quotes | completed_locally | 5/5 | Dialog, dark annotation and authenticated journeys map to 12; historical checkboxes are not new execution proof. |
| 05 PDF TTS/offline | in-progress | 5/6 | Verified 80 MB/quota policy retained; original actual 50–80 MB browser measurement explicitly pending, not an external dependency. Cold reopen/remount and principal-cache tests do not prove it. |
| 06 Automatic evidence | completed_locally | 6/6 | Accepted practice/idempotent replay integration maps to 12. |
| 07 Guided practice | completed_locally | 5/5 | Session and native chooser handoff/landscape checks map to 12. |
| 08 Community | completed_locally | 5/5 | Heatmap, campaign names/wrapping, accepted contribution/public opt-in and PNG decode map to 12. |
| 09 Facebook | blocked_external | 4/6 | Meta permission/version spike and approved-account verification remain unchecked; local settings/confirmation remediation maps to 12. |
| 10 Editor/guide | blocked_external | 5/6 | Human doctrinal approval remains unchecked; immediate-save and line-height repairs map to 12. |
| 11 Integration/docs | completed_locally | 6/6 | Historical pass retained with explicit supersession; fresh final gate belongs to 12. |
| 12 Consistency/verification | completed_locally | 10/10 | Four required paths, fresh 248-case aggregate, visuals/docs and independent review accepted. |
| **Total phase checkboxes** | **in-progress overall** | **68/72 (94.4%)** | Nine locally complete phases, two externally gated phases, one phase pending original local/manual measurement. |

The main plan has a separate historical nine-item success checklist. It is not
included in the 72 phase-item denominator. Phase 12 contains six Requirements
and four Todo checkboxes; both sets are included. The CLI truncates the overall
percentage to 94, while the arithmetic ratio above is 94.4%. The additional
unchecked item records original phase-5 requirement/step 5, not added scope.
After phase-12 acceptance, progress remains 68/72 until the measurement and
three external criteria are independently proven.

## Phase-12 requirement mapping

| Requirement | Proven/current work | Final acceptance |
|---|---|---|
| Focus, modality and reachable quote/meditation actions | [UI report](./ui-regressions-260905.md) preserves failed bounds/focus. [Journeys](./feature-journeys-260905.md) and [review](./code-review-ui-remediation-260905.md) include native chooser reverse-Tab/background-focus repair and bounded quote/landscape controls. | Accepted in fresh aggregate and independent review. |
| Theme, personal headers, Facebook spacing/copy | Scoped foreground tokens, readable inputs, compact personal headers and matching settings insets accepted visually; settled PDF light/dark contrast rerun passed 2/2. | Accepted in fresh aggregate and independent review. |
| Destructive import confirmation and dates | Populated local token-free ledger fixtures exercise cancel without writes, accepted managed-vs-edited removal, real 204 disconnect, reload and preserved edited content. Rebuilt journeys passed without live Meta. | Accepted in fresh aggregate and independent review; no live Meta claim. |
| Heatmap, named campaign progress, long text | Main accessibility cases pass; real local campaign lifecycle and semantic daily details exercised. Final route captures show no horizontal overflow. | Accepted in fresh aggregate and independent review. |
| Behavioral journeys and cause-aligned repairs | [Journeys](./feature-journeys-260905.md) records passing two-context annotations/audio, cold offline PDF, remount/reconnect, accepted rosary/campaign/public opt-in/PNG decode and immediate editor saves/line-height reopen. QueryClient ownership regressions passed 6/6 within final core. | Accepted with the four additional required paths below; representative limits retained. |
| Full tests, review, screenshots and docs | [Docs pass](./docs-final-260905.md) complete; [expanded core log](./core-final-expanded-260905.log) passes 886 tests/125 files plus check/build. Controller/reviewer accepted 52 route captures and targeted final PDF/reading evidence. | Full E2E 237 passed/11 intentional skips; independent review 9.6/10, zero actionable findings. |

The four Todo items are composites of these requirements. All six requirements
and four Todo items are now checked using CLI after final evidence and explicit
independent acceptance; no earlier partial run was treated as sufficient.

The table's final-aggregate conditions refer to the eventual test/source state,
not merely the now-green baseline. Reviewer adjudication requires four local
paths before requirement 5 and the composite Todo can close: actual two-context
reading-position/resume; real source-revision orphan warning with preserved note
and no false highlight; in-progress PDF cancellation with no committed partial
copy plus successful retry; real no-text PDF Speak feedback without an utterance.
All four now pass in [the six-case focused log](./required-paths-final-expanded-260905.log),
alongside two contrast cases and strict three-viewport PDF control assertions.
[Reading evidence](./reading-convergence-260905.md) records exact server/reader
position convergence and actual source-revision orphan/note preservation.
[Media cleanup evidence](./pdf-media-cleanup-260905.md) distinguishes cached public
bytes from fresh 404 reads after the image-only fixture's real tombstone; its
service regression is included in expanded core. No policy change was needed.
The bounded paths are verified, not deferred into external/device limitations.

## Latest execution snapshot

Expanded `test:core` exited 0: **886 tests in 125 files**, check **0 errors / 26
preexisting CKEditor warnings**, production build passed. Counts: migration 11,
parity 14, unit/component 533, auth 80, API 59, server 91, PWA 14, jobs 14,
deployment 25, worker 45. The actual QueryClient tests passed 6/6 and are included.

Earlier 29/33 focused failures are historical: line-height persistence was repaired
and test initial-state/status/text expectations corrected. Final rebuilt focused
run: 34/35; sole remaining sample observed a running CSS transition. Condition-based
settled-state synchronization retained 4.5:1 and both exact light/dark cases passed
2/2. Populated Facebook confirmation, editor immediate saves and offline remount/
reconnect passed. [Journey report](./feature-journeys-260905.md) owns details.

Controller/reviewer accepted **52 captures, 13 routes × four modes**, all HTTP 200,
no page JavaScript errors and no horizontal overflow. First full E2E: 232 passed,
11 existing skips, one legacy broad delete-label ambiguity. Its red log is
preserved; the exact-name test-only repair retained real Continue Reading data.
The [preserved baseline aggregate](./e2e-baseline-260905.log) records **233 passed,
11 existing matrix skips, 244 cases in 8.2 minutes**, exit 0 per runner. It
predates the four adjudicated local checks and cannot establish their coverage.
The expanded six-case focused run passed 6/6 in 31.8 seconds after the PDF panel
was moved outside overflow and above the comments controls. Strict hit-testing
and 844×390 help-text checks retain the viewport invariant; the controller visually
confirmed the final PNG is unoccluded. Fresh full E2E completed against the frozen
final state: **237 passed, 11 existing intentional matrix skips, 248 selected,
zero failures in 8.2 minutes**, exit 0. [Final log](./e2e-final-260905.log) EOF was
independently read; it is not the baseline log. Runner reports zero retries or
observed flaky cases and confirmed no owned harness/runner process and port 8787
free. Independent reviewer accepted phase 12 at **9.6/10, zero actionable findings**.
This score applies only to the bounded remediation, not whole-product readiness.

## Tooling and durable status

Read installed `ak-project-management` and hydration/progress/reporting references;
discovered current CLI help. `ak plan update tutam/260904-0559 --status in-progress
--current-phase 12` updated canonical plan status, and `ak plan phase update`
attached index-owned notes/evidence. Live help explicitly rejects phase status
updates and exposes only all-checkbox `check`/`uncheck`; `check` was withheld until
all ten items were proven, then executed on phase 12. The controller approved the documented narrow file
fallback for phase-12 frontmatter and its missing main-table row, followed by
reindex. This interim sync uses the same documented fallback to reopen phase 5
and expose its omitted original measurement; existing proven checkmarks and
external gates are unchanged. Index notes for phases 5/12 were updated by CLI.

Canonical phase-12 frontmatter and main table now read `completed_locally` /
Completed locally via the approved narrow fallback. Overall status remains
`in-progress` via CLI, with current phase 5 for its pending measurement. Reindex
projects the ten checked items without erasing external gates. `ak plan validate`
reports valid; all 43 local Markdown link targets across main plan, all phases
and this report exist, and scoped
`git diff --check` passes. No tests/build/runtime commands were run by this pass.

## Remaining boundaries

- Phase-12 acceptance: complete; all four adjudicated local paths and final gates passed.
- Original phase-5 local/manual measurement: actual representative 50–80 MB
  downloads/storage/quota remain unverified. The checked policy item is narrower;
  an 80 MB numeric unit assertion is not browser measurement. This is not a Meta
  blocker and remains in scope even after bounded phase-12 acceptance.
- Deeper representative browser limits: long-document memory and outline
  permutations; full accepted meditation/scripture/model-chant/
  talk journeys; badge selection/presence expiry; every editor image/preview/zoom
  combination. These are narrower unexecuted cases, not secretly counted as passes
  or blockers substituted for the accepted representative remediation scope.
- External: Meta `user_posts` approval and live Graph/version/account verification;
  named doctrinal reviewer sign-off remain phases 09/10 blockers.
- Device: Chromium does not prove physical-device speech/motion/fullscreen or other
  browser engines. Preserve
  explicit evidence limits; do not count these as local suite passes.
- Operational: no production mutation, issue/PR action, commit, push or deploy.

Unresolved mappings: none. Phase 12 is locally complete; overall completion is
withheld for the original measurement and three external checklist items above.
