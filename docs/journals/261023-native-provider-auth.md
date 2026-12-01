# Native Google/Facebook authentication — 23/10/2026

## Evidence and scope

The Android APK requests Google ID tokens for the public server client ID in
project `18472854734`. The live web OAuth redirect from `https://quangtu.vn`
uses a client ID in project `863839146328`. Read-only inspection of the deployed
Worker confirms native verification accepted only `GOOGLE_CLIENT_ID`, so the
Android audience is rejected independently of the earlier HTTP 308 routing bug.

Facebook uses App ID `2174388996483129` in both native and live web configuration.
The phone's failing token has not been inspected and its precise rejection reason
is not established. The emulator has no cached Facebook token. Do not infer that
real Facebook OAuth succeeded from unit tests or emulator smoke checks.

## Changes

- Replace the seven general-purpose active skills in tutam-mobile with seven
  Capacitor skills from Capawesome and Capgo. Keep upstream files unchanged,
  licenses, pinned revisions, SHA-256 lock, and the prior set in ignored
  `output/skills-before-capacitor-20261023/`. Update AGENTS.md and CLAUDE.md.
- Add server-owned `GOOGLE_NATIVE_CLIENT_IDS` while preserving the website's
  `GOOGLE_CLIENT_ID`. Configure the actual APK's client ID in local, remote-dev
  and production manifests. Continue rejecting other apps, invalid issuers,
  expired tokens and invalid subjects.
- Clear Facebook SDK provider state before interactive sign-in, so a revoked
  cached credential is not submitted again. Keep account/session creation
  exclusively on the server.
- Return bounded Facebook invalid/expired/app/identity error codes and a request
  ID. Map Graph reauthorization failures to login errors. Do not return raw
  provider diagnostics or tokens.
- Fix the release preflight runner on Windows: execute the installed Wrangler
  JavaScript CLI using Node instead of execFile(npx.cmd), which throws EINVAL.

## Verification

- Eight auth regression tests failed before the auth change and passed afterward.
- `npm test`: 1,421 passed, 3 skipped; typecheck 0 errors. Existing UI warnings
  remain outside the auth files.
- After the Windows preflight runner change, `npm run test:deployment`: 77 passed,
  including an actual local CLI invocation that failed before the fix.
- Production release preflight succeeds with Windows system CA enabled. This is
  read-only readiness validation; it does not deploy.
- Android web build and asset sync pass, including 681 asset hashes. Gradle builds
  both release and debug APKs; release signing verification passes.
- New release APK: `tu-tap-android-dang-nhap-google-facebook.apk` at repository root.
- Emulator smoke evidence is under `output/android-auth-qa-20261023/`; consult
  its report for the exact checks performed. Real provider login remains untested.

## Production rollout

The user explicitly approved the deploy, requiring the stable website to be
preserved. The working checkout contains unrelated uncommitted UI work, so the
release was based on the deployed Worker bundle rather than a full checkout build.
The approval guard, release preflight and verified production D1 backup were run.
No D1 migration, provider secret change, route change or account linking was made.

Four bounded native-auth regions were replaced using the checked local source:
Google verifier, Facebook verifier, NativeAuthError and its route response. Reverse
patch comparison proved every byte outside those regions was unchanged. Four
generated-verifier checks cover the actual distinct Google client IDs, an
untrusted audience and an expired token. Node syntax checking passed.

Cloudflare Version Upload retained assets with `keep_assets`, inherited every
existing binding unchanged and added only GOOGLE_NATIVE_CLIENT_IDS. All retained
bindings were compared between versions before switching traffic. Deployment used
Wrangler versions deploy; it reported no non-versioned settings to sync.

- Previous/rollback version: `a73693d8-cf2f-40dd-9882-60773413db23`.
- New active version: `2c3b29ea-80f1-482d-bccf-50d906ee585b`, 100% traffic.
- Website before/after: five main pages remain 200; 17 referenced static assets
  have identical SHA-256 hashes; Google/Facebook web OAuth client IDs and redirect
  URIs are unchanged; health remains sealed and guest session works.
- `npm run verify:production` passes health, auth, download gate, presence,
  manifest and PWA checks.
- Live native probes with deliberately invalid credentials still reject with
  HTTP 401. Facebook now reports facebook_token_invalid; no session was issued.
- Emulator update using the matching debug signer preserved app data; cold/warm
  launch, both login buttons and native plugin methods passed smoke checks.
  Report: `output/android-auth-qa-20261023/smoke-report.json`.
- Real Google/Facebook login on the user's phone still requires testing with the
  new APK. Facebook's original token rejection reason was not established.

Readiness, backup metadata, the prepared bundle/patch hashes and website snapshots
are preserved in ignored `output/native-auth-hotfix/` and the production backup
directory. The full SQLite backup is private under `.artifacts/backups/`.
