# Phase 9 Facebook implementation review

## Verdict

Request changes. The implementation covers most of the intended security architecture, but one Critical privacy/deletion defect and four High lifecycle/reconciliation defects prevent Phase 9 from meeting its acceptance criteria. Focused tests pass, but they do not exercise the failing volume, retry, normal-moderation, old-post, or interleaving cases below.

## Findings

### Critical — Signed data deletion can report completion while Facebook-derived rows remain permanently unreachable

`handleSignedCallback` looks up the connection by Facebook subject and then calls `deleteConnectionData` before recording a completed request (`src/lib/server/services/facebook-integration.ts:169-188`). `deleteConnectionData` tombstones first and then loads one fixed batch (`src/lib/server/services/facebook-integration.ts:408-413`). Tombstoning clears `facebook_user_id` (`src/lib/server/repositories/facebook-repository.ts:447-456`), while `listImports` clamps every request to at most 200 rows (`src/lib/server/repositories/facebook-repository.ts:287-298`).

Consequences:

- A connection with more than 200 imports leaves every later ledger/article row behind, yet the callback records `completed` and returns a confirmation.
- If any deletion in the loop fails after the tombstone, a retry can no longer find the connection by the signed `user_id`, so cleanup is not idempotently resumable.

This violates the provider-data deletion and idempotency contract. Keep a durable subject-to-deletion target until cleanup is complete, page until no owned imports remain, record `pending`/`failed` accurately, and only then remove the lookup/provenance needed for retries.

### High — A sync can overwrite an article after an editor has changed or detached it

The service checks the article fingerprint and `source_managed` before constructing an update (`src/lib/server/services/facebook-integration.ts:333-365`), but the later article `UPDATE` is guarded only by connection generation/lease (`src/lib/server/repositories/facebook-repository.ts:368-381`). The ledger `UPDATE` separately checks `source_managed = 1` (`src/lib/server/repositories/facebook-repository.ts:382-395`). If an editor saves or an admin detaches between the read and the batch, the article update still commits; a zero-row ledger update is not an SQL error and therefore does not roll back the article mutation.

This defeats the manually-edited-detach guarantee and the fence under a realistic editor/sync interleaving. Make the article mutation conditional on the same current ledger ownership and stored article fingerprint (or otherwise use a transaction that aborts on a failed compare-and-swap), not merely on the connection lease.

### High — The overlap watermark is incorrectly used as the deletion/edit reconciliation window

Every poll starts at `watermark_created_time - 15 minutes` (`src/lib/server/services/facebook-integration.ts:247-259`). Reconciliation then explicitly excludes imports whose `source_created_at` is older than that same cutoff (`src/lib/server/services/facebook-integration.ts:282-288`). An older Facebook post that is edited, deleted, or changed from public to non-public is therefore never reconciled after the watermark moves past it; its web article can remain stale or public indefinitely.

Overlap is sufficient for ingestion dedupe, not for lifecycle reconciliation. Add a bounded but durable reconciliation cursor/window or explicit per-post checks that eventually revisit every source-managed import without moving the ingestion watermark on partial failure.

### High — The existing article moderation/delete workflow is not actually coupled to the Facebook ledger

Normal article mutations go through the existing article endpoints (`src/lib/server/http/api-handler.ts:757-768`), while the Facebook ledger is updated only by Facebook-specific actions. The ledger foreign key becomes `NULL` when an article is deleted (`migrations/0019-facebook-auth-import.sql:72-92`). On the next sync, an unchanged source hash returns early before checking for a missing article (`src/lib/server/services/facebook-integration.ts:333-340`); if the source changes, the existing-ledger path performs only `UPDATE baiviet`, never an insert (`src/lib/server/services/facebook-integration.ts:342-365`, `src/lib/server/repositories/facebook-repository.ts:368-396`). The retry action merely invokes the same sync (`src/lib/server/services/facebook-integration.ts:156-163`), so it cannot restore that mapping.

Status changes through the normal moderation UI also leave `facebook_post_imports.status` stale. On a later Facebook edit, `articleFromPost` derives publication from that stale ledger status and can reverse the editor's normal publish/review decision (`src/lib/server/services/facebook-integration.ts:472-501`). Integrate ledger provenance with the owning article service for status/delete events, and make retry capable of inserting a replacement article or recording a deterministic terminal failure.

### High — Facebook-only account profile data survives Meta deletion/deauthorization

Facebook login copies email, display name, and avatar into `app_users` (`src/lib/server/auth/facebook-oauth.ts:165-190`). The callback revokes Facebook sessions and deletes only the Facebook identity (`src/lib/server/services/facebook-integration.ts:173-180`); connection cleanup handles only connection/import records (`src/lib/server/services/facebook-integration.ts:408-413`). A Facebook-only user is left as an orphaned `app_users` row containing provider-derived personal data.

Conditionally remove or scrub Facebook-derived account fields when no non-Facebook identity remains, while preserving the shared user and Google-derived data for explicitly linked accounts.

### Medium — The management ledger is truncated and its promised error/retry state is not operational

Admin data requests `listImports` with its default limit of 100 (`src/lib/server/services/facebook-integration.ts:79-97`, `src/lib/server/repositories/facebook-repository.ts:287-298`), and the component has no pagination (`src/lib/components/admin/settings/FacebookImportSettings.svelte:146-170`). Older imports therefore cannot be managed from the requested list. Although the DTO exposes `lastErrorCode`, the table does not render it; retry is shown only for `failed` rows (`src/lib/components/admin/settings/FacebookImportSettings.svelte:151-165`). Production import code never creates or annotates a failed per-post row—the only `setImportStatus(..., 'failed')` path is the retry action itself (`src/lib/server/services/facebook-integration.ts:137-165`).

Add paginated ledger retrieval/UI, display the per-item error, and create/update failed ledger records at the failing post boundary so manual retry is reachable and meaningful.

### Medium — The new OAuth transaction contract is not fully applied to Google

The generalized state supports an encrypted bound redirect URI (`src/lib/server/auth/oauth-state.ts:16-38`, `src/lib/server/auth/oauth-state.ts:58-75`), and Facebook uses it. Google still creates its state before computing the redirect URI and does not store that URI (`src/lib/server/auth/google-oauth.ts:18-25`); its callback reconstructs the URI instead of consuming a bound value (`src/lib/server/auth/google-oauth.ts:42-67`). Provider/purpose-separated cookies make concurrent flows independent, but the Phase 9 requirement that OAuth transactions bind redirect URI is not satisfied for Google.

Pass the Google provider, purpose, and redirect URI into `createOAuthState`, validate the loaded state explicitly, and exchange using the consumed bound URI.

### Low — Missing Graph version configuration silently selects v26.0

`FACEBOOK_GRAPH_API_VERSION` is genuinely configurable and explicitly pinned in both Worker configs (`wrangler.sveltekit.jsonc:65-69`, `wrangler.jobs.jsonc:26-33`). However, `facebookGraphVersion` silently defaults to `v26.0`, and `facebookConfigurationReady` consequently treats a missing version as ready (`src/lib/server/integrations/facebook-graph.ts:53-57`, `src/lib/server/services/facebook-integration.ts:421-430`). Require an explicit version in non-local readiness so a future omitted binding cannot silently change the assumed API contract.

## Verified controls

- Default source and review policy are seeded; saving a changed source clears the token and increments connection generation (`migrations/0019-facebook-auth-import.sql:22-33`, `src/lib/server/repositories/facebook-repository.ts:102-120`).
- Facebook Login and connector consent are separate; explicit authenticated linking exists and email collision does not auto-link (`src/lib/server/auth/facebook-oauth.ts:40-68`, `src/lib/server/auth/facebook-oauth.ts:165-215`). Google Login remains present beside Facebook (`src/lib/components/auth/SessionStatus.svelte:278-286`).
- Facebook state binds provider, purpose, actor session, capability, redirect URI, and resource generation, with per-state cookies for concurrency (`src/lib/server/auth/facebook-oauth.ts:40-68`, `src/lib/server/auth/oauth-state.ts:40-83`).
- Connector tokens are debugged against App ID/app-scoped user ID/scopes, required to have a finite expiry, and encrypted with versioned AES-GCM keys (`src/lib/server/auth/facebook-oauth.ts:95-162`, `src/lib/server/integrations/facebook-token-crypto.ts:13-82`).
- Import uses only versioned Graph `/me/posts`, checks `privacy.value === 'EVERYONE'`, bounds page count, preserves the watermark on failure, and contains no scraping path (`src/lib/server/integrations/facebook-graph.ts:157-180`, `src/lib/server/services/facebook-integration.ts:217-321`).
- Default review and explicit auto-publish are implemented (`src/lib/server/services/facebook-integration.ts:472-501`). Admin mutation routes enforce authentication/capability plus same-origin CSRF (`src/lib/server/http/api-handler.ts:133-163`, `src/lib/server/http/api-handler.ts:220-258`).
- API and jobs share the exact schema-capability gate (`src/lib/server/http/runtime.ts:22-48`, `src/jobs/index.ts:57-75`). Import flags remain false in checked-in web/jobs configurations, and deletion callbacks are not gated off (`wrangler.sveltekit.jsonc:198-209`, `wrangler.jobs.jsonc:64-71`, `src/lib/server/http/api-handler.ts:260-273`).
- Logs expose error codes/connection IDs but not token values or Graph payloads (`src/jobs/index.ts:80-113`, `src/lib/server/http/api-handler.ts:54-65`).

## External activation gates (not source-code defects)

- No repository artifact records the required Meta Dashboard/Graph Explorer spike, `user_posts` Advanced Access/App Review result, or exact live `/me/posts` field validation; Phase 9 explicitly leaves those tasks pending (`plans/260904-1259-web-feature-upgrade-facebook-import/phase-09-facebook-auth-and-import.md:48-65`). Do not enable imports until that evidence exists.
- Checked-in web and jobs configs keep `FACEBOOK_IMPORT_ENABLED=false` (`wrangler.sveltekit.jsonc:205-209`, `wrangler.jobs.jsonc:68-71`). This is the correct dark-launch state, not evidence that live import works.
- The implementation collapses app-level permission unavailability and user-grant absence into `permission_missing`: the schema has no `permission_unavailable` state and Graph codes 10/200 map to `permission_missing` (`migrations/0019-facebook-auth-import.sql:46-49`, `src/lib/server/integrations/facebook-graph.ts:196-212`). Before activation, decide whether the required externally gated state must remain distinguishable in operations/UI.

## Verification run

- `npx vitest run tests/auth/facebook-auth.test.js --config tests/auth/vitest.config.js` — 8/8 passed.
- `npx vitest run tests/server/facebook-integration.test.js --config tests/server/vitest.config.js` — 9/9 passed.
- `npx vitest run src/jobs/index.test.ts --config src/jobs/vitest.config.ts` — 13/13 passed.
- `npx vitest run tests/component/facebook-import-settings.test.ts tests/component/auth/session-status-visual.test.ts --config tests/unit/vitest.config.ts` — 14/14 passed across 2 files.
- `npx vitest run tests/api/api-contract.test.js --config tests/api/vitest.config.js` — 29/29 passed.
- Scoped `git diff --check` passed.

Status: DONE_WITH_CONCERNS
Summary: Phase 9 has the intended secure skeleton, but deletion, reconciliation, moderation coupling, and race safety are not production-ready.
Concerns/Blockers: 1 Critical, 4 High, 2 Medium, and 1 Low finding; Meta permission/version activation evidence remains external and incomplete.
