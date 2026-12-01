# Official ship preflight — 05 September 2026

Status: DONE_WITH_CONCERNS for this bounded preflight. The overall ship is paused before commit, push, PR creation, migration, or deployment.

## Scope and authorization

The user authorized `ak-ship official` through PR and merge to `main`, including the existing requested changes. This delegate was limited to Git/GitHub preflight, one release-tracking issue, safe target integration, and this report. It did not receive authority to commit, push, create a PR, merge into `main`, stage artifacts, migrate, or deploy at this stage.

Read the installed Git, context-engineering, and shipping skills plus the relevant safety, merge, GitHub CLI, ship-workflow, detection, and writing-language references. The explicit bounded scope superseded generic skill examples that stage all files, check out the target branch, or push. No target checkout, stash, reset, force push, or source edit occurred.

## GitHub tracking and language

Created and verified one open issue:

[#25 — release: ship DOCX feature upgrades and local consistency repairs](https://github.com/quangtuansitoanthu-boop/tutam/issues/25).

An open-issue check immediately before creation returned no issues. The issue covers the implemented reading/PDF, audio, practice/community, Facebook, editor/guide, and local consistency scope. It records the accepted local evidence without asserting full production readiness and explicitly leaves these boundaries open:

- Actual representative 50–80 MB browser download/storage/quota measurement.
- Meta approval, live Graph version, and approved-account verification.
- Named editorial approval of doctrinal guidance.
- Physical-device behavior and release operational gates.

The requested language resolver `/Users/chien/.claude/hooks/lib/writing-language.cjs --json` returned `language: en`, `source: default`, `fallbackReason: null`, and no rejected values. The issue body uses English and its title is English conventional form. No social publishing occurred.

## Remote integration result

| Check | Verified result |
| --- | --- |
| Repository | Private `quangtuansitoanthu-boop/tutam` |
| Current branch | `worktree/c-ti-liu-kin-trc` |
| Detected default target | `refs/remotes/origin/main` |
| Fetch | `git fetch origin main` exited 0 |
| Current HEAD | `8f2eed51c901216a8de1c24dd8700dfd8eb6778e` |
| Refreshed `origin/main` | `8f2eed51c901216a8de1c24dd8700dfd8eb6778e` |
| Merge base | Same SHA |
| `origin/main...HEAD` divergence | 0 remote-only / 0 feature-only commits |
| Incoming changed paths | None |
| Staged paths | None |

Target integration is already up to date. No merge command or merge commit was necessary because the two tips are identical. No conflict resolution or dirty-file mutation occurred. The requested feature changes remain uncommitted in the shared worktree; empty committed divergence does not mean the release has no changes.

## Publication hygiene inventory

Before this report was added, the worktree had 132 tracked changed paths and 329 untracked files. Filename-based inspection found no unignored `.env`/`.dev.vars`, credential JSON, or private-key filename candidates. A path-only high-confidence heuristic checked 323 text files and found no candidate private keys, provider tokens, JWTs, or credential-bearing database URLs. This is **not complete secret clearance**: no staged release set exists, binary trace contents were deliberately excluded, and the controller owns the final publication audit. No secret values were printed.

Thirteen currently unignored raw `trace.zip` files total **66,156,748 bytes**. Their owning directories are:

- `plans/260904-1259-web-feature-upgrade-facebook-import/reports/ui-regressions-260905-heatmap-red/`
- `plans/260904-1259-web-feature-upgrade-facebook-import/reports/ui-regressions-260905-red/`
- `test-results-ui-green/`
- `test-results-ui-meditation-red/`

The two `test-results-ui-*` directories also contain runner-state and error-context files. `.gitignore` ignores `test-results/` and `*.log`, but does not cover these sibling UI-result directories or raw traces preserved under plans. They were neither staged, deleted, nor published. Keep raw traces and runner artifacts local pending the controller's hygiene decision; retain requested source, plans, and approved screenshots. No broad staging command was used.

New migration paths in the release worktree are `migrations/0017-user-activity-foundations.sql`, `0018-audio-library-and-speaker.sql`, `0019-facebook-auth-import.sql`, `0020-practice-community-achievements.sql`, and `0021-facebook-import-scan-continuation.sql`. This task did not apply them or query production D1.

## Blocking release gate handed back

After this preflight, the controller reported a verified operational blocker: three required Facebook secrets are missing from both production workers; official Wrangler deployment fails this readiness condition, while CI applies migrations before deployment. The controller also reported that migrations 0017–0021 remain pending in the production read-only inventory. These operational observations belong to the controller's checks, not commands performed by this delegate.

A push/merge to `main` triggers CI, migrations, and production deployment. Therefore the overall ship must remain paused for the controller/user decision and backup/secret/migration gate resolution. This report does not authorize filling secrets, changing deployment gates, running migrations, or triggering the workflow. The tracking issue remains open; its release-safety checklist is not complete.

## Evidence boundary and handoff

The [accepted plan](../260904-1259-web-feature-upgrade-facebook-import/plan.md) and [all-phase reconciliation](../260904-1259-web-feature-upgrade-facebook-import/reports/pm-260905-consistency-progress.md) record 886 core tests, successful check/build, 237 browser passes with 11 intentional skips, and the remaining original/manual and external gates. This preflight read that evidence; it did not rerun tests or broaden those claims.

Completed side effects: one GitHub issue, local fetch/ref refresh, and this report. No commit, push, PR, merge to `main`, stage, stash, production mutation, or long-running process was created. Preserve the dirty worktree and resume only from the controller's resolved release gate.

## Final publication audit checkpoint — 2026-09-05

The controller confirmed user approval, final tester GO and independent aggregate
APPROVE, then authorized three focused commits, normal feature-branch push and PR
creation; actual PR review/merge remains controller-owned. Earlier pending-user
wording above is historical. This checkpoint records the pre-commit audit, not a
claim that publication or deployment has already occurred.

The staged inventory has 452 paths: 244 feature/source/migration/font/test paths,
10 release safety/config paths, and 198 owning documentation/plan/curated-evidence
paths. It includes 118 PNG files, four dedication fonts and their existing SIL OFL
license. The tester restored prior evidence and removed its temporary sibling;
fresh results stay under ignored `test-results/ship-release-260905`. Path-negative
checks found no staged dotenv, private backup, raw trace/error-context/runner-state,
credential filename or log. No raw artifact was deleted by this pass.

Staged-diff Gitleaks returned no findings. Full indexed-text Gitleaks scanned 327
files and returned one `generic-api-key` finding at `src/lib/browser/presence.ts:35`.
It is the unchanged public `STORAGE_KEY` namespace for localStorage; the visitor
value is generated separately by `crypto.randomUUID`. The controller verified it
as a non-credential false positive. Scanner exit 1 is recorded honestly for that
full-text pass; no secret value, exclusion rule or weakened scanner was added.

The first all-files whitespace check found spaces on eleven empty CSS lines in
`MeditationScreen.svelte` and the quotes route, plus an inventory EOF blank. The
controller authorized only that mechanical cleanup. Before re-staging, both
Svelte files compared byte-for-byte equal to their indexed pre-edit blobs after
removing EOL spaces. Follow-up `npm run check` passed with zero errors and the
same 26 warnings. Independent delta review reconstructed the original entire
source fingerprint by reversing only those spaces; the new 247-path fingerprint
is `8d04dd275454535ca025d3d08d7cdff28a75ff6712e078ab9dfc6da640635190`.
The remaining exact path exceptions are intentional syntax:

- `plans/260904-1259-web-feature-upgrade-facebook-import/reports/code-reviewer-260904-final-whole-diff.md`:
  two spaces at lines 3–4 are Markdown hard breaks.
- `tests/e2e/fixtures/image-only.pdf`: fixed-width xref records require their
  trailing spaces; changing them risks invalidating the PDF fixture.

`git diff --cached --check` passes with only those two explicit path exclusions.
No Git/global whitespace configuration was changed. A local hook blocked optional
direct `.git/hooks` inventory; that policy was respected without bypass. Normal
Git operations remain available. The original plan is still 68/72, in-progress;
its eventual PR link must be index-only and must not complete or close the plan.
