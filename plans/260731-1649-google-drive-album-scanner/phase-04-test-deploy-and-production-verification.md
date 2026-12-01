# Phase 4 — Test, deploy và production verification

## Quality gates

1. Migration D1 local/staging/production có unique constraints và seed 23 nguồn đúng.
2. Unit/integration: JWT token exchange mock, pagination, natural sort, idempotency, changed folder, add/remove MP3, 500 limit, partial failure, admin/CTV/user/guest, CSRF.
3. Audio: GET/HEAD, first-byte, Range 206, invalid/uncatalogued file 404, upstream 401/403/429/5xx, abort/timeout.
4. UI/build: session hydration, dry-run/apply, private default, XSS-safe rendering.
5. `npm run build`, `npm run check`, focused tests, then full active CI gates.

## Deployment

1. Set Worker secrets from local Service Account JSON; never print values.
2. Apply migration and seed mappings on staging; run scan dry-run, then playback smoke.
3. Browser test desktop/mobile: admin button, preview/apply, album private, publish flow, play/seek/resume/offline.
4. Apply production migration, deploy Worker, seed existing mappings, dry-run, then controlled apply.
5. Verify 23 existing album IDs unchanged and public/private counts unchanged before publishing any new album.

## Rollback

- Roll back track JSON to captured Archive URLs and disable Drive scan route via deployment rollback.
- D1 source/file tables may remain unused; do not drop during incident rollback.
- Rename rollback uses phase-1 manifest by Drive folder ID.

## Docs

- Update `docs/api-contract.md`, `docs/system-architecture.md`, `docs/deployment-guide.md`, README status and roadmap.
