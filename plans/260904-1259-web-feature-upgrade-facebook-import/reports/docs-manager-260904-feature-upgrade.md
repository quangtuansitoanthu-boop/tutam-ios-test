# Documentation reconciliation: feature upgrade

## Outcome

Reconciled the evergreen documentation with the implemented reading, audio,
practice-community, Facebook login/import and migration boundaries. No product code,
tests, configuration, migrations or deployment state were changed.

## Changed authority surfaces

- `README.md`: removed the Google-only login claim and routed local OAuth setup to the
  operations guide.
- `docs/api-contract.md`: added the Facebook, reading activity, automatic practice,
  leaderboard and campaign route boundaries; recorded provider-neutral ownership,
  private/opt-in rules, official Graph API-only import, encrypted server-side tokens
  and the disabled-by-default import switch.
- `docs/system-architecture.md` and `docs/codebase-summary.md`: added stable navigation
  to the executable owners for offline PDF, reading activity, persistent audio/library,
  practice sessions/community/campaigns and Facebook reconciliation.
- `docs/deployment-guide.md`: updated local Google/Facebook OAuth setup, made
  Advanced Access/App Review and `user_posts` an import gate, retained
  `FACEBOOK_IMPORT_ENABLED=false` as an explicit rollout decision, and added a verified
  D1 backup gate before durable migration application.
- `docs/project-overview-pdr.md`: recorded the product/privacy constraints, including
  provider linking, device-scoped offline media, private-by-default practice profiles,
  explicit public opt-ins and top-10 accepted-activity ranking.
- `docs/code-standards.md` and `docs/design-guidelines.md`: removed stale provider
  assumptions and aligned storage, security and risk-scoped test guidance.

## Evidence and validation

- Claims were checked against migrations `0017`-`0021`, `handleApiRequest`, Cloudflare
  env types, Wrangler manifests, `package.json`, domain services/repositories/browser
  owners, and the focused auth/server/API/unit/jobs tests named by the docs.
- Verified all relative Markdown link targets and all exact backticked source/test/
  migration/config paths in the changed documents exist.
- Verified documented config keys against both Wrangler manifests and their runtime
  owners.
- Searched evergreen docs for the obsolete Google-only login/session wording; none
  remains. `git diff --check` passes.
- No production migration, deploy, secret mutation or test run was performed; this was
  a documentation-only change.

## Unresolved questions

None within documentation scope. Root was notified separately about stale Google-only
messages in product code that this task was not allowed to modify.
