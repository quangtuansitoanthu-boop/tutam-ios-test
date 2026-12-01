# Independent final whole-diff review

Date: 2026-09-04  
Reviewer: independent code-review pass  
Scope: the current `HEAD` diff plus every untracked implementation, migration, test, documentation, plan, and report file for the DOCX web-feature upgrade. At final verification the workspace contained 127 tracked changed paths and 147 untracked files. Plan/report prose was used only as context; production source, migrations, contracts, and executable tests were treated as authoritative.

## Verdict

No release-blocking defect remains in the reviewed workspace. All accepted DOCX capabilities have an observable implementation surface, the previously reported principal/race/provenance/validation gaps are closed, public and storage contracts are aligned, and the final full core gate passes.

## Findings

### Critical

None.

### High

None.

### Medium

None.

### Low

None.

The 26 `svelte-check` diagnostics are pre-existing unused-selector warnings in the unchanged CKEditor wrapper, not new findings in this diff. The production build also emits the existing large-chunk advisory and completes successfully.

## Acceptance and regression review

### Authentication, sessions, and authorization

- Google login remains available while Facebook login uses provider-, purpose-, redirect-, transaction-, and actor-bound OAuth state. Concurrent OAuth starts are isolated, state is one-time, explicit authenticated linking is required for collisions, and email is not used for automatic account linking.
- Session cookies, same-origin mutation checks, CSRF tokens, capabilities, admin route guards, and owner-bound repository queries remain the authorization boundary. Anonymous, authenticated-without-app-user, CTV, and admin error states are distinct and provider-neutral.
- Root-persistent client state now follows the immutable account principal rather than route lifetime. Audio, reader/annotations, PDF/offline state, practice producers/outboxes, dashboards, presence, campaign membership, dedication downloads, homepage mutations, and admin requests either abort or generation-fence stale work before publishing results.
- Explicit anonymous adoption is implemented for both reading and practice. There is no implicit login-time adoption; merge/move behavior is principal-scoped, account state wins conflicts, tombstones prevent resurrection, queue overflow fails closed without dropping either source, and keep-separate remains a one-time explicit decision.

### Articles, editor, guide, and public content

- Article and chapter reads enforce parent visibility for guest access. Existing editor/admin roles retain their intended draft access.
- Generic article and chapter mutations, legacy `/api/data/*` mutations, book import, and chapter replacement atomically detach Facebook-managed provenance. ID-conflict chapter moves cover both the former and new parent, including numeric SQLite chapter IDs (`src/lib/server/repositories/facebook-repository.ts:879`). Ordinary article deletion records the provider ledger state and does not silently restore content on later sync; restoration is an explicit retry action.
- The editor change is limited to reproduced paste/alignment behavior and preserves supported left/center/right/justify values rather than inventing a parallel editor path.
- The guide is native Svelte, searchable, keyboard/screen-reader usable, and describes the shipped bookmark, sync, login, audio, reading, and practice behavior. Doctrinal sections and FAQs are visibly marked `pending-doctrinal-review`; no unapproved copy is represented as verified.

### Reader, PDF, offline, TTS, and annotations

- The library exposes continue-reading state and explicit removal, while the reader supports responsive cover-first spreads, page navigation, thumbnails/outline, reading modes, bookmarks, typed progress, annotations, My Quotes, per-page TTS, and clear scanned-PDF/no-text error states.
- Reading progress and annotations use owner-scoped typed tables and principal-scoped browser state. Keyset pagination drains the entire annotation collection, cached rows outside a current filter are retained, and outbox/cache capacity errors are surfaced without silent truncation.
- Exact progress and annotation lookup returns causal deletion state. Adoption hydrates account bookmarks/progress/annotations first, honors remote tombstones, preserves pending account operations, and prevents newer anonymous timestamps from overwriting established account state (`src/lib/browser/reading-activity-client.ts:303`, `src/lib/server/services/reading-activity.ts:94`).
- PDF startup, download, offline publication, removal, error/toast state, and principal resolution capture both principal and generation. A delayed operation from account A cannot expose, delete, or report account B's saved state. Cold offline reload does not reuse a remembered authenticated principal.

### Persistent audio and personal library

- The root layout owns the singleton player lifecycle, so navigation preserves playback for the same principal while logout/account switch finishes old Dharma-talk evidence, stops playback, aborts remote work, saves only to the old namespace, and hydrates the new namespace.
- Favorites, listen-later, recents, positions, transport/seek/mute/shortcuts, Media Session, offline catalog state, filters, and speaker metadata have real storage and UI behavior. The production TypeScript and worker legacy contracts both include `dien_gia`, `pt_favorite_albums`, and `pt_listen_later_albums` (`src/lib/server/domain/data-contract.ts:55`, `src/worker/domain/data-contract.js:36`).
- Optimistic library mutations capture previous and optimistic key snapshots and use namespace-local compare-and-swap rollback; a delayed A failure cannot overwrite B or later A hydration (`src/routes/phap-thoai/+page.svelte:125`, `src/lib/browser/audio-sync.ts:69`). Busy indicators are generation-fenced as well.

### Automatic practice, recommendations, and community

- Manual practice entry has been replaced by evidence producers for meditation, rosary, scripture, model recitation, and real Dharma-talk playback. Principal switches finish/cancel the old producer state before selecting the new outbox; same-principal credential refresh does not interrupt an active session.
- Server verification uses the persisted start receipt and one completion receipt, a bounded tolerance, and activity-specific target/source rules. It preserves the meditation 80% threshold, rosary cadence/counts, sequential scripture/model gates, and honest Dharma played time. Fully offline replay is classified explicitly and cannot enlarge the trusted elapsed cap.
- Outbox operations are idempotent, capacity-safe, and drained in dependency order. Accepted-session campaign contribution is retried idempotently on replay, membership windows are enforced at the session completion time, campaign metric/window become immutable once contributions exist, and all-time achievement streaks are not truncated to the 365-day heatmap window.
- Private progress remains available independently. Leaderboard/top-10 inclusion, achievements visibility, practice presence, and campaigns are public only through explicit opt-in and the `PRACTICE_COMMUNITY_ENABLED` fail-closed gate. Presence envelopes, joined-campaign cache, campaign/admin requests, and dedication creation/download are principal- and generation-fenced. Public comments and member APIs are provider-neutral.
- Recommendations use real deterministic profile/history/time/lunar inputs and link to actual supported activities; unavailable motion, Wake Lock, speech, offline, quota, or text-layer capabilities show reduced-capability/error states rather than fabricated evidence.

### Facebook security, privacy, and lifecycle

- The implementation uses the explicit Graph API version `v26.0` and Graph endpoints only; no scraping, browser cookies, passwords, or HTML extraction are present. `FACEBOOK_IMPORT_ENABLED` is `false` in web and jobs manifests, and configuration/permission failures are reported without silently enabling the importer.
- Connector operations are bound to the authenticated owning actor. Tokens are encrypted at rest, decrypted only at the integration boundary, excluded from admin/API payloads and logs, and never sent to the browser. Source URL is descriptive/admin-editable while the app-scoped `/me` identity is authoritative.
- Scheduled/manual sync uses generation, lease token, compare-and-swap, tombstone, and deletion fences. Pagination persists cursor/since/max-created state across bounded runs, detects partial page/import failure, preserves the watermark on failure, applies retry/backoff, and does not mark a partial run successful.
- Publish/review/remove/detach/retry actions use owner-scoped import lookup and exact article/import snapshots. Removal and provider deletion cannot delete a concurrently edited article. Generic article/chapter edits detach provenance atomically, and only explicit retry can restore an ordinarily deleted source-managed article.
- Deauthorization and data-deletion callbacks verify Meta signed requests. Provider deletion revokes Facebook identities/sessions and removes Facebook-derived PII/import data while retaining unrelated Google identity and user-owned data. Confirmation status is opaque and does not expose the Facebook subject.

### Migrations, schemas, environment, and documentation

- Migrations `0017` through `0021` are additive/forward-only. Capability seals are written as the final statement after each schema is complete, and runtime readiness requires every known capability at its minimum compatible integral version while accepting forward versions.
- Migration-order and schema-gate tests cover missing, stale, partial, and forward-compatible states. Deployment remains backup-first and no local review action applied a remote/production migration.
- API, architecture, deployment, project, code-standard, design, and roadmap documentation reflect the new endpoints, principal/tombstone contracts, feature flags, Graph version, storage fields, privacy model, and activation steps. Web/jobs manifests agree on Facebook defaults and schema version.

## Previously reported gaps verified closed

The review did not rely on the implementation reports for closure. It re-read the final source and regression tests for:

1. root audio principal lifecycle and Dharma-talk production;
2. Facebook remove/detach article CAS, deletion fencing, and partial-sync behavior;
3. trusted server elapsed/target validation and offline replay classification;
4. anonymous practice/reading adoption and outbox capacity/order;
5. reader, annotations, quotes, dashboard, PDF resolver/removal, presence, and active mutation principal fencing;
6. migration capability forward safety and final-statement seals;
7. campaign replay, membership window, and definition locking;
8. full annotation keyset pagination and tombstone-aware exact reads;
9. generic article/chapter/book mutation provenance coupling, including numeric chapter moves;
10. TypeScript/worker legacy contract parity for speaker and audio-library fields.

## Verification evidence

Final command executed on the settled workspace:

```text
npm run test:core
```

Result: PASS.

| Gate | Result |
|---|---:|
| `svelte-check` | 0 errors; 26 pre-existing CKEditor unused-selector warnings |
| Production build | PASS |
| Migration | 11/11 |
| Parity | 14/14 |
| Unit/component | 507/507 |
| Auth | 80/80 |
| API | 59/59 |
| Server | 89/89 |
| PWA | 14/14 |
| Jobs | 14/14 |
| Deployment | 25/25 |
| Worker | 45/45 |
| Total executable tests in core gate | 858/858 |
| `git diff --check HEAD` | clean |

Focused Playwright evidence in the reviewed reports also covers root audio navigation/logout isolation, reader bookmark/principal isolation, PDF spread/lifecycle behavior, and updated automatic-practice UI contracts. No deploy, commit, secret access, remote database operation, or production state change was performed.

## External gates

- Meta App Review/Advanced Access and a live Graph `v26.0` verification are required before turning on Facebook import. The code reports configuration/permission failures honestly and remains disabled by default; this is an activation gate, not a code defect.
- Human doctrinal review is required before the pending guide sections are treated as approved editorial content. The UI exposes that pending status; this is an editorial gate, not a code defect.

Status: DONE
Summary: The complete DOCX upgrade has observable, real UI/API/error behavior and no remaining Critical, High, Medium, or Low finding in the final whole-diff review. All 858 core tests, type checking, production build, and diff validation pass on the settled workspace.
Concerns/Blockers: No code blocker. Meta live approval/Graph verification and human doctrinal-copy approval remain expected external activation/editorial gates.
