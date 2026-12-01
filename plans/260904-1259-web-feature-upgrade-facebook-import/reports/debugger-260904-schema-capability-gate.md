# Required schema capability gate — investigation report

## Executive summary

- **Issue:** API/jobs readiness accepted a sealed database without migration 0018 and ignored recorded schema versions.
- **Impact:** New code could run against a database missing `phap_thoai.dien_gia`, audio-library fields, or the expanded `player_sync_items` contract.
- **Root cause:** `migrationIsSealed` counted three capability names; 0018 registered no capability and row versions/uniqueness were not validated.
- **Status:** Resolved locally. No production, remote D1, deploy, commit, or push operation performed.
- **Fix:** Register 0018 and validate the required capability/minimum-version manifest shared by the web hook and jobs worker.

## Reproduction evidence

Before the fix:

- API regressions for missing 0018 and stale 0018 version both returned HTTP 200 instead of 503: 2 failed tests.
- Default jobs execution accepted duplicated capability rows and entered cleanup: 1 failed test, ending in a cleanup dependency error rather than `jobs-schema-not-ready`.

Confirmed cause:

- `src/lib/server/http/runtime.ts` queried `COUNT(*)` for only `user-activity-foundations-v1`, `facebook-import-v1`, and `practice-community-v1`.
- `schema_version` was not selected or checked.
- `migrations/0018-audio-library-and-speaker.sql` had no `app_schema_capabilities` row.

## Changes

- Migration 0018 now registers `audio-library-and-speaker-v1` at schema version 18 after its schema/data work.
- Shared runtime manifest now requires these minimum compatible versions:
  - `user-activity-foundations-v1` / 17
  - `audio-library-and-speaker-v1` / 18
  - `facebook-import-v1` / 19
  - `practice-community-v1` / 20
- Runtime validation reads capability rows and rejects missing, duplicate, unknown, non-integral, and stale versions. Higher versions remain compatible so a future forward migration does not make older application instances fail closed.
- `src/jobs/index.ts` already uses `migrationIsSealed` as its production default, so no jobs implementation change was needed.
- API tests now apply 0018 and cover missing 0018, stale/non-integral versions, and a forward-compatible higher version. Jobs tests exercise the real shared default gate with duplicate rows.
- Migration validation now seeds the schema through 0016, applies 0017–0020, proves existing talk/sync data survives, verifies all capability versions and audio schema fields, and runs `foreign_key_check`.

## Review

Spec compliance: pass for every delegated acceptance criterion. Consumer scouting found only `src/hooks.server.ts` and `src/jobs/index.ts`; API query failures become a controlled unsealed response, while jobs reject before dependency creation. The explicit `MIGRATION_SEAL_REQUIRED=false` local bypass remains unchanged. A separate reviewer slot was unavailable, so the scoped edge-case and quality pass was completed locally; no additional scoped defect was found.

## Verification

- `npm run test:api -- --run tests/api/api-contract.test.js` — 38 passed.
- `npm run test:jobs -- --run src/jobs/index.test.ts` — 14 passed.
- `npm run test:migration -- --run tests/migration/schema-and-import.test.js` — 3 passed.
- `npm run test:deployment` — 25 passed across 5 files.
- `npm run check` — 0 errors; 27 unrelated existing/concurrent Svelte warnings in `ReadingAnnotations.svelte` and `ProfessionalRichTextEditor.svelte`.
- Scoped `git diff --check` — passed.

## Unresolved questions

- None within this fix.

Status: DONE
Summary: Migration 0018 is represented in the shared minimum-version readiness contract, and API/jobs now fail closed on missing, stale, malformed, or duplicate required capability rows while accepting forward-compatible versions.
Concerns/Blockers: None within scope; no production or remote migration was performed.
