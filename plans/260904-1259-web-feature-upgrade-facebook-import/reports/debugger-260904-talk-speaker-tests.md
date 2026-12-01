# Pháp thoại speaker test failures - Investigation Report

## Executive Summary

- **Issue:** Component and worker suites failed after `dien_gia` became part of the Pháp thoại read contract.
- **Impact:** Final local verification stopped; production code was not defective.
- **Root cause:** Component expectation and worker D1 schema fixture remained on the pre-`dien_gia` contract.
- **Status:** Resolved.
- **Fix:** Updated both test fixtures; the worker now applies the real ordered migrations through `0018`.

## Technical Analysis

### Findings

1. Confirmed component failure: `fetchAdminTalkAlbums` requested `dien_gia`, while `admin-content-managers.test.ts` expected the old URL.
2. Confirmed worker failure: migrations `0001`-`0003` do not create `phap_thoai.dien_gia`; querying the current server projection against that schema fails with `no such column: dien_gia`.
3. `src/lib/server/domain/data-contract.ts` intentionally includes `dien_gia`, and `migrations/0018-audio-library-and-speaker.sql` owns the schema addition. No product-code fallback or contract rollback was warranted.

### Changes

- Updated the admin component fixture and request assertion to include `dien_gia`; verified rendered speaker content.
- Updated the worker runtime fixture to apply the production migration chain through `0018` instead of adding a test-only column.
- Seeded and asserted speaker data on the public endpoint, including explicit HTTP `200`; the private row remains excluded.

### Evidence

- Before fix, focused component test: 1 failed, 4 passed; exact URL diff was the added `dien_gia` projection.
- Before fix, focused worker test: response was `internal_error`; SQLite reproduction reported `no such column: dien_gia`.
- After fix, focused component file: 5/5 passed.
- After fix, focused worker regression: 1/1 passed.
- `npm run test:unit`: 80 files, 418 tests passed.
- `npm run test:worker`: 5 files, 45 tests passed.

## Recommendations

### Immediate (P0)

- [x] Keep disposable runtime schemas aligned by applying owning migrations, not duplicating partial DDL.

## Unresolved Questions

- None.
