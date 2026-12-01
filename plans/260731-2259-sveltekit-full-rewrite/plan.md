---
title: "Full rewrite QuangTu.vn sang SvelteKit"
description: "Big-bang SvelteKit rewrite on Cloudflare Workers with one production cutover after staging parity."
status: in_progress
priority: P1
branch: worktree/sveltekit-full-rewrite
tags: [rewrite, sveltekit, cloudflare, frontend, backend, pwa]
blockedBy: []
blocks: []
created: 2026-07-31
---

# Full rewrite QuangTu.vn sang SvelteKit

## Overview

Rewrite toàn bộ web/API sang SvelteKit 5 + Kit 2 trên Cloudflare Workers, giữ D1/R2/Drive/cookie/storage contracts hiện tại. Dev chỉ chạy trên worktree `worktree/sveltekit-full-rewrite`; production cũ tiếp tục là baseline cho tới Phase 10. Baseline production đã được thiết lập trong [plan Cloudflare migration](../260730-2255-cloudflare-worker-migration/plan.md), đặc biệt các phase 2-7 và evidence production tại `plans/260730-2255-cloudflare-worker-migration/plan.md:21-31` và `:72-82`; đó là baseline hoàn thành, không phải blocker.

## Cross-Plan Dependencies

| Relationship | Plan | Status |
|---|---|---|
| Baseline only | `plans/260730-2255-cloudflare-worker-migration/plan.md` | completed |

## Phases

| Phase | Name | Status |
|---|---|---|
| 1 | [Contracts and SvelteKit scaffold](./phase-01-contracts-and-sveltekit-scaffold.md) | Completed |
| 2 | [Server and data port](./phase-02-server-and-data-port.md) | Completed |
| 3 | [Auth, security and API contracts](./phase-03-auth-security-and-api-contracts.md) | Completed |
| 4 | [Shared shell, styles and route foundation](./phase-04-shared-shell-styles-and-route-foundation.md) | Completed |
| 5 | [Reader, comments and admin books](./phase-05-reader-comments-and-admin-books.md) | Completed |
| 6 | [Tu Tập experience](./phase-06-tu-tap-experience.md) | Completed |
| 7 | [Pháp Thoại, Drive and offline audio](./phase-07-phap-thoai-drive-and-offline-audio.md) | Completed locally |
| 8 | [PWA, storage migration and browser compatibility](./phase-08-pwa-storage-migration-and-browser-compatibility.md) | Completed locally |
| 9 | [Jobs, CI, staging and observability](./phase-09-jobs-ci-staging-and-observability.md) | Implementation complete; staging pending |
| 10 | [Parity, cutover and rollback](./phase-10-parity-cutover-and-rollback.md) | Pending |

## Execution Model

- Runtime target: SvelteKit Worker `quangtu-web` + separate cron Worker `quangtu-jobs`.
- No Pages/Vercel. No mixed production rollout. One production cutover only.
- No destructive D1 migration before post-cutover stabilization; rewrite migrations must be additive/backward-compatible with instant route rollback.
- Shared browser contracts are mandatory: `__Host-quangtu_session`, JSON error envelope, `/api/data/:table` adapter, `tutam_offline_audio` v1, `tutam_*`/`tt_*`/`pt_*` keys, SW v37 cache invariants (`docs/api-contract.md:9-35`, `:137-164`; `service-worker.js:4-47`; `src/worker/auth/sessions.js:4-105`).

## Pre-Implementation Gates

| Gate | Default recommendation | Reason |
|---|---|---|
| Tu Tập exit logging | Show prefilled “Ghi nhận công phu?” confirmation; never silently save | User selected 1A; prevents both missed and inflated logs |
| Homepage visibility mismatch | Preserve current homepage visibility | User selected 2B; no behavior expansion during rewrite |
| Archive import retention | Remove new Archive import; continue reading legacy Archive URLs | User selected 3A; Drive remains current ingestion path |
| Reader navigation | Keep reader modal on homepage; no `/sach/[slug]` behavior change | User selected 4B; preserve current UX |
| Font/PDF.js hosting | Self-host PDF.js/JSZip and licensed fonts; Bookerly only via `local()` fallback unless licensed | User selected 5A |
| Master layout | Root `src/routes/+layout.svelte` owns shared shell; nested layouts must not duplicate it | User explicitly required master layout |
| R2 staging bucket | Create dedicated `quangtu-staging` bucket | Current staging reuses prod bucket `quangtu`; rewrite should isolate media writes (`wrangler.jsonc:78-82`; `docs/system-architecture.md:133-134`) |
| Google staging callback | Register `https://staging.quangtu.vn/api/auth/google/callback` | Current staging origin is workers.dev; custom staging domain reduces auth/cookie drift (`wrangler.jsonc:111-117`) |

## Global Acceptance

- API/auth/security contracts remain externally compatible enough for zero-data-loss cutover (`docs/api-contract.md:9-214`).
- UI parity holds for homepage, guide, reader, admin, Tu Tập, Pháp Thoại and downloads.
- Browser contracts survive migration: local/session storage, `tutam_offline_audio` v1, SW cutover, old kebab redirects.
- Staging proves auth, D1/R2/Drive, offline audio, PDF, comments, presence and rollback before production route switch.
- Production rollback returns traffic to old Worker without needing destructive D1 undo.

## References

- [Brainstorm report](../reports/260731-2256-sveltekit-full-rewrite-brainstorm.md)
- [Research report](../reports/260731-2259-sveltekit-full-rewrite-research.md)
- [System architecture](../../docs/system-architecture.md)
- [API contract](../../docs/api-contract.md)
- [Final P1 review addendum](./reports/code-review-2026-08-01-p1-addendum.md)
- [Browser comparison evidence](./reports/browser-baseline/README.md)

## Red Team Review

### Session — 2026-07-31

**Findings:** 15 accepted (14 direct, 1 modified) — 6 Critical, 9 High.

| # | Finding | Severity | Disposition | Applied To |
|---|---|---|---|---|
| 1 | Complete `.html`/legacy URL ownership | Critical | Accept | 1, 3 |
| 2 | Secret/session continuity on new Worker | Critical | Accept | 9 |
| 3 | Executable pretraffic/version/domain cutover | Critical | Accept | 9, 10 |
| 4 | OAuth browser binding and strict returnTo | High | Accept | 3 |
| 5 | Separate principal/page DTO and private SSR cache | High | Accept | 3, 4, 8 |
| 6 | Bounded upload parsing | High | Accept | 3 |
| 7 | Download gate is UX, not DRM | High | Accept modified | 7 |
| 8 | Multi-device sync + single aggregate coordinator | Critical | Accept | 1, 2 |
| 9 | Media stale-pending and bounded cleanup recovery | Critical | Accept | 2, 9 |
| 10 | Atomic/idempotent book import | High | Accept | 5 |
| 11 | Live-write-aware cutover verification | High | Accept | 10 |
| 12 | Independently reversible cron handoff | High | Accept | 9, 10 |
| 13 | Explicit album-level offline resume semantics | High | Accept | 7 |
| 14 | Rollback-compatible SW and telemetry-based legacy support | Critical | Accept | 8, 10 |
| 15 | Bidirectional writes and final build/test cleanup | High | Accept | 2, 10 |

### Whole-Plan Consistency Sweep

- Files reread: `plan.md` and all 10 phase files.
- Decision deltas checked: URLs, secrets, OAuth, SSR cache, upload, sync, media, import, download semantics, IDB resume, SW rollback, cron, artifact promotion, live-data verification.
- Reconciled stale references: fixed cache-window assumption; download “no bypass”; generic workers.dev smoke; independent feature snapshot writers.
- Unresolved contradictions: 0. Product gates remain explicit choices, not plan contradictions.

### Implementation Verification — 2026-08-01

- Local code review: approved; all four P1 blockers closed.
- Full rewrite gate: check/build green; parity 12/12, unit 42/42, auth 16/16, API 10/10, server 22/22, PWA 11/11, jobs 7/7, deployment 7/7, E2E 32/32, legacy build 19/19, legacy Worker 58/58.
- Browser comparison: desktop and `375×812` canonical routes retain the approved visual hierarchy and master-layout decision without horizontal overflow.
- Immutable candidate: 268 digests verified; production remains untouched.
- External gates: migrations `0010`–`0011`, staging secrets/deploy, production-data continuity, rollback/cron rehearsal and explicit cutover approval.

## Validation Log

### Session 1 — 2026-07-31

- Tier: Full; Fact Checker, Flow Tracer, Scope Auditor and Contract Verifier ran through red-team.
- Evidence-backed candidates: 29; deduped accepted plan corrections: 15.
- Plan files/links parsed by ClaudeKit: 10 phases, 0 structural errors.
- Remaining `[UNVERIFIED]`: 0.

#### Questions & Answers

1. Tu Tập exit logging: **prefilled confirmation (1A)**.
2. Homepage visibility: **preserve current behavior (2B)**.
3. Archive.org import: **remove new import, read legacy URLs (3A)**.
4. Reader navigation: **keep homepage modal (4B)**.
5. Dependencies/assets: **self-host PDF.js/JSZip and licensed fonts (5A)**.
6. Layout: **use one master root layout**, explicitly requested.

#### Impact on Phases

- Phase 4: root master layout owns shell/session/theme/navigation/footer/presence/shared modals; homepage visibility frozen.
- Phase 5: reader remains modal on `/`; self-host reader dependencies/assets.
- Phase 6: exit opens prefilled log confirmation; cancel means no write.
- Phase 7: Archive create/import removed; legacy Archive playback remains compatible.

### Whole-Plan Consistency Sweep

- Files reread: `plan.md` and all 10 phase files.
- Decision deltas checked: 6.
- Stale alternatives reconciled: canonical book route, manual-only logging, Archive import, visibility uncertainty, CDN assets, duplicated shell ownership.
- Unresolved contradictions: 0.
