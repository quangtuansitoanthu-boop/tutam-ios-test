# Phase 9 Facebook implementation re-review addendum

## Verdict

Request changes. Seven of the eight original findings are resolved, and the eighth is substantially improved, but an uncovered stale-worker race can still make a signed deletion report `completed` while an unedited Facebook-derived article remains. The shared legacy article API also still bypasses or prematurely mutates provenance for valid filtered operations.

## Current findings

### Critical — A fenced sync can detach an unedited import during deletion, causing deletion to preserve the article and report completion

The new article compare-and-swap correctly returns `false` after a connection loses its generation or lease (`src/lib/server/repositories/facebook-repository.ts:408-471`). The caller does not distinguish that fence loss from an editor interleaving: if the refreshed ledger is still source-managed, it calls the unconditional `detachImport` and returns `detached` (`src/lib/server/services/facebook-integration.ts:456-460`; `src/lib/server/repositories/facebook-repository.ts:579-583`).

This races directly with deletion. `deleteConnectionData` tombstones first and then drains ledger rows in separate operations (`src/lib/server/services/facebook-integration.ts:508-518`); tombstoning increments the generation and clears the lease (`src/lib/server/repositories/facebook-repository.ts:620-629`). A concrete ordering is:

1. A sync reads a managed import and its unchanged article.
2. A signed deletion tombstones the connection, fencing that sync.
3. The sync CAS returns `false`, reloads the still-managed row, and unfencedly marks it `detached`.
4. Deletion then sees `source_managed = 0`; its explicit cleanup deletes only the ledger row and preserves the article (`src/lib/server/services/facebook-integration.ts:491-494`). It clears the subject and records the deletion request `completed` (`src/lib/server/services/facebook-integration.ts:211-215`, `508-518`).

The surviving article was not manually edited; it was misclassified by a stale worker. This violates the explicit sync/deauthorization race criterion and provider-data deletion guarantee (`phase-09-facebook-auth-and-import.md:72-75`). Make the fallback detach conditional on the same live generation/lease (and expected ledger/article state), or otherwise distinguish a true article conflict from a lost connection fence. Add an interleaving test that tombstones between the service read and CAS, not only a repository-level editor/CAS test.

### High — Generic article mutation coupling remains incomplete and non-atomic

The exact-ID paths now detach before edit and mark a managed ledger row failed before delete (`src/lib/server/services/articles.ts:61-100`). However, the public legacy route continues to accept arbitrary equality filters (`src/lib/server/http/api-handler.ts:329-357`), while the hooks run only when `exactIdFilter` finds `id=eq.*` (`src/lib/server/services/articles.ts:71-75`, `86-100`, `232-234`). Therefore:

- A filtered PATCH without an exact ID can change imported articles while leaving their ledger managed. Because the Facebook article fingerprint omits `trang_thai` (`src/lib/server/services/facebook-integration.ts:686-698`), a bulk moderation-only change is not detected as an edit; the ledger remains stale and a later source edit can derive publication from the old ledger status (`src/lib/server/services/facebook-integration.ts:655-667`).
- A filtered DELETE without an exact ID bypasses `markManagedImportArticleDeleted`; the foreign key clears `article_id`, but the ledger is not put in the promised failed/retry state.
- Even exact-ID hooks run before the underlying filtered mutation. Extra mismatching filters or a later database failure can detach/mark the ledger although the article mutation updates or deletes zero rows (`src/lib/server/services/articles.ts:71-75`, `97-100`).
- A normally deleted exact-ID article is automatically restored by the next ingestion/reconciliation pass whenever the Facebook post still exists, because every managed row with `article_id = NULL` takes the restore path regardless of its `failed/article_deleted` state (`src/lib/server/services/facebook-integration.ts:418-438`). The existing test proves explicit retry restoration, but not that a user deletion remains deleted until that retry (`tests/server/facebook-integration.test.js:501-527`).

The new API tests cover exact-ID PATCH and DELETE only (`tests/api/api-contract.test.js:407-470`, `846-886`). Couple every supported article mutation shape atomically, and define whether `article_deleted` requires explicit retry or is intentionally auto-restored; the current UI/error semantics imply explicit retry.

### Medium — Import-management actions are not scoped to the actor's connector

Admin data lists only the connection owned by `actor.userId` (`src/lib/server/services/facebook-integration.ts:95-103`), but `manageImport` loads any import by caller-controlled ID and can publish, detach, remove, or invoke its connection/token through retry without checking that the import belongs to that actor's connection (`src/lib/server/services/facebook-integration.ts:156-179`). All calls require admin role/capability and same-origin CSRF at the route (`src/lib/server/http/api-handler.ts:249-260`), so this is not an unauthenticated exposure, but it is a cross-connector IDOR if multiple admins may own connectors. Either bind actions to the actor's connection or document and expose deliberate global-admin management consistently.

## Original finding disposition

| Original finding | Disposition | Evidence |
|---|---|---|
| Critical: deletion stops at 200 and cannot resume after failure | **Resolved for the reported sequential cases.** Cleanup drains batches until empty, retains the subject until completion, and records pending/failed/completed state. The separate Critical race above remains. | `src/lib/server/services/facebook-integration.ts:184-227`, `508-518`; `src/lib/server/repositories/facebook-repository.ts:620-675`; `tests/server/facebook-integration.test.js:312-389` |
| High: editor/detach CAS race overwrites article | **Resolved for editor interleaving.** The article update is conditional on the complete expected article, managed ledger/hash, connection generation, and lease; the regression test preserves the editor value. The lost-fence fallback is the new Critical issue above. | `src/lib/server/repositories/facebook-repository.ts:408-471`; `tests/server/facebook-integration.test.js:530-562` |
| High: old edits/deletes/privacy changes never reconcile | **Resolved.** A bounded oldest-first rotation revisits managed imports with per-item timestamps; tests cover old update, two-check deletion, and non-public removal. | `src/lib/server/repositories/facebook-repository.ts:326-334`; `src/lib/server/services/facebook-integration.ts:327-353`; `tests/server/facebook-integration.test.js:413-499` |
| High: normal article moderation/delete/retry not coupled | **Partially resolved; High remains.** Exact-ID edit/delete and restoration exist, but non-ID public mutations bypass coupling, pre-hooks are non-atomic, and delete auto-restores without explicit retry. | `src/lib/server/services/articles.ts:61-100`; `src/lib/server/services/facebook-integration.ts:418-438`; `tests/api/api-contract.test.js:407-470`, `846-886` |
| High: Facebook-only `app_users` PII survives | **Resolved.** The Facebook identity is removed and the user row is deleted only when no identity remains; linked users retain their non-Facebook account. | `src/lib/server/services/facebook-integration.ts:203-210`; `src/lib/server/repositories/facebook-repository.ts:639-647`; `tests/server/facebook-integration.test.js:118-152`, `392-411` |
| Medium: ledger limited to 100; errors/retry not operational | **Resolved.** API/UI pagination, visible per-item error codes, failed ledger upsert, and retry/restoration are implemented and tested. | `src/lib/server/repositories/facebook-repository.ts:303-324`, `533-560`; `src/lib/components/admin/settings/FacebookImportSettings.svelte:17-44`, `169-209`; `tests/server/facebook-integration.test.js:564-598`; `tests/component/facebook-import-settings.test.ts:52-70` |
| Medium: Google redirect URI is not state-bound | **Resolved.** Start stores provider/purpose/redirect URI; callback validates them and exchanges with the consumed URI. | `src/lib/server/auth/google-oauth.ts:22-42`, `51-97`; `tests/auth/auth-lifecycle.test.js:257-304` |
| Low: missing Graph version silently defaults to v26.0 | **Resolved.** The parser now rejects missing/invalid values, readiness invokes it, and web/jobs configs explicitly pin `v26.0`. | `src/lib/server/integrations/facebook-graph.ts:53-57`; `src/lib/server/services/facebook-integration.ts:591-600`; `wrangler.sveltekit.jsonc:210-215`; `wrangler.jobs.jsonc:69-73` |

## External Meta activation gates

- The live Meta Dashboard/Graph Explorer spike, `user_posts` Advanced Access/App Review result, and exact live field behavior remain unrecorded and explicitly pending (`phase-09-facebook-auth-and-import.md:48-57`, `61-66`). This is an external activation gate, not evidence of another code defect.
- Both checked-in web and jobs production configs remain dark-launched with `FACEBOOK_IMPORT_ENABLED=false` and explicitly pin `FACEBOOK_GRAPH_API_VERSION=v26.0` (`wrangler.sveltekit.jsonc:210-215`; `wrangler.jobs.jsonc:69-73`). Keep the import flag off until the Critical/High source findings and Meta validation are closed.
- The code now has a distinct `permission_unavailable` schema/UI state and maps Graph codes 10/200 to it (`migrations/0019-facebook-auth-import.sql:46-49`; `src/lib/server/integrations/facebook-graph.ts:223-230`; `src/lib/components/admin/settings/FacebookImportSettings.svelte:118-127`). This is tested for an already connected sync (`tests/server/facebook-integration.test.js:178-195`). Initial connector consent that omits `user_posts` still records `permission_missing` (`src/lib/server/auth/facebook-oauth.ts:120-133`), so the exact production distinction still depends on the pending Meta spike and observed error shape.

## Verification run

- `npx vitest run tests/server/facebook-integration.test.js --config tests/server/vitest.config.js` — 19/19 passed.
- `npx vitest run tests/auth/facebook-auth.test.js tests/auth/auth-lifecycle.test.js --config tests/auth/vitest.config.js` — 21/21 passed.
- `npx vitest run tests/api/api-contract.test.js --config tests/api/vitest.config.js` — 30/30 passed.
- `npx vitest run tests/component/facebook-import-settings.test.ts --config tests/unit/vitest.config.ts` — 2/2 passed.
- `npx vitest run src/jobs/index.test.ts --config src/jobs/vitest.config.ts` — 13/13 passed.
- Scoped `git diff --check` passed.

Status: DONE_WITH_CONCERNS
Summary: Seven original findings are resolved and the article-workflow finding is partially fixed, but a Critical deletion/fence race and incomplete generic article coupling still block safe activation.
Concerns/Blockers: 1 Critical, 1 High, and 1 Medium source finding remain; Meta `user_posts` approval and live Graph v26 field/error validation remain external activation gates.
