---
title: "Phase 9: Facebook Login and automatic post import"
status: blocked_external
---

# Phase 9: Facebook Login and automatic post import

## Overview

Add Facebook Login beside Google and an independent admin-only owner connector that securely polls authorized personal posts, creates provenance-backed articles and exposes an import-management ledger.

## Requirements

- Login consent uses minimum identity scopes; import consent is a separate authenticated admin flow requiring `user_posts`.
- Existing Facebook identity signs in; new email collision returns `link_required`; only an already authenticated user can explicitly link with conflict checks.
- OAuth transactions are provider/purpose-specific and bind the initiating user, session generation, redirect URI and required capability; concurrent Google/Facebook/login/link/connector flows cannot overwrite each other.
- Default source URL is `https://www.facebook.com/tranan.buhd`; admin may change it, but URL is descriptive intent, not authorization. Changing it invalidates/requires reconfirmation of the connection.
- Bind connection to `/me` app-scoped user ID after `/debug_token` validates token/app/scopes.
- Encrypt finite user token with a dedicated AES-GCM versioned key; record expiry/data-access expiry and reconnect states.
- Hourly jobs poll configurable Graph version `/me/posts`; only public author posts, bounded paging/reconciliation, overlap watermark, idempotent FB ID+content hash, backoff and no cursor advance on partial failure.
- Import ledger supports status/error/permalink/article mapping/manual retry/review/publish/detach/remove. Default “Chờ duyệt”; admin setting may enable true auto-publish.
- Signed Meta deauthorization/data-deletion callbacks revoke and delete provider-derived data idempotently without harming linked Google data.
- Sessions retain authentication-identity/provider provenance so Facebook deauthorization revokes affected sessions without deleting unrelated Google identities.
- Cron/manual imports use a per-connection lease, generation and fencing token; revocation tombstones prevent stale runs from recreating deleted data.

## Files

- Add `src/lib/server/auth/facebook-oauth.ts`, Facebook Graph/token crypto integration under `src/lib/server/integrations/`, repositories/services under `src/lib/server/`.
- Modify `src/lib/server/auth/oauth-state.ts`, rate-limit/auth types as needed, `src/lib/server/http/api-handler.ts`, `src/lib/components/auth/SessionStatus.svelte`.
- Modify session schema/service to retain identity/provider provenance and support provider-scoped revocation.
- Add a forward migration after prior phases for Facebook connections/import ledger/settings/provenance.
- Extend `src/jobs/cleanup-runner.ts` or split a shared scheduled runner so Facebook failures are isolated; update jobs Worker bindings/config.
- Replace/extend `src/lib/components/admin/settings/AdminSettingsTable.svelte`; add admin import route/components under `src/routes/admin/` and `src/lib/components/admin/`.
- Update `wrangler*.jsonc`, env typings/example docs without committing secrets.
- Add OAuth/Graph/repository/jobs/component/E2E/security tests.

## API and operational contracts

- Login: `GET/POST /api/auth/facebook...` using purpose-specific, actor-bound state rather than blindly matching the current generic transaction.
- Connector: authenticated+CSRF connect start/callback/status/sync/disconnect; admin settings/import ledger CRUD/actions.
- Meta callbacks verify `signed_request` HMAC before mutation; data deletion returns the required confirmation contract.
- Stable connection states include disabled, permission-missing/unavailable, active, backoff, reauthorization-required and configuration-error.
- `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FACEBOOK_TOKEN_ENCRYPTION_KEY`; configurable Graph version/import switch. Jobs receives only required secrets.
- No token, App Secret, raw Graph response or private post content in logs/client/analytics.

## Implementation steps

1. Run a live Meta Dashboard/Graph Explorer spike to confirm app type, current Graph version, `user_posts` eligibility and exact fields; record results as activation evidence.
2. Add migration/repository tests, token encryption/key-version support and secure deletion behavior.
3. Implement bounded concurrent OAuth transactions with provider/purpose/actor/session/capability binding, token debug/identity mapping and explicit account linking.
4. Add authentication identity provenance to sessions and provider-aware deauthorization revocation.
5. Implement separate admin connector, source URL/publish policy settings and status UI.
6. Implement a non-HTTP `importFacebookArticle` boundary that validates active connection/generation, sanitizes through current data contract, and atomically commits article plus ledger through existing `trang_thai` workflow.
7. Add hourly job/manual sync leases, fenced paging, watermark/overlap/reconciliation/backoff and kill switch.
8. Add import-management provenance/retry actions while reusing existing article editor/review/publish/delete actions; detach manually edited content from source before provider-data deletion.
9. Implement signed deauth/data-deletion and in-app disconnect/delete flows that tombstone first and fence in-flight runs.
10. Complete App Review artifacts/runbook; activate only after permission and secret validation.

## Todo

- [ ] Complete and record Meta permission/version activation spike.
- [x] Implement secure schema/token lifecycle and login/link flows.
- [x] Implement connector/settings/import ledger UI/API.
- [x] Implement idempotent polling/job/article creation and reconciliation.
- [x] Implement deletion/deauth/reconnect and exhaustive failure tests.
- [ ] Verify development-mode test account then permission-approved environment; never scrape as fallback.

## Tests and success criteria

- OAuth state/cookie replay, cancel, missing email, wrong App ID/user/scopes and email collision are safely handled.
- Duplicate/retried/edited/deleted/non-public posts produce deterministic ledger/article outcomes and never duplicate articles.
- A deauthorize/disconnect racing an in-flight manual or cron sync cannot resurrect tokens, ledger rows or imported articles.
- Admin can change source intent, reconnect, choose review/auto-publish, retry and manage imported items.
- Token expiry/rate limit/version errors preserve last good watermark and surface actionable status.
- Valid deletion removes Facebook-derived records idempotently; invalid signatures mutate nothing; Google identity/session data is preserved.

## Risks and rollback

- Meta approval is external and not guaranteed. Code ships dark behind import flag; Facebook Login remains separately operable; never replace denied access with scraping.
- Auto-publish raises content/moderation risk. Default to review and require explicit admin choice; kill switch stops new imports without disabling deletion.
