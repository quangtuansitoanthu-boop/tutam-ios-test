# Reading deletion ordering repair

Status: implemented; narrow gates pass; independent final review and whole-release gates pending.

## Accepted invariant and cause

The user approved repairing deletion during an in-flight reading save before
official PR/merge. A queued create was incorrectly treated as never sent even
after dispatch, so deletion discarded it. Its delayed acknowledgement then
repopulated the cache. Shared clients and lost responses made an in-memory-only
dispatch flag insufficient.

## Correction

- Persist dispatch state and the exact predecessor when a newer intent replaces
  a possibly committed write. Replay that immutable dependency before deletion,
  using existing D1 revision/device-sequence and annotation idempotency rules.
- Rebase a dependent operation from acknowledgements/conflicts. A remote
  tombstone or explicitly absent row satisfies deletion. Existing public APIs,
  schema and server guards are unchanged.
- Never apply an acknowledgement for an absent/superseded outbox entry. Re-read
  the queue before every send so a cancelled, genuinely unsent snapshot does
  not get dispatched. Preserve the no-network cancellation for unsent creates.
- Fence reads with a principal-scoped durable mutation token and session
  generation. This also rejects old detail/list responses after a successful
  delete has already removed its queue entry, including another shared client.
- Expose the existing scoped progress tombstone through
  `cachedProgressTombstone` for the practice compatibility adapter.

## Verification

- `npm run test:server -- tests/server/reading-outbox-convergence.test.js`:
  initial six causal failures; final **11 passes** against actual isolated D1.
  Both domains cover delayed response, delayed commit, lost create/update
  response, remote deletion and a fresh client sharing storage. A separate
  case proves another content record advancing the global device sequence does
  not strand a failed-before-commit predecessor (causal 1 failure → pass).
- `npm run test:unit -- tests/unit/reading`: **67 passes** in seven files.
  Detail-read masking had two causal failures; completed-delete/detail/list
  masking had four more; stale missing-detail responses erasing newly
  acknowledged records had two. Also covers lost delete acknowledgements, cancelled
  unsent snapshots, account isolation, capacity, explicit adoption, conflicts,
  and intentional reopen after a tombstone.
- `npm run check`: **0 errors**, 26 existing CKEditor CSS warnings.
- Raw local logs: `reading-outbox-260905-1246-{red,detail-red,acknowledged-read-red,missing-detail-red,sequence-red,final}.log`
  in this directory (gitignored). The final log owns the latest aggregate.

The transport boundary is delayed/faulted by the test; persistence and domain
behavior use real services, migrations and D1. This is not a production write,
live Facebook verification, large-PDF measurement or full browser release gate.
