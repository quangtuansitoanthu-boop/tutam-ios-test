# Legacy Practice Tombstone Fixture - Investigation Report

## Executive Summary

- **Issue:** A bookmark/album tombstone regression test failed with `legacy_practice_write_disabled`.
- **Impact:** `npm run test:server` had one failure; production behavior remained aligned with the automatic-practice cutover.
- **Root cause:** The mixed-purpose test still submitted a legacy practice tombstone unrelated to its bookmark/album assertions.
- **Status:** Resolved without changing the sync service.
- **Fix:** Removed the obsolete practice fixture and assertion while retaining the explicit practice write/tombstone rejection regression.

## Evidence

- Phase 6 requires historical practice rows to remain readable and rejects new legacy manual writes after cutover.
- The adjacent `rejects legacy practice writes only after automatic practice cutover` test covers both `practice_logs` and `sync_tombstones.practice_logs` rejection, plus legacy history reads.
- Focused validation: 2/2 relevant tests passed.
- `npm run test:server`: 61/61 passed across 3 files.

## Unresolved Questions

- None.
