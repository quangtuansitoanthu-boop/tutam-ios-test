# Phase 3 — Verification and documentation

Status: Completed

## Files

- Auth, API, server, worker, component and E2E tests affected by legacy principals
- `tests/e2e/fixtures/local-runtime-seed.sql`
- `tests/e2e/runtime-helpers.ts`
- `scripts/dev/start-sveltekit-local.mjs`
- `scripts/dev/local-admin-seed.sql` (delete)
- `README.md`
- `docs/api-contract.md`
- `docs/system-architecture.md`
- `docs/code-standards.md`
- `docs/deployment-guide.md`
- `docs/project-overview-pdr.md`

## Steps

1. Replace E2E password login with a seeded Google user/session cookie fixture.
2. Remove local password seeding; document Google OAuth as the local admin path.
3. Replace password-auth contract tests with endpoint-removal and immutable-email tests.
4. Update live project documentation and remove obsolete runtime-secret guidance.
5. Run focused suites first, then Svelte check, production build and rewrite gates in
   proportion to the auth/session contract blast radius.

## Verification

- Auth/API/server/component/worker tests pass.
- E2E administrator flows authenticate as the seeded Google principal.
- `check:sveltekit`, `build:sveltekit`, and relevant deployment gates pass.
- Repository search finds no live password-login UI, route, secret, or runtime code.
