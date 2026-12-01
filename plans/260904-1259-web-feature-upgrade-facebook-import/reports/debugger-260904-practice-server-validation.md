# Automatic practice server validation - Investigation Report

## Executive Summary

- **Issue:** Automatic-practice completion trusted client elapsed/active/played/count evidence.
- **Impact:** An authenticated caller could instantly create accepted totals and campaign/leaderboard contributions.
- **Root cause:** `verifyPracticeSession` compared evidence only to client `clientElapsedSeconds`; the service never supplied a trusted server elapsed window.
- **Status:** Resolved.
- **Fix:** Bound evidence to persisted start receipt `created_at` through one captured completion receipt, with an explicit five-second tolerance and activity-specific target/source validation.

## Technical Analysis

### Evidence

- Red test before fix: an immediate meditation claimed 900 elapsed / 720 active seconds. Service returned `accepted`, 720 seconds, and one contribution; expected `implausible/server_elapsed_mismatch` and zero contribution.
- Green test after fix: the same deterministic injected-clock reproduction persists zero accepted duration and does not call the contribution boundary.
- Immediate inflated regressions cover meditation, rosary, scripture, model chant, and Dharma talk.
- Valid receipt-aged regressions cover all five activities, delayed completion, replay idempotency, five-second skew, excessive future timestamps, and an invalid future persisted receipt.

### Validation contract

| Activity | Accepted start contract |
|---|---|
| Meditation | `guided_meditation`; whole-minute target from 1 to 1,440 minutes (includes 15/30/45/60 presets); no count/source ID |
| Rosary | `guided_rosary`; 18/27/54/108 target; one shipped phrase; no duration |
| Scripture | `practice_article` plus source ID; target 30–1,200 seconds; no count |
| Model chant | `practice_article_speech` plus source ID; target 1–86,400 seconds; no count |
| Dharma talk | `dharma_talk` plus source ID; optional known duration 1–86,400 seconds; no count |

Strict integer evidence is capped by `floor(completion receipt - created_at) + 5 seconds`. Dharma played time is additionally capped by a known catalog duration plus tolerance. The existing meditation 80% rule, scripture completion gate, model sequential gate, Dharma one-minute gate, and rosary 400 ms rate remain intact.

### Offline/retry trade-off

- A completion delayed after a server-observed start can still be accepted; client `completedAt` may be older than receipt time.
- A wholly offline start and completion replayed back-to-back cannot establish trusted elapsed time. It is retained as a completed audit row with `implausible/server_elapsed_mismatch`, returns 2xx, contributes zero, and both outbox operations are removed exactly once.
- Client `startedAt`/`completedAt` are not used to enlarge the elapsed cap. This prevents backdating from restoring the original inflation path.
- This is plausibility enforcement, not an absolute anti-cheat guarantee: a caller that waits real wall time can still fabricate client interaction evidence within that window.

## Verification

- `npx vitest run --config tests/unit/practice/vitest.config.ts`: 19 files, 94 tests passed.
- `npm run test:api`: 3 files, 45 tests passed.
- `npm run test:server`: 4 files, 79 tests passed.
- `npm run check`: 0 errors; 26 pre-existing unused-selector warnings in `ProfessionalRichTextEditor.svelte`.

## Unresolved Questions

- None.
