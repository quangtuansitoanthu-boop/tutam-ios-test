# Phase 1 — Remove password authentication and legacy principals

Status: Completed

## Files

- `src/lib/components/auth/SessionStatus.svelte`
- `src/lib/server/http/api-handler.ts`
- `src/lib/server/auth/sessions.ts`
- `src/lib/server/auth/types.ts`
- `src/lib/server/auth/legacy.ts` (delete when no runtime consumer remains)
- `src/worker/api/auth.js`
- `src/worker/router.js`
- `src/worker/auth/sessions.js`
- `src/worker/auth/legacy.js` (delete when no runtime consumer remains)
- `src/lib/contracts/legacy-compatibility.ts`
- `migrations/0015-remove-legacy-password-accounts.sql` (new)
- Worker configs and secret-continuity checks

## Steps

1. Remove password form state, handler and styling from the shared login dialog.
2. Delete both password-login routes and their imports in SvelteKit and rollback.
3. Simplify session lookup/creation/types to `app_users` principals only.
4. Add a forward migration that removes legacy sessions/accounts without touching
   Google users, identities or sessions; rebuild the session schema if required to
   remove the legacy foreign-key branch safely.
5. Remove the password pepper from runtime configuration and deployment secret gates.

## Verification

- Password endpoints are not found.
- Google OAuth start/callback/session/logout remain unchanged.
- Migration fixture proves Google rows survive and legacy rows disappear.

## Rollback note

Code can be reverted, but deleted password credentials are intentionally not
recoverable from application storage.
