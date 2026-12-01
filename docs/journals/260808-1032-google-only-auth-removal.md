---
title: Google-only auth removal
date: 2026-08-08 10:32 +07
severity: High
component: Auth / admin members / D1 migration
status: Resolved
---

# Google-Only Auth Removal

## Context

We cut the last password-based path out of the product. Login is Google OAuth only now, and admin member management was reduced to Google identities backed by `app_users`.

## What Changed

- Removed `/api/auth/legacy` and `/api/auth/login` from the worker router and deleted the legacy password auth code path.
- Reworked session loading so `auth_sessions` joins only `app_users`; `legacy_account_id` is gone from the session contract.
- Replaced member CRUD with Google-only member updates at `/api/admin/members/google/:id`.
- Made Google email read-only in the UI and rejected any email mutation on the server.
- Kept `app_users.role` as the source of truth for authorization; no hard-coded email allowlist was added.
- Added migration `0015-remove-legacy-password-accounts.sql` to delete password-backed sessions and then delete `legacy_accounts`.

## Security / Operational Impact

This is a real security simplification. We removed password verification, password reset, and internal-account creation entirely, so there is less attack surface and fewer auth branches to maintain. The cost is blunt: any deleted password credentials are gone for good. Rollback can restore code, but it cannot recover those removed secrets.

The frustrating part is that this was not optional cleanup. Leaving the old path around would have kept two auth systems alive, two member models in play, and two ways to get the same admin capability wrong.

## Key Decisions

- `app_users.role` stays authoritative; admin access is derived from persisted role, not a baked-in email list.
- Google email is immutable in both UI and API, because the identity comes from Google, not from a local editable field.
- Password endpoints and legacy internal accounts were removed instead of deprecated in place, because half-retained auth is just future incident material.
- Existing Google admins remain authorized by their stored role, not by special-case code.

## Verification

Release evidence:

- Official rewrite gate: 667 tests pass, including 200/200 E2E.
- Svelte check: 0 errors and 0 warnings.
- Production and legacy builds: pass.

## Rollback Consequence

If we roll back after this migration, the application code can come back, but deleted password credentials do not. The only recovery path is Google OAuth for the existing Google-backed administrators.
