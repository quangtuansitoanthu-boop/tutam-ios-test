# Facebook Phase 9 residual fixes

Date: 2026-09-04

## Outcome

All evidence-backed addendum findings in the assigned Facebook/article/API surfaces are fixed and covered by deterministic regressions.

| Finding | Resolution | Evidence |
|---|---|---|
| Stale sync could detach after a deletion tombstone | CAS-conflict detach now requires the original import/article hash plus the live connection generation, lease, and non-tombstoned state. A fenced sync returns without mutating provenance. | Deterministic interleaving test pauses at the sync CAS, tombstones through data deletion, resumes the stale sync, and verifies both the import and provider-derived article are removed. |
| Generic article mutations bypassed provenance coupling | Legacy and canonical article PATCH/DELETE paths use filter-identical D1 batches for provenance and article mutation. ID-conflict article upserts detach managed provenance in the same batch. Failed or zero-match mutations cannot prematurely change the ledger. | API regressions cover exact, compound, bulk-filter, upsert, zero-match, and constraint-failure paths. |
| Deleted managed articles auto-restored on reconciliation | Ordinary sync preserves `failed/article_deleted` with no article. Only the explicit item `retry` action opts into restoration. | Service regression proves ordinary sync keeps the article absent, followed by explicit retry restoring it. |
| Import actions were not connector-owner scoped | Import lookup now joins through the authenticated actor's connector. Cross-connector and nonexistent IDs return the same 404 contract and make no mutation. | Service authorization regression compares both responses and verifies the foreign import remains managed. |
| Provider-independent APIs emitted a Google-specific account error | The shared app-user gate now returns `account_required` / `Cần tài khoản người dùng.` independent of OAuth provider. | API regression uses an authenticated Facebook session without an app-user binding. |
| Removal could delete an article edited after the cleanup read | Article deletion and ledger transition now share one D1 batch. The DELETE requires the exact managed import/hash/article snapshot plus a live generation/lease, tombstoned generation, or authenticated connector-owner fence. CAS conflicts reload current state; explicit connector cleanup removes provenance without deleting a detached/edited article. | Deterministic data-deletion interleaving failed before the fix with a missing edited article, then passed after the fix with the edited article intact and the Facebook ledger removed. Existing reconciliation and deletion tests prove unchanged provider-derived articles still delete. |

No scraping, token-encryption, kill-switch, source-URL editability, Google compatibility, or public/admin response-status behavior was changed.

## Files changed

- `src/lib/server/repositories/facebook-repository.ts`
- `src/lib/server/services/facebook-integration.ts`
- `src/lib/server/services/articles.ts`
- `src/lib/server/http/api-handler.ts`
- `tests/server/facebook-integration.test.js`
- `tests/api/api-contract.test.js`

## Verification

| Command | Result |
|---|---|
| `npm run test:server` | 4 files, 67/67 tests passed |
| `npm run test:api` | 3 files, 45/45 tests passed |
| `npm run test:auth` | 5 files, 66/66 tests passed |
| `npm run check` | Passed; 0 errors, 26 unrelated pre-existing unused-CSS warnings |
| `npm run build` | Passed; same unrelated unused-CSS warnings |
| Scoped `git diff --check` | Clean |

No deploy, remote or production migration, secret change, or commit was performed. Shared plan and evergreen documentation were left untouched.

Status: DONE
Summary: Facebook sync/deletion fencing, atomic removal CAS, mutation provenance coupling, explicit-only restoration, connector ownership, and provider-neutral account gating are implemented and verified.
Concerns/Blockers: None.
