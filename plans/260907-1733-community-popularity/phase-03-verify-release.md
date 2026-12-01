---
title: "Phase 3: verify-release"
status: in-progress
---

# Phase 3: verify-release

## Overview

Run focused tests then full core and targeted browser tests. Update owning docs, inspect diff, commit only owned changes, PR review and normal merge to main. Follow Cloudflare deploy workflow with verified D1 backup before migration and production smoke verification.

## Requirements

- [x] Fresh local evidence and no critical review findings.
- [ ] Successful backed-up deployment and production smoke checks.

## Implementation Steps

1. Verify test suite, migration compatibility, auth/visibility and responsive UI.
2. Ship reviewed PR, watch CI, verify live health and new read-only endpoints.

## Todo

- [x] Local verification and documentation.
- [ ] PR, backup, deploy, production verification.

## Success Criteria

Report verified release SHA/PR/workflow and any remaining limitations. Never include raw DOCX or backup data in Git. Roll back deployed code if needed; do not drop new tables or restore DB without assessing newer writes.

Release follow-up: PR #34 merged as 633f851, but CI run 34114179270 stopped in the core gate because the post-test version bump to 1.2.7 left the release-safety assertion at 1.2.6. No backup, migration or deployment ran. Follow-up branch worktree/release-version-guard updates that exact assertion, retaining lockfile equality and migration guard checks. Rerun the entire core after this final version-aligned change; do not bump again for this same-release correction.

Correction verification: 38 focused release-safety tests and the full 1,009-test core passed on the version-aligned 1.2.7 tree, with build and zero-error typecheck. Review found no remaining blocker in the one-line correction. Deployment still pending the follow-up PR and CI.
