# Ship checkpoint — all-phase reconciliation

Status: DONE for reconciliation; feature plan remains **in-progress**.

## Authority and method

Read the complete [feature plan](../260904-1259-web-feature-upgrade-facebook-import/plan.md),
all twelve phase files, the prior
[all-phase reconciliation](../260904-1259-web-feature-upgrade-facebook-import/reports/pm-260905-consistency-progress.md),
and the [accepted ship execution](./ship-260905-25-execution.md). The user approved
the remaining privacy/synchronization repairs and official PR → merge follow-through;
that approval does not waive original measurement, provider or editorial criteria.
No `--yagni` scope reduction applies.

After reading the live CLI help, read-only `ak plan resolve --json` resolved
`tutam/260904-0559` as the current worktree's best match: active, in-progress.
`ak plan status plans/260904-1259-web-feature-upgrade-facebook-import --json`
reported 9/12 phases complete and 68/72 criteria (CLI progress 94%).
A separate read-only count of all phase-file Markdown checkboxes matched it.
Phase files remain authoritative; no live phase-checklist task tracker was
available to hydrate. Read-only `ak plan validate` also returned valid with no
errors. No plan update, closure or checkbox change was needed.

## Complete phase sweep

Counts include both requirement and Todo checkboxes where present; phase 12 has
six requirement and four Todo checkboxes. “Completed locally” records each
phase's bounded evidence, not live provider approval or fresh release acceptance.

| Phase | File status | Checked / total | Reconciliation |
|---|---|---:|---|
| [1 — Foundation](../260904-1259-web-feature-upgrade-facebook-import/phase-01-contracts-privacy-and-migrations.md) | completed_locally | 7/7 | Preserve schema, principal, privacy and migration evidence. |
| [2 — Audio](../260904-1259-web-feature-upgrade-facebook-import/phase-02-persistent-audio-and-library.md) | completed_locally | 5/5 | Persistent audio/player owner unchanged by the repair. |
| [3 — PDF reader](../260904-1259-web-feature-upgrade-facebook-import/phase-03-pdf-reading-experience.md) | completed_locally | 5/5 | Preserve bounded responsive/navigation evidence. |
| [4 — Reading activity](../260904-1259-web-feature-upgrade-facebook-import/phase-04-reading-progress-and-annotations.md) | completed_locally | 5/5 | Typed owner, durable deletion and principal fencing repairs map to existing requirements. |
| [5 — PDF TTS/offline](../260904-1259-web-feature-upgrade-facebook-import/phase-05-pdf-tts-and-offline.md) | in-progress | 5/6 | Actual representative 50–80 MB measurement remains pending. |
| [6 — Automatic practice](../260904-1259-web-feature-upgrade-facebook-import/phase-06-automatic-practice-evidence.md) | completed_locally | 6/6 | Both active manual-write ingresses enforce the accepted cutover; history stays readable. |
| [7 — Guided practice](../260904-1259-web-feature-upgrade-facebook-import/phase-07-guided-practice-experiences.md) | completed_locally | 5/5 | Chapter/scroll cutover fulfills the existing typed resume requirement. |
| [8 — Community](../260904-1259-web-feature-upgrade-facebook-import/phase-08-practice-community-and-achievements.md) | completed_locally | 5/5 | Current-consent projection repairs the existing opt-out privacy requirement. |
| [9 — Facebook](../260904-1259-web-feature-upgrade-facebook-import/phase-09-facebook-auth-and-import.md) | blocked_external | 4/6 | Two live Meta validation criteria remain pending; import stays dark. |
| [10 — Editor/guide](../260904-1259-web-feature-upgrade-facebook-import/phase-10-editor-audit-and-guide.md) | blocked_external | 5/6 | Named human editorial approval remains pending. |
| [11 — Integration/docs](../260904-1259-web-feature-upgrade-facebook-import/phase-11-integration-verification.md) | completed_locally | 6/6 | Historical local evidence retained; current release checks have their own execution gate. |
| [12 — Consistency](../260904-1259-web-feature-upgrade-facebook-import/phase-12-new-feature-consistency-and-verification.md) | completed_locally | 10/10 | Prior bounded acceptance is not promoted to whole-product/provider/device proof. |
| Total | in-progress | 68/72 | Nine complete phases; four original criteria remain unchecked. |

## Four criteria that remain pending

1. Phase 5: measure representative 50–80 MB PDF downloads on supported browsers
   and record actual storage/quota behavior and an enforceable limit. Configured
   80 MB and quota-policy tests, smaller offline journeys and screenshots do not
   satisfy this original local/manual validation.
2. Phase 9: complete and record the live Meta permission/version activation spike.
3. Phase 9: verify a development-mode test account and then a permission-approved
   environment; no scraping fallback or invented provider approval.
4. Phase 10: obtain and document named human editorial approval for doctrinal copy.

These criteria were not executed or newly approved during shipping repair.
The PDF measurement is unfinished local validation, not an external permission
blocker. The Meta and editorial criteria retain their external owners.

## Repair and release boundary

The [approved repair checkpoint](./ship-260905-25-execution.md#approved-remaining-repair-plan--1246-07)
maps immediate consent withdrawal to phase 8; sent/uncertain-create deletion and
stale-response fencing to phases 1/4; principal-safe aggregate compatibility,
typed practice resume and manual-write retirement to phases 1/4/6/7. These are
corrections to accepted contracts, not new phase scope or additional completion
credit. The [practice repair report](./practice-sync-260905-1246-repair.md) preserves
causal red/green evidence, active API proof and the real-browser test handoff.
The [release review](./code-review-260905-ship.md) owns independent adjudication.

At this reconciliation checkpoint the controller reports source freeze, a fresh
full-release run in progress under the tester, and independent review ongoing.
This PM pass did not run or certify that aggregate, browser convergence, final
review, PR/merge, CI archival, production migration or deployment. The ship
execution owner must record those actual outcomes before accepting its gates;
historical phase checks cannot substitute for them.

## Documentation and handoff

The [docs checkpoint](./docs-260905-ship.md#post-repair-documentation-checkpoint--2026-09-05)
records the smallest API guard update, the verified architecture/journal pointers
and the PDR requirement-ID correction. Local validation checked 42 relative
file/anchor links across the two docs and two reports, all 19 unique PDR IDs,
and whitespace/final newlines without errors. No product source, tests, config, original plan files,
Git state, running process or production data was changed by this reconciliation.

Unresolved reconciliation questions: none. Do not mark `tutam/260904-0559`
complete or close it while the four criteria above remain unverified.
