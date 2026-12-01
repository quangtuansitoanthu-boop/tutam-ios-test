---
title: 'Google-only authentication and Google member administration'
description: >-
  Remove password-based admin/CTV authentication and internal accounts from the
  live product, retain Google OAuth, and make Google identity email immutable.
status: completed
priority: P0
branch: worktree/media-url-fix
tags:
  - auth
  - security
  - frontend
  - backend
  - database
created: '2026-08-08'
createdBy: ck:cook
---

# Google-only authentication

## Outcome

The public login surface offers Google OAuth only. Password login endpoints and
internal-account administration no longer exist. `/admin/members` lists Google
accounts only; an administrator may edit display name and role, while the Google
email is visible but immutable in both UI and API contracts.

The two existing Google accounts already promoted to `admin` remain authorized by
their persisted `app_users.role`; email addresses are not hard-coded as an
authorization allowlist.

## Phases

| Phase | Name | Status |
|---|---|---|
| 1 | [Remove password authentication and legacy principals](./phase-01-remove-password-authentication.md) | Completed |
| 2 | [Simplify member management to Google identities](./phase-02-google-only-member-management.md) | Completed |
| 3 | [Update tests, local tooling and documentation](./phase-03-verification-and-documentation.md) | Completed |

## Acceptance criteria

- Login dialog contains only `Đăng nhập bằng Google`; no username, password, or
  `Đăng nhập quản trị` controls remain.
- `/api/auth/login` and `/api/auth/legacy` are absent in SvelteKit and rollback
  runtime routing, returning the ordinary API not-found response.
- Runtime session creation/loading accepts Google `app_users` only; no password
  verification or `legacyAccountId` principal path remains.
- A forward D1 migration revokes/removes legacy sessions and accounts, and leaves
  Google sessions and `app_users` intact.
- `/admin/members` lists Google-backed accounts only and no longer offers
  internal-account creation, username search, or password reset. Its existing
  `Loại tài khoản` filter becomes a product classification with two choices:
  `Google` for non-admin Google accounts and `Quản trị viên` for Google accounts
  whose persisted role is `admin`.
- Google email is displayed as disabled/read-only and is never included in update
  requests; the server rejects email mutation requests and updates only
  `display_name` and `role`.
- Existing self-delete, self-role-downgrade, last-admin and session-revocation
  protections continue to work using Google administrators only.
- The two already-promoted Google administrators continue to access `/admin` after
  migration; no 2FA, passkey, or email allowlist is introduced.
- Focused auth/API/server/component/E2E tests, Svelte check and production build pass.

## Scope boundary

- No 2FA, passkey, Cloudflare Access, or new authentication provider.
- No hard-coded authorization by email; persisted Google subject and role remain the
  source of truth.
- No automatic creation of a Google account that has never completed OAuth.
- No deployment, production migration execution, commit, PR, or role mutation in
  this implementation turn.

## Risk and rollback

- Removing password principals is intentionally breaking for internal accounts.
  The migration must preserve Google rows before deleting legacy data.
- Local and E2E admin access must stop depending on the password seed. E2E will use
  a directly seeded Google session; interactive local admin requires configured
  Google OAuth credentials.
- Rollback after the migration restores code but not deleted password credentials.
  Recovery remains Google OAuth through an existing administrator.

## Unresolved questions

- None.
