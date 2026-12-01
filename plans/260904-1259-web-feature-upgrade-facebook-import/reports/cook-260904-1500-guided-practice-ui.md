# Guided practice UI and client integration

## Status

DONE_WITH_CONCERNS

## Delivered

- Added guided meditation with 15/30/45/60-minute presets and validated custom duration, a 30-second preparation phase, three opening bells, one closing bell, explicit pause/resume, visibility-aware elapsed time, optional fullscreen breathing/lotus presentation, reduced-motion behavior, optional bundled meditation music, and wooden-fish tempo presets/ranges.
- Added guided rosary sessions with 18/27/54/108 sizes, three phrase choices, 1,000/3,000/10,000 daily goals, circular daily progress, 400 ms interaction filtering, and non-blocking sound/haptic failures.
- Added morning/evening and lunar/holy-day recommendations. The client adapter uses the shared lunar-event utility and the domain recommendation policy.
- Restored a practice article's chapter and window scroll position using the existing principal-scoped bookmark format; progress is saved on chapter changes, practice exit, and teardown.
- Kept the three meditation MP3 files and wooden-fish MP3 as real bundled assets under `/assets/audio/*`; unit coverage follows `static/assets` through its symlink and proves every referenced target exists. Bell/bowl/khánh cues use Web Audio synthesis.
- Removed all manual practice-log creation affordances from Tu Tập. The legacy history remains readable, but `PracticeLogModal.svelte`, new-log actions, rosary log actions, and history delete actions are gone.

## Phase 6 evidence producer mapping

All producers use `createPracticeEvidenceController` over the existing principal-scoped practice-session outbox. The controller assigns a single idempotent client-session ID, queues exactly one start, rejects duplicate completion calls with an in-memory completed set, and serializes flush attempts while preserving offline operations.

| Producer | Start boundary | Completion boundary | Evidence sent |
|---|---|---|---|
| `scripture` | Entering active practice after the selected/saved chapter is loaded | Confirmed practice exit or component teardown | Active seconds excluding hidden/overlay time, wall-clock client elapsed seconds, maximum document scroll depth |
| `model_chant` | A supported speech engine accepts a non-empty practice passage for playback | Natural speech end, user stop, error, practice cleanup, or teardown | Actual active playback seconds, wall-clock client elapsed seconds, sequential-completion flag, explicit skipped-seconds signal for interrupted playback |
| `meditation` | Starting a configured guided session | Natural state-machine completion, early end, or teardown | Domain-derived active seconds, client elapsed seconds, and hidden seconds; paused/hidden time cannot inflate active time |
| `rosary` | First accepted interaction (not merely opening the screen) | Session exit, reset, or teardown | Accepted count only, client elapsed seconds, and observed minimum accepted interval; rejected sub-400 ms gestures are excluded |

Focused E2E assertions verify one `start` plus one `complete` outbox operation for scripture, model chant, meditation, and rosary. Early/failed sessions still submit honest evidence and rely on server verification instead of being promoted to a successful manual log.

## Validation

- Focused guided-practice unit tests: 24 passed across audio, evidence idempotency, meditation/rosary state machines, recommendations, bookmark restore, and rosary gesture handling.
- Earlier wider focused set: 30 passed across seven Phase 6/7 files.
- Complete practice unit suite: 17 files and 77 tests passed. The four initially observed sync-fixture failures were corrected by the controller to use the intentional principal-scoped storage contract; no runtime behavior was changed.
- Focused E2E: six critical scenarios are green (scripture automatic evidence/no manual log, meditation configuration and evidence, natural model-chant evidence, daily rosary persistence, rosary configuration/progress, and rosary rate-limit/failure tolerance). Five passed together; the final rosary scenario passed on rerun after raising the confirmation dialog above the fullscreen rosary layer.
- E2E discovery: 16 tests listed for `tests/e2e/tu-tap.spec.ts`.
- Production build: passed.
- `git diff --check`: passed for the owned surface.
- `npm run check`: passed once for this implementation. The latest rerun reports one concurrent unrelated error in `src/lib/components/admin/editor/paste-cleaner.ts:205`; the Phase 10 owner is handling it. No diagnostics point to the guided-practice files.

## Concurrent concerns

The only current check error is the concurrent `paste-cleaner.ts:205` issue recorded above; the Phase 10 owner is already handling it. A separate tester/reviewer subagent could not be started because all collaboration slots were occupied; this delivery received a direct self-review plus unit, build, typecheck, diff, and browser-flow verification.

For traceability, the four sync tests initially failing were `maps snake-case server snapshots and sends deletion tombstones after a local removal` (removed log remained in the payload), `serializes an in-flight create before a queued delete so the log cannot resurrect` (missing `id:23` tombstone), `uses an attempted in-flight snapshot as the baseline when its response fails` (server log count remained 1 instead of 0), and `replays a deletion tombstone when the delete request fails before being applied` (missing replayed `id:31` tombstone). Their shared cause was an unscoped fixture key against the intentional principal-scoped storage contract. The controller updated the fixture to `createPrincipalStorage(..., 'user-1')`; all four now pass.
