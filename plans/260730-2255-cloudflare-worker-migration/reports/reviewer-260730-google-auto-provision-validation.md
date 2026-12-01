# QA Validation — Google auto-provision

## Scope

- `src/worker/auth/google-oauth.js`
- `tests/worker/auth-lifecycle.test.js`
- `migrations/0002-auth-and-session-schema.sql`
- `migrations/0001-application-schema.sql`
- `migrations/0003-migration-and-media-operation-schema.sql`

## Test Results

- Focused auth lifecycle test: pass
  - `npx vitest run --config vitest.config.js tests/worker/auth-lifecycle.test.js`
  - 1 file, 5 tests passed
- Full suite: pass
  - `npm test`
  - Migration: 5 files, 13 tests passed
  - Build: 3 files, 8 tests passed
  - Worker: 4 files, 29 tests passed
- Repo checks: pass
  - `npm run check`
  - syntax pass
  - Wrangler dry-run pass
  - no-legacy pass

## Verified Behavior

- New verified Google subject provisions exactly one `app_users` row with role `user`
- Concurrent callbacks do not duplicate the user or identity record
- Email conflict does not auto-link to an existing user
- Imported Google identity is reused without changing role/profile

## Coverage

- Coverage report not generated; repo has no coverage script/config in current toolchain.

## Performance

- Focused test runtime: 586ms
- Full `npm test`: migration 1.36s, build 249ms, worker 919ms

## Issues

- None found in the exercised path.

