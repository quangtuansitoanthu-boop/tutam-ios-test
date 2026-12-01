---
type: tester
date: 2026-09-05
---

# Shipping verification

## Context and status

**Automated test gate: GO.** After the user-approved repairs and controller source freeze, exact `npm run test:release` completed with exit 0: 979 core tests in 127 files and 239 browser passes from 250 selected cases, with 11 intentional existing skips. No failures, retries or observed flaky results. Historical 886-core / 237-browser results are not substituted for this gate.

Scope follows the [accepted plan](../260904-1259-web-feature-upgrade-facebook-import/plan.md) and [shipping execution record](./ship-260905-25-execution.md). This worker changes only the Facebook service/test and this report/logs. No Git, deployment, production database, or real Facebook action was performed.

## Causal defect and bounded correction

`manageImport(..., 'retry')` bypassed the availability check already enforced by manual sync. A retained encrypted connection could acquire a lease, fetch a post, and restore a deleted article despite disabled importing or a missing app ID.

Added real local D1 regressions that first import a legitimate public fixture post through the service, delete its article through the repository, then invoke retry. Both availability negatives assert the exact 503/code, zero fetch/lease/restore calls, identical ledger data, identical full-connection digest, and zero articles. Spies delegate to real repository methods; no simulated persistence or real Meta requests are used.

Before the product correction, both negative cases failed all seven invariants: retry resolved, each made one fetch/lease/restore, ledger and connection changed, and article count became one. The enabled restoration case and disabled removal/disconnect case passed in the same run. [Preserved red log](./facebook-retry-red-260905.log).

The product correction is exactly `assertImportAvailable(env)` at the retry branch entry, before connection lookup/lease acquisition. Existing enabled retry coverage is unchanged. A new lifecycle case proves item removal and disconnect still delete real local articles/ledger and wipe/tombstone the connection with importing disabled and all three Facebook secrets absent, without fetching or acquiring a lease.

## Fresh narrow verification

| Command | Result | Raw evidence |
| --- | --- | --- |
| `npm run test:server -- tests/server/facebook-integration.test.js -t 'rejects .* item retry\|keeps removal and disconnect\|keeps a normally deleted managed article'` before correction | Exit 1; 2 failed, 2 passed, 26 unselected | [Red](./facebook-retry-red-260905.log) |
| Same command after correction | Exit 0; 4 passed, 26 unselected | [Green](./facebook-retry-green-260905.log) |
| `npm run test:server` | Exit 0; 4 files, 94 tests passed | [Server neighbors](./facebook-retry-server-neighbors-260905.log) |
| `npm run test:auth && npm run test:jobs` | Exit 0; auth 5 files/80 tests; jobs 1 file/14 tests passed | [Auth/jobs neighbors](./facebook-retry-auth-jobs-neighbors-260905.log) |

Source/test freeze published after these checks. Narrow run sessions 37789, 75237, 2474, 42777, and 58178 exited; no server or build started. Port 8787 had no listener at preflight. Narrow filters' 26 unselected tests are not release skips.

## Release verification

The controller's earlier pause ended after the user approved presence opt-out, aggregate principal/cutover, and reading create-delete race repairs. This worker read the [presence review checkpoint](./code-review-260905-ship.md), [reading ordering repair](./reading-outbox-260905-1246-repair.md), completed narrow raw logs, current release scripts, and Playwright configuration/harness before preparing fresh execution. These repairs are attributed to their implementation/review owners, not this tester.

Controller confirmed the source freeze, including the compatibility API guard and malformed-guide-fragment correction. Exact command: `npm run test:release`, captured with shell pipefail and tee in [fresh release raw log](./ship-release-full-260905.log), owned session 59972, **exit 0**. Node is 24.18.0; package version is 1.2.6. Run log creation: 2026-09-05 13:21:47 +07.

Core passed **979 tests across 127 files**: migration 11, parity 17, unit/component 551, auth 88, API 67, server 109, PWA 14, jobs 14, deployment 63, worker 45. No core tests failed or skipped. Check reported zero errors and 26 existing editor unused-CSS warnings; the production build passed. Other warnings retain the existing >500 kB chunk/plugin-timing notices and Playwright's NO_COLOR/FORCE_COLOR environment warning. Coverage instrumentation was not enabled; no coverage percentage is claimed.

Playwright selected **250 tests**, finished **239 passed / 11 skipped in 8.9 minutes**, and used one worker, zero retries and no existing-server reuse. No failure or observed flakiness. Eight skips are the four dark-only preview/PDF cases in each light project; three are non-default-project duplicates of the once-run audio principal lifecycle. No new repair case was skipped. The fresh two-context typed-practice chapter/scroll resume, malformed guide fragment followed by a valid hash, FB local confirmation/removal, annotation/orphan persistence, PDF cancellation/retry/cold offline and image-only no-text speech branches all passed. This was the configured Chromium viewport/theme matrix, not untested engine/device coverage.

The owned webServer built, migrated/seeded a unique temporary local D1/R2 directory and bound localhost:8787. Preflight found no listener or project runner. Process chain: harness 88336 → Wrangler 88628 → workerd 88630 (127.0.0.1:8787). Exact temporary persistence: `/var/folders/s8/9t5s_7y103q04__dwmrksjd00000gn/T/quangtu-e2e-runtime-G5myQQ`.

Existing `test-results` was preserved by recoverable exact rename before default output cleanup, then restored unchanged. Fresh evidence is retained in [ship-release-260905](../../test-results/ship-release-260905), including a passed `.last-run.json` with no failed IDs. Historical `test-results/full-final-expanded-260905` remains present; both intermediate rename paths are gone.

Final lsof/ps audit found no 8787 listener or owned harness/runner. The harness processes exited automatically but left the exact 30 MB disposable persistence directory; this worker explicitly removed only that owned directory and verified it absent. No production or user data was removed. Raw logs/screenshots and historical artifacts were retained.

Source audit after completion covered 520 files under src/tests/scripts/.github plus root package/build/TS/worker configs, excluding generated `.wrangler` files. None had an mtime after run-log creation. Aggregate SHA-256 (sorted path + NUL + bytes + NUL): `0059247e44c84d199e269ef043f852710365e476e1826c21b2510a0b19b92696`. This is a post-run fingerprint plus modification-time check, not a pre/post hash comparison. This tester made no source/config changes during the run. Final release review, staging, PR/merge and deployment remain the controller's responsibility.

Post-freeze publication cleanup removed only spaces from empty CSS lines in `MeditationScreen.svelte` and the My Quotes route; its owner confirmed pre/post equality after EOL-space normalization. After that confirmation, this tester ran exact `npm run check` (session 45995): **exit 0, zero errors, 26 unchanged editor CSS warnings**. [Whitespace follow-up raw log](./ship-whitespace-check-260905.log). Current normalized hashes match the owner's evidence, both files match the index, and final lsof/ps inspection found no 8787 listener or owned check/server process. No source edit, rebuild or full-suite rerun was performed by this tester; the completed 979-core / 239-browser gate remains the behavior evidence.

## Remaining evidence boundaries

Real Meta login/import/deletion review and physical-device audible speech remain external/device gates. Representative 50–80 MB PDF disk/quota/eviction measurements remain local/manual evidence gaps, not external prerequisites and not covered by the bounded PDF fixtures. Doctrinal review remains a human acceptance gate. None is silently converted into automated success.

## Unresolved questions

None for the bounded retry correction or automated release gate. The separate final review and publication workflow remain with the controller.
