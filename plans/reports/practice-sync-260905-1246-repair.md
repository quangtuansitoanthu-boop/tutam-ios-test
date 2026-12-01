# Practice compatibility sync and typed resume repair

Status: implementation complete; focused verification passed. Browser execution,
whole-release review, type/build and release gates remain controller-owned.

## Accepted repair and cause

The approved C4 correction preserves the server's automatic-practice manual-log
rejection, historical read compatibility, account namespaces, and the dedicated
audio owner. A cancelled coordinator pull previously resumed after its GET and
could merge old-principal storage and issue a follow-up PUT. The practice
transport ignored its `userId` argument and read mutable current CSRF memory.
The current automatic=true server rejected that payload because it included
`practice_logs`; no persisted current-production cross-account leak was proven.
The same body caused valid compatibility merges to fail with 409. Practice
positions were being written only into the retired bookmark envelope.

## Implemented behavior

- `cloud-sync-coordinator.ts`: retiring a principal state invalidates all existing
  continuations, including return to the same account after logout. Delayed GET,
  player fallback and follow-up/explicit PUT responses cannot apply data or
  advance the retired baseline. Queued pushes are rejected as before.
- `practice-storage.ts`: each transport request verifies its owner and captures
  the principal generation, carries an abort signal, and rejects stale response
  work. Pull body parsing is checked again before mapping. Compatibility GETs
  still read historical logs and bookmarks. PUTs include only listened-history
  metadata/tombstones; they omit manual logs, bookmarks and player-owned fields.
- `practice-reader-progress.ts`: new adapter delegates positions to the existing
  typed reading cache/outbox and `/api/reading/progress`. Practice uses
  `contentKind=practice`; the existing zero-based chapter index is represented in
  `position.chapterId`, with scroll in `position.scrollTop`. Revisions/epochs
  come from the typed cache. Scroll writes are throttled; outgoing drains are
  serialized. Account transitions cancel scheduled work and invalidate the old
  typed client; local/offline data stays with its owner.
- Legacy bookmark fallback uses only the current principal namespace. Anonymous
  data enters an authenticated namespace only through the existing explicit
  adoption policy. The first successful local typed enqueue consumes the matching
  legacy bookmark, preserving unknown/unrelated entries. The controller-added
  `cachedProgressTombstone` accessor suppresses fallback after typed deletion.
- `/tu-tap`: article opening waits for its current compatibility read and typed
  position before presenting the preview. Start restores chapter/scroll with
  generation checks. Scrolling, chapter changes, exit and visibility transitions
  save typed progress. Principal settlement saves locally without starting an
  old-session upload. Unmount invalidates transports and preserves queued data.

The former `savePracticeReaderProgress` internal helper was replaced by
`createPracticeReaderProgressClient` with controller approval; its only production
caller and unit tests were updated. No schema, flag or audio writer changed.
The active compatibility API extension below enforces the existing accepted
manual-log rejection contract at its additional ingress. No production writes,
secrets, git mutation or background server was used.

## Causal red evidence

Commands executed before the relevant repair, all exited with status 1:

1. `npm run test:unit -- tests/unit/practice/practice-sync-client.test.ts -t 'reads historical|does not continue|merges compatible'`
   — 3 failed, 3 skipped: outbound `practice_logs` present; delayed A pull returned
   old logs after A → guest → B; same-owner automatic=true merge rejected `sync_409`.
2. `npm run test:parity -- tests/parity/storage-contract.test.ts -t 'invalidates late|invalidated push'`
   — 2 failed, 8 skipped: stale pull applied/returned merged data; invalidated push
   resolved instead of rejecting and could overwrite the next generation's baseline.
3. `npm run test:unit -- tests/unit/practice/practice-reader-progress.test.ts -t 'retires new'`
   — 1 failed, 2 skipped: saving practice progress rewrote the origin legacy
   bookmark instead of using the typed owner.

## Fresh focused verification

Final substantive source check, 2026-09-05 13:15 +07:

- `npm run test:unit -- tests/unit/practice/practice-sync-client.test.ts tests/unit/practice/practice-reader-progress.test.ts tests/unit/practice/practice-principal-lifecycle.test.ts tests/unit/reading/reading-activity-client.test.ts tests/component/practice/practice-catalog-skeleton.test.ts`
  — exit 0, **56 passed in 5 files**. Includes the controller's concurrent C5
  reading-client work as it existed at this checkpoint.
- `npm run test:parity -- tests/parity/storage-contract.test.ts`
  — exit 0, **11 passed**.

Tests cover same-owner automatic=true compatibility, omission of retired/player
fields, listened-history deletion ordering and uncertain responses, delayed
principal switches, retired baselines/fallbacks, typed chapter/scroll roundtrip
between independent storage devices, revision reuse, explicit anonymous adoption,
typed tombstones, A → guest → A delayed reads, cancelled A → B timers, throttling,
and durable offline position retention.

## Browser test handoff and review boundary

- Added `tests/e2e/practice-progress-convergence.spec.ts`: creates one unique real
  article and two long chapters through authenticated local APIs, saves a second
  chapter position using scroll interaction, and restores that chapter/position
  in a new browser context with the same authenticated account and no copied local
  storage. It verifies typed server responses and absence of retired aggregate
  write fields, attaches JSON evidence, and cleans up its own article/progress.
- Updated the existing delayed-logout case in `tests/e2e/tu-tap.spec.ts` to wait
  for the delayed response's release and assert no late A cache apply or aggregate
  PUT. The former expectation explicitly required the old stale-cache behavior.
- These browser tests have **not** been run by this worker. Controller/tester
  should run them on the existing controlled local-runtime workflow, then the
  complete release gates. No visual layout or styles changed.
- Owning docs may identify `/tu-tap` as a typed reading-progress producer and
  describe legacy practice/bookmark sync as read compatibility only. The controller
  owns docs, plan reconciliation, independent review and official shipping.

Unresolved questions: none. Pending evidence: real browser roundtrip and the
controller's full final-source validation/review.

## Active compatibility API extension — 13:20 +07

The release reviewer found a second active manual-write ingress:
`src/lib/server/http/api-handler.ts` routes `/api/data/user_sync_data` through
`src/worker/api/data.js`, whose POST/upsert and PATCH paths wrote `practice_logs`
without the canonical `/api/sync` cutover guard. The controller explicitly
extended this worker's C4 ownership to that source and focused active-API tests.

The compatibility handler now examines the already-parsed payload after the
existing authorization/CSRF checks and before normalization or database writes.
With `AUTOMATIC_PRACTICE_ENABLED=true`, any object or POST array row owning
`practice_logs` yields the same 409 `legacy_practice_write_disabled` response,
including an empty array intended to clear history. A mixed array is rejected
before any row reaches D1. No duplicate request parsing, `api-handler.ts` edit,
schema change, authorization expansion or canonical guard weakening was needed.

Active tests execute the actual SvelteKit hook and catchall API against local
D1 migrations and real sessions, rather than calling only a service stub:

- Causal red: `npm run test:api -- tests/api/api-contract.test.js -t 'legacy manual practice compatibility'`
  — exit 1, **4 failed / 4 passed / 45 skipped**. POST upsert, empty-history POST,
  mixed-array POST and PATCH all incorrectly returned 200 instead of 409.
- Identical targeted green command — exit 0, **8 passed / 45 skipped**.
- Nearby active API contracts: `npm run test:api -- tests/api/api-contract.test.js`
  — exit 0, **53 passed**.
- Existing canonical cutover guard: `npm run test:server -- tests/server/runtime-services.test.js -t 'rejects legacy practice writes only after automatic practice cutover'`
  — exit 0, **1 passed / 44 skipped**.

The green cases verify the entire stored row is unchanged on rejection;
historical GET through both compatibility and canonical sync remains readable;
nonmanual bookmark/listened POST/PATCH writes still work; body owner IDs stay
server-controlled; flag false/missing retains prior manual semantics; and guest
authentication and invalid CSRF failures still precede the feature guard.
