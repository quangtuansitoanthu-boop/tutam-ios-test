---
phase: 2
title: "Server and data port"
status: completed
priority: P1
dependencies: [1]
---

# Phase 2: Server and data port

## Overview

Port SQL, allowlists, DTO mapping, sync, media and Drive logic sang request-scoped TypeScript services. Chưa đổi transport hoặc schema production.

## Requirements

- Giữ 19 bảng, `sealed_migration`, migration numbering, owner IDs và DTO semantics.
- SSR loads và API routes gọi cùng service; không self-fetch HTTP.
- Giữ D1/R2 idempotency, media ledger/tombstone và Drive catalog authorization.
- Migrations chỉ additive, backward-compatible trong rollback window.
- Replace unconditional whole-snapshot overwrite with backward-compatible version/CAS or deterministic per-item merge; legacy clients remain accepted.
- Reconciliation handles stale `pending` as well as `failed`, uses bounded pages and continues after poison rows.

## Architecture

`$lib/server` services nhận `{ env, principal, requestId }`; repositories không dùng mutable global. JS Worker hiện tại là oracle qua golden/differential tests.

## File Inventory

| Action | Path | Purpose / test impact |
|---|---|---|
| Create | `src/lib/server/cloudflare-context.ts` | typed request context |
| Create | `src/lib/server/domain/{content,data-contract}.ts` | pure invariants |
| Create | `src/lib/server/repositories/*.ts` | D1/R2 access |
| Create | `src/lib/server/services/{articles,talks,media,sync,presence}.ts` | use cases |
| Create | `src/lib/server/integrations/google-drive.ts` | Drive JWT/token/range |
| Create | `tests/server/*` | golden and Worker integration |
| Preserve | `migrations/*`, `src/worker/**` | schema/oracle |

## Function / Interface Checklist

- [x] No principal/env state shared across requests.
- [x] Data adapter retains table/field/filter/method allowlists and ownership.
- [x] Media URLs resolve identically from `MEDIA_PUBLIC_BASE_URL`.
- [x] Media ledger transitions and 30-day tombstone remain identical.
- [x] Drive private catalog returns 404 before upstream request.
- [x] Sync owner formats and newest-`savedAt` merge stay unchanged.
- [x] Interleaved old/new device writes cannot delete unrelated newer items; clock skew/deletion semantics are explicit.
- [x] New Worker writes can be read and mutated by the exact rollback Worker artifact for every table/JSON shape.
- [x] Media cleanup runs in `finally` where possible and stale pending operations remain discoverable after ledger-update failure.

## Dependency Map

Phase 1 bindings → repositories → services → Phase 3 API; services also feed SSR routes and Phase 9 jobs.

## Implementation Steps

1. Capture golden inputs/outputs and D1 effects from current modules.
2. Port pure domain helpers, then repositories and explicit transaction boundaries.
3. Port article/talk/data/sync/presence services without changing queries.
4. Port media saga and Drive integration; add stale-pending reconciliation, bounded batches, retry/error metadata and continue-after-failure.
5. Add sync concurrency/version semantics with old-client compatibility and aggregate coordinator fixtures.
6. Compare old/new against fresh local D1 and production-like staging snapshot, including new-write → old-read/update rollback tests.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | legacy/new DTO and SQL effects | equal |
| Critical | failure after R2 upload/ledger update | cleanup attempt + stale pending remains reconcilable |
| Critical | private Drive audio guest | 404, no upstream leak |
| High | spoofed owner in body | ignored |
| High | concurrent presence slots | caps/throttle preserved |
| Critical | two old/new clients interleave sync | no lost unrelated state |
| Critical | ledger UPDATE and cleanup both fail | stale pending later reconciled |
| High | poison first cleanup row/backlog > batch | later rows progress |
| Medium | Drive pagination/timeout/error | bounded safe response |

## Todo

- [x] Golden tests precede each port.
- [x] Domain/repositories/services ported.
- [x] SQL, owner, media and Drive invariants compared.
- [x] Forward/backward write matrix and multi-device sync tests pass.
- [x] No production resource/schema changed.

## Success Criteria

- New service layer passes old fixtures and failure tests.
- Phase 3 can implement thin endpoint adapters only.
- Worker bundle estimate remains inside Cloudflare limits.

## Risk Assessment / Security

- SSR bypass: every protected service requires principal/capability context.
- Drive token/Service Account never leaves server modules.
- Regression gate: legacy Worker suite + new golden/integration + fresh migration rehearsal.

## Next Steps

- Phase 3 ports auth/security/transport contracts.
