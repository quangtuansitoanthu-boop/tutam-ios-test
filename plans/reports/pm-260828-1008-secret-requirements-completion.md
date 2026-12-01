# Secret requirements completion

## Status

- Outcome: completed
- Scope: Wrangler environment contract, deployment regression test, operator docs
- Deployment/data mutation: none

## Evidence

- Root cause: `secrets.required` was attached to the local-only
  `production-remote` environment instead of the deployable `production`
  environment.
- Local defaults: session signing, OAuth state signing, and rate-limit salt are
  present in both local environments only.
- Conditional credentials: Google OAuth pair for sign-in; Google Drive Service
  Account for Drive-backed scan/playback.
- Production gate: all six names are declared required on `env.production`.
- Verification: deployment tests 18/18, Svelte check clean, production-remote
  build clean with all six process variables unset.

## Unresolved questions

- None. Real Google and Cloudflare secret values remain operator-owned.
