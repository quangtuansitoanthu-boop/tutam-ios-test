---
title: "Nâng cấp trải nghiệm đọc, tu tập, Pháp thoại và nhập bài Facebook"
description: "Triển khai toàn bộ đề xuất trong tài liệu Word trên kiến trúc SvelteKit/Cloudflare hiện có, ưu tiên Facebook OAuth và nhập bài tự động có kiểm soát."
status: in-progress
priority: P0
effort: XL
tags: [sveltekit, cloudflare, facebook, reader, practice, audio, admin]
created: 2026-09-04
---

# Nâng cấp trải nghiệm đọc, tu tập, Pháp thoại và nhập bài Facebook

## Plan Context

- Mode: deep
- Scope mode: HOLD
- Validation: prompt, 3-5 câu hỏi quyết định
- Worktree: `/Users/chien/.codex/worktrees/044b/tutam`
- Source request: `/Users/chien/Downloads/đề xuất nâng cấp web.docx`

## Scope Challenge

- **Existing code:** dự án đã có SvelteKit/Cloudflare Worker/D1, phiên đăng nhập và RBAC, schema danh tính trung lập provider, PDF.js reader, audio controller toàn cục, gesture rosary, Google sync, admin analytics và CKEditor có smart paste. Kế hoạch tái sử dụng các nền tảng này.
- **Requested scope:** giữ nguyên toàn bộ nhóm tính năng trong DOCX: Facebook auth/import; editor; PDF/library; tu tập tự động và cộng đồng; Pháp thoại; hướng dẫn.
- **Complexity:** thay đổi xuyên schema, API, jobs, PWA và nhiều UI; số file vượt 8 là không thể tránh khỏi. Các abstraction mới chỉ được tạo tại ranh giới dữ liệu dùng chung: reading activity, practice session và Facebook integration.
- **Selected mode:** HOLD — không cắt hoặc thêm tính năng ngoài yêu cầu.

## Outcome

Người dùng có trải nghiệm đọc/nghe/tu tập liên tục và được đồng bộ; quản trị viên có thể kết nối Facebook cá nhân đã được Meta cấp quyền, cấu hình nguồn `https://www.facebook.com/tranan.buhd` (hoặc URL thay thế), tự động nhập bài theo lịch và quản lý toàn bộ ledger nhập bài. Tất cả chức năng chạy trong modular monolith hiện tại, có bảo mật, quyền riêng tư, offline/idempotency, trạng thái lỗi và kiểm thử thực.

## Constraints

- Giữ same-origin `/api/*`, session cookie, CSRF, RBAC/capability và cấu trúc repository/service/HTTP hiện tại.
- Giữ Google Login và dữ liệu hiện hữu; không tự liên kết Facebook/Google bằng email.
- Chạy trên Cloudflare Worker, D1, R2, scheduled worker và PWA; không thêm microservice/runtime thứ ba.
- Migration tiến tới; sao lưu D1 trước mọi lần áp migration vào database có dữ liệu; local/staging trước, production chỉ khi có phê duyệt riêng.
- Không scrape Facebook, không dùng cookie/mật khẩu/trình duyệt tự động, không để token ở client/log/D1 dạng rõ.
- Không thêm OCR; PDF scan không có text phải hiện trạng thái TTS không khả dụng.
- Editor chỉ được sửa khi audit tạo được lỗi tái hiện và regression test thất bại.
- Không deploy, sửa production hay commit/push trong phạm vi thực thi kế hoạch nếu chưa có yêu cầu riêng.

## Non-goals

- Không thay Google Drive hoặc hệ thống catalog hiện tại.
- Không xây hệ thống chống gian lận tuyệt đối cho tu tập; chỉ ghi nhận bằng chứng hợp lý, rate limit và tổng hợp phía server.
- Không tự sao chép media Facebook vào R2 nếu chưa có scope/quyền media riêng.
- Không quyết định nội dung giáo lý thay cho người duyệt biên tập.

## Architecture and data flow

```text
Svelte UI -> same-origin /api -> api-handler -> service -> typed D1 repository
     |                                                |
     +-> IndexedDB/offline queue ---------------------+

Meta OAuth -> Facebook connection (encrypted token) -> hourly jobs
  -> Graph /me/posts -> normalized import ledger -> article review/publish policy

Reader/audio/practice producers -> idempotent activity/session API
  -> daily aggregates/achievements/campaigns -> private dashboard + opt-in public views
```

High-cardinality state (highlights, reading progress, practice evidence, campaigns, Facebook provenance) dùng bảng D1 typed thay vì mở rộng JSON `user_sync_data`. Local-first queues dùng idempotency key và reconcile với server; server-derived totals là nguồn chính thức.

Các contract hiện hữu không chạy song song với owner mới: bookmark được migrate qua một adapter duy nhất; favorites/listen-later mở rộng `player_sync_items`; practice presence mở rộng heartbeat hiện có; imported articles dùng nguyên pipeline `trang_thai`/editor/review hiện tại.

## Load-bearing assumptions and activation gates

| Assumption/gate | Signal if broken | Pre-decided response |
|---|---|---|
| Meta app type exposes `user_posts` Advanced Access | Permission absent in Dashboard/Graph Explorer or App Review denied | Giữ Facebook Login hoạt động; hiển thị importer `permission_unavailable`; không scrape. Khuyến nghị chuyển nguồn thành Facebook Page ở một quyết định sản phẩm riêng. |
| Configured Graph version supports selected `/me/posts` fields | Graph returns unsupported-field/version error | Stop sync as `configuration_error`, preserve watermark, update allowlist after live verification. |
| Browser supports required local APIs | IndexedDB/quota/DeviceMotion/Wake Lock unavailable | Accessible fallback and explicit reduced-capability state; never fabricate evidence. |
| D1 can sustain aggregate queries | Query budget/latency exceeds documented threshold | Add measured indexes/materialized daily aggregates; do not pre-emptively add another database. |
| Editorial reviewer exists for doctrinal guidance | Copy cannot be approved | Ship component/search structure with copy marked pending editorial; do not publish unapproved doctrinal assertions. |

## Goals

| # | Goal | Priority |
|---|------|----------|
| 1 | Secure Facebook Login, owner connection, scheduled post ingestion and admin import management | P0 |
| 2 | Persistent Pháp thoại playback plus favorites, listen-later, recents and filters | P0 |
| 3 | Complete PDF/library reading UX, sync, annotations, TTS and offline | P0 |
| 4 | Replace manual practice logging with evidence-based automatic sessions and rich practice tools | P0 |
| 5 | Add private progress plus opt-in achievements, ranking and community campaigns | P1 |
| 6 | Audit editor and rebuild guide as accessible Svelte content matching shipped behavior | P1 |

## Phases and dependencies

| # | Phase | Depends on | Status |
|---|-------|------------|--------|
| 1 | [Contracts, privacy and migration foundation](./phase-01-contracts-privacy-and-migrations.md) | — | Completed locally |
| 2 | [Persistent Pháp thoại and personal library](./phase-02-persistent-audio-and-library.md) | 1 | Completed locally |
| 3 | [PDF spread, navigation and visual modes](./phase-03-pdf-reading-experience.md) | 1 | Completed locally |
| 4 | [Synced reading progress, highlights and My Quotes](./phase-04-reading-progress-and-annotations.md) | 1, 3 | Completed locally |
| 5 | [PDF text-to-speech and offline storage](./phase-05-pdf-tts-and-offline.md) | 3 | In progress — original large-PDF measurement pending |
| 6 | [Automatic practice session evidence](./phase-06-automatic-practice-evidence.md) | 1, 2 | Completed locally |
| 7 | [Meditation, rosary and practice recommendations](./phase-07-guided-practice-experiences.md) | 6 | Completed locally |
| 8 | [Heatmap, achievements and community campaigns](./phase-08-practice-community-and-achievements.md) | 6, 7 | Completed locally |
| 9 | [Facebook Login and automatic post import](./phase-09-facebook-auth-and-import.md) | 1 | Blocked externally |
| 10 | [Editor audit and Svelte guide rebuild](./phase-10-editor-audit-and-guide.md) | 2-9 | Blocked externally |
| 11 | [Integration verification and documentation](./phase-11-integration-verification.md) | 1-10 | Completed locally |
| 12 | [New-feature consistency and verification](./phase-12-new-feature-consistency-and-verification.md) | 1-11, accepted audit | Completed locally |

Current reconciliation: **68/72 phase checkboxes checked (94.4%)** across all 12
phase files. Nine phases are locally complete; phase 5 exposes
the original unperformed 50–80 MB browser measurement separately from its proven
80 MB/quota policy (5/6). This is local/manual verification, not an external gate.
Phases 9/10 retain three external gates. All ten phase-12 items are accepted:
expanded core 886 tests/check/build, six focused cases, fresh full E2E 237 passed
and 11 existing intentional skips (248 selected), 52 route captures and targeted
PDF/reading visuals. Independent bounded review: 9.6/10, zero actionable findings.
Overall status remains in-progress; these results do not prove the original
large-PDF measurement, external activation or exhaustive device coverage. See
[current evidence and remaining work](./reports/pm-260905-consistency-progress.md).

Phases 2 and 3 may run in parallel after Phase 1. Phase 9 code can be completed without Meta approval, but its live activation criteria remain gated by App Review and Graph Explorer verification.

## Cross-plan impact

- Supersedes the navigation-close behavior accepted in `plans/2026-08-21-audio-navigation-confirmation/plan.md`; Phase 2 must update tests and record this deliberate reversal.
- Does not reopen completed editor migrations. `plans/260829-0943-tiptap-docx-editor-style/plan.md` overlaps only in editor UI and remains a separate commit/deploy record; Phase 10 audits current CKEditor behavior.
- Other pending parity plans are historical/stateful references, not execution dependencies.

## Verification strategy

- Per phase: narrow Vitest/component/API contract tests first; D1 repository and idempotency tests for persisted domains; Playwright for critical user flows/responsive/a11y.
- Shared contracts: `npm run check`, full unit/component suites, build, migration validation, local Wrangler integration, then browser verification.
- Security: OAuth state replay, CSRF/RBAC, token encryption/redaction, signed deletion callbacks, IDOR and privacy visibility tests.
- Performance: PDF memory/quota, audio navigation, jobs paging/backoff, D1 query plans and mobile layouts.
- No failing test may be hidden or weakened; defects discovered by audit receive a failing regression test before the fix.

## Migration and rollback safety

1. Inventory the exact D1 target and create a timestamped backup/export before applying a new migration to any database with durable data.
2. Apply migrations to disposable/local D1; seed and run repository/API tests.
3. Apply to staging-equivalent only when available and verify backward-compatible reads/writes.
4. Never apply production migration without separate user approval and a captured backup path.
5. Rollback application behavior with kill switches/feature flags; preserve additive tables/columns rather than destructive down migrations. Data deletion endpoints remain functional even when feature flags are off.

## Red Team Review

### Session — 2026-09-04

**Findings:** 15 (15 accepted; two accepted with modifications that preserve explicit user requirements)
**Severity breakdown:** 2 Critical, 12 High, 1 Medium

| # | Finding | Severity | Disposition | Applied to |
|---|---|---|---|---|
| 1 | OAuth state not bound to provider/purpose/actor/session | Critical | Accept | Phase 9 |
| 2 | Provider deauthorization cannot revoke origin sessions safely | High | Accept | Phase 9 |
| 3 | Legacy `/api/sync` still accepts manual practice writes | High | Accept | Phase 6 |
| 4 | Origin-wide browser state leaks across account changes | Critical | Accept | Phases 1, 2, 4, 6 |
| 5 | Scheduled import lacks a narrow authorized article-write boundary | High | Accept | Phase 9 |
| 6 | Migration readiness checks only an old seal | High | Accept | Phases 1, 11 |
| 7 | Deauthorization/manual/cron sync race can resurrect data | High | Accept | Phase 9 |
| 8 | Offline progress lacks causal ordering | Medium | Accept | Phases 1, 4 |
| 9 | One OAuth transaction cookie breaks concurrent flows | High | Accept | Phase 9 |
| 10 | Audio controller can be instantiated twice concurrently | High | Accept | Phase 2 |
| 11 | New reading sync could duplicate the bookmark contract | High | Accept | Phases 1, 4 |
| 12 | Audio collections could duplicate player sync | High | Accept | Phase 2 |
| 13 | Separate practice presence could duplicate heartbeat | High | Accept | Phase 8 |
| 14 | Facebook ledger could duplicate article moderation | High | Accept (modified) | Phase 9; preserve user-editable source URL, reuse article status/editor/actions |
| 15 | Guide rewrite risks a dual legacy/native system | High | Accept (modified) | Phase 10; parity-first atomic cutover, still remove raw HTML as requested |

### Whole-Plan Consistency Sweep

- Files reread: `plan.md` and all 11 `phase-*.md` files.
- Decision deltas checked: 15.
- Reconciled stale references: parallel bookmark/audio/presence systems, generic OAuth state, unfenced Facebook jobs, manual practice sync, dual guide rendering.
- Unresolved contradictions: 0.

## Validation Log

### Session 1 — 2026-09-04

**Trigger:** User approved applying the complete red-team package and proceeding to completion.
**Questions asked:** 1

#### Questions and answer

1. **[Risk/architecture]** Apply all evidence-backed red-team changes and continue to validation/implementation?
   - **Answer:** Yes — “ok tiến hành hoàn tất”.

#### Confirmed decisions

- Full DOCX scope remains intact; no YAGNI reduction.
- Public practice presence/ranking remains private-by-default and explicit opt-in.
- Facebook source URL remains admin-editable descriptive intent; OAuth app-scoped `/me` identity is the authority.
- Imported posts use existing article moderation; default review with explicit auto-publish setting.
- Manually edited imported articles detach from source before destructive provider-data deletion; unedited provider-derived records are deleted.
- Offline PDF accepts files up to the lower of the configured 80 MB ceiling and successful browser quota preflight.

#### Impact on phases

- Phases 1/4 use a single migration adapter and principal-scoped browser queues with causal sequence/epoch.
- Phase 2 extends existing player sync and fixes singleton initialization.
- Phase 6 rejects new legacy manual practice writes.
- Phase 8 extends existing heartbeat.
- Phase 9 adds purpose/actor-bound concurrent OAuth transactions, provider-aware session revocation, fenced imports and the existing article workflow.
- Phase 10 uses parity-first atomic guide cutover.

### Whole-Plan Consistency Sweep

- Files reread: `plan.md` and all 11 phase files.
- Confirmed decisions propagated: 6.
- Unresolved contradictions: 0.

## Final local verification — 2026-09-04

> Historical verification below is superseded where contradicted by the [05/09 audit](../reports/qa-260905-feature-ui-audit.md). User has authorized [local remediation and stronger verification](./phase-12-new-feature-consistency-and-verification.md); do not interpret prior checked items as proof of that phase's completion.

- `npm run test:core`: passed check/build and 858 tests (migration 11, parity 14,
  unit/component 507, auth 80, API 59, server 89, PWA 14, jobs 14, deployment 25,
  worker 45). The 26 CKEditor unused-selector warnings were pre-existing; no error
  was suppressed.
- Final Browser release gate passed 206 tests with 11 intentional matrix skips and
  0 failures. The added regression covers the authenticated practice-progress
  route after removing its duplicate cache header.
- In-app Browser verification covered the public, authenticated, admin, responsive,
  PDF/offline/TTS, audio, practice and Facebook-management flows with no final
  console errors; see `reports/browser-verification-260904.md`.
- Independent whole-diff review found no remaining Critical, High, Medium or Low
  finding; see `reports/code-reviewer-260904-final-whole-diff.md`.
- `git diff --check HEAD` passed. No production migration, deploy, commit or push was
  performed.
- Remaining external gates: Meta `user_posts` Advanced Access/App Review plus live
  Graph-version verification; named human approval for doctrinal guide copy. Facebook
  import and public community activation remain dark until their explicit flags and
  production prerequisites are satisfied.

## Success criteria

### Authorized release follow-through

The user separately authorized official shipping through PR and merge to `main`,
then approved correcting the disabled-Facebook secret gate and requiring verified
backup/readiness before production migrations. Follow the
[issue 25 execution record](../reports/ship-260905-25-execution.md) for that release.
This does not complete the outstanding large-PDF, Meta or editorial criteria and
does not change this plan's in-progress status.

The checked criteria below record the earlier local delivery. Current acceptance
is governed by phase 12's verified bounded remediation and phase 5's original
unperformed large-PDF measurement plus external gates; these historical boxes
do not establish that all original feature/device validation is complete.

- [x] Every requested DOCX capability maps to one implemented phase and has an observable UI/API/error state.
- [x] Facebook Login coexists with Google; email collision requires explicit authenticated linking.
- [x] Facebook importer binds to the authorized app-scoped ID, polls idempotently, supports configurable source URL/publish policy, records errors and reconnect state, and never scrapes.
- [x] Pháp thoại continues across navigation and exposes all requested transport, shortcuts, Media Session, saved-state and filtering behavior.
- [x] PDF/library supports responsive spreads, thumbnails, sepia, outline, synced progress, annotations/My Quotes, per-page TTS and bounded offline storage.
- [x] Manual practice entry is absent only after all supported activity producers submit idempotent automatic sessions, including Dharma-talk minutes.
- [x] Meditation, rosary, scripture reading, recommendations, heatmap, badges, ranking, dedication cards, presence and campaigns meet their stated thresholds/privacy rules.
- [x] Guide is native Svelte, searchable, keyboard/screen-reader usable and describes shipped behavior; editor regressions are proven and fixed.
- [x] Focused and full tests, typecheck and production build pass; docs/config/migration runbooks are current.

<!-- slug: web-feature-upgrade-facebook-import -->
