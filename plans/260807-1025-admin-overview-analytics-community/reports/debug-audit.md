# Debug audit: admin overview, analytics, community

Audit snapshot: 2026-08-07 11:08 ICT. Read-only source audit plus focused Vitest, Svelte, and in-memory SQLite diagnostics.

## Verdict

**PASS WITH CONCERNS. No confirmed landing blocker remains.** The import, auth-redaction, cleanup-state, role-prefix, pre-0014, SQL streak-order, hostile practice JSON, and concurrent-navigation defects are fixed in the audited snapshot.

## Final hostile-data verification

`src/lib/server/repositories/admin-community-repository.ts:28-84` now:

- feeds invalid whole-column JSON to `json_each('[]')`;
- substitutes `{}` before `json_extract` when a JSON array entry is not an object;
- accepts only exact canonical dates using fixed-width `GLOB` plus `date(raw_date) = raw_date`;
- caps each parsed count at `1,000,000,000`;
- uses floating-point `TOTAL()` and caps each grouped total at JavaScript's maximum safe integer;
- calculates streak before deterministic `ORDER BY ... LIMIT 50`.

Exact previous repro plus two additional hostile values:

```json
[
  {"date":"2026-08-06","type":"thiền","count":"9223372036854775807"},
  {"date":"2026-08-05","type":"thiền","count":"9223372036854775807"},
  {"date":"2026-08-05junk","type":"thiền","count":9},
  {"date":"2026-02-30","type":"thiền","count":9},
  "not-an-object"
]
```

Actual repository result for both month and year ranges: two valid days, two logs, streak 2, total `2,000,000,000`; no exception. The malformed suffix date, impossible calendar date, and scalar entry were excluded. Regression coverage exists at `tests/server/runtime-services.test.js:644-678`.

## Remaining non-blocking concerns

### Medium — top-50 output is bounded, JSON1 work is not

- The SQL produces only 50 correct streak-prioritized rows, but `EXPLAIN QUERY PLAN` reports `SCAN u`, `SCAN entry VIRTUAL TABLE`, and temporary B-trees for grouping, distinct dates, window ordering, and final ordering.
- `LIMIT 50` applies after every matching user's JSON has been expanded and aggregated. Each user may persist up to 500,000 characters for `practice_logs`; user count has no query bound. `AdminCommunity.svelte` refreshes every 60 seconds.

Recommendation: monitor D1 rows-read/query latency against an explicit production threshold. Move practice events or summaries to an indexed relational table before user/log volume makes the minute refresh expensive. This is a scaling risk, not a current correctness blocker.

### Low — hard unload still relies on best-effort delivery for the active request

- Normal concurrent SPA navigation is correct: `src/lib/browser/presence.ts:60,81-110,132-139` snapshots each route and drains the FIFO, preserving B and C while A is in flight.
- The hidden-before-pagehide loss is fixed because the queue is shifted only while visible (`:107-110`). `pagehide` flushes queued/current payloads with `keepalive` (`:117-122`).
- Narrow residual: if A remains in flight without `keepalive`, B/C are queued, and the document hard-unloads, pagehide re-sends B/C but does not explicitly re-send A. Browser teardown can still lose A. This is normal best-effort analytics behavior unless hard-unload completeness is a requirement.

Recommendation: if every navigated page must survive hard unload, track `inFlightPayload` and include it in the pagehide de-duplicated keepalive set. Add a focused browser/unit queue test; none currently exercises this interleaving.

### Low — analytics session duration is wall-clock, not active engagement

`sessionStorage` retains one session ID without inactivity rotation. SQL duration is the interval from the earliest page start to the latest heartbeat in that ID. A restored tab or long idle gap can inflate average duration and combine visits that conventional analytics would split. The implemented SQL is internally correct for its present contract; document this semantic or add inactivity-based session rotation if product reporting expects conventional sessions.

## Requested focus results

- **Pageview concurrency:** pass for multiple rapid SPA navigations, retry payload identity, visibility transition, and queued pagehide flush. Only hard-unload best-effort caveat remains.
- **Cleanup final `hasMore`:** pass. Direct actual-repository diagnostic with 501 expired pageviews returned `{purged:501, hasMore:false}` and left zero expired rows. With 5,001 expired rows it returned `{purged:5000, hasMore:true}` and left one. Separate daily/pageview flags at `presence-repository.ts:186-229` do not stay sticky.
- **Analytics SQL:** pass. API/server tests verify 3 visitors, 3 sessions, 5 pageviews, 66.7% bounce, 360-second average, sources, pages, dimensions, and identifier redaction. Queries use migration 0014 date/session/path indexes.
- **Practice aggregate correctness:** pass for valid, malformed, scalar, and huge-count legacy rows. Streak is computed before the SQL top 50. Output/number safety is bounded; input scan cost is not.
- **Role classification:** pass. Direct repository diagnostic with a prefix-looking Google ID at role `user`, ordinary IDs at roles `admin`/`ctv`, and a guest produced `{total:4, guests:1, google:1, internal:2}`. Production uses trusted session role, not ID prefix.
- **Pre-0014:** pass. Analytics returns `available:false` with zero daily/metrics; presence write and cleanup ignore only missing `analytics_pageviews`. Direct cleanup against a pre-0014 schema returned `{purged:0, hasMore:false}`.
- **Svelte auth invalidation:** pass. Analytics/community subscribe to `SESSION_CHANGE_EVENT`, abort in-flight refresh, synchronously clear sensitive state, redirect, and prevent post-abort JSON assignment.

## Verification

- Exact in-memory hostile repository repro — passed; no `malformed JSON` or integer overflow, invalid entries excluded.
- `npm run test:api:sveltekit` — 22/22 passed.
- `npm run test:server:sveltekit` — 30/30 passed across two files.
- `npx vitest run --config tests/unit/vitest.config.ts tests/component/admin-dashboard.test.ts` — 4/4 passed.
- `npm run test:jobs` — 10/10 passed.
- `npm run check:sveltekit` — 0 errors, 0 warnings.

## Unresolved questions

- Is `1,000,000,000` the intended business maximum for one practice entry, or only a defensive technical ceiling?
- What D1 query-time/rows-read threshold should trigger a relational practice summary?
- Is hard-unload pageview delivery best-effort by design?

Status: DONE_WITH_CONCERNS

Summary: All previously blocking defects now pass source and empirical verification. Remaining concerns are JSON1 scale, hard-unload best effort, and session-duration semantics.

Concerns/Blockers: No confirmed blocker. Monitor community query cost and decide whether hard-unload completeness and conventional inactivity sessions are product requirements.
