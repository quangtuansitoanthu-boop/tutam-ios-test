# Legacy runtime removal completion

## Outcome

The repository now has one web runtime (SvelteKit) plus the dedicated jobs
Worker. Default npm commands own that runtime directly, and repository rollback
build/deploy tooling for `quangtu-app` has been removed.

## Delivered

- Normalized `dev`, `build`, `preview`, `check`, `test`, `test:core`,
  `test:release` and focused test commands; removed migration-era
  `:sveltekit`, `:rewrite` and legacy rollback aliases.
- Removed the static HTML/browser runtime, root service worker source, legacy
  Worker entry/router/config, static build checks, handoff/rollback scripts and
  tests that existed only for that runtime.
- Updated CI, E2E startup, deployment verification and promotion manifests to
  target SvelteKit web plus jobs only.
- Replaced the jobs handoff verifier with a direct single-owner verifier.
- Moved the guide source and styles under SvelteKit ownership.
- Ported lunar event data and notification behavior from the deleted browser
  global into TypeScript modules.
- Kept direct redirects for historical `.html` URLs and retained PWA cleanup
  keys/resources required by installed older clients.
- Updated current repository, architecture, API, deployment and command docs.
- Upgraded Wrangler and the Cloudflare Vitest pool so the checked-in
  compatibility date runs under local tests and CI consistently.

## Validation

- `npm run test:core`: pass (455 tests plus Svelte check and production build).
- Focused lunar suite: 10/10 pass.
- Focused redirect/PWA E2E: 9/9 pass.
- `npm run test:e2e:list`: pass (250 tests discovered).
- `git diff --check`: pass.

## Boundaries

- No deploy, migration, commit, push, PR or remote Cloudflare deletion was
  performed.
- The remote `quangtu-app` Worker, if it still exists, was not changed.
- Pre-existing editor and secret-configuration changes in the shared working
  tree were preserved.
