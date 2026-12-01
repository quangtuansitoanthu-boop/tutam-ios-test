---
phase: 6
title: "Tu Tập experience"
status: completed
priority: P1
dependencies: [3, 4]
---

# Phase 6: Tu Tập experience

## Overview

Rebuild catalog, focused practice, tracker và rosary while preserving local/cloud state and browser lifecycles.

## Requirements

- On practice exit, show a prefilled “Ghi nhận công phu?” confirmation. Confirm writes once; cancel exits without a log; never silently auto-save.
- Giữ exact `tt_*`, `ttr_*`, practice log shape và sync behavior.
- Giữ counter, chapter navigation, autoscroll, audio, wake lock, exit/hồi hướng.
- Giữ tracker day/7-day/month/streak/manual CRUD và rosary 108-cycle behavior.

## Architecture

Route state machine: catalog → preview/TOC → practice → rosary. Pure practice/log calculations tách domain; DOM/audio/wake lock/gesture nằm browser controllers có cleanup.

## File Inventory

| Action | Path | Purpose / test impact |
|---|---|---|
| Create | `src/routes/tu-tap/+page.{server.ts,svelte}` | route/screens |
| Create | `src/lib/components/practice/{catalog,reader,tracker,rosary}/*` | UI states |
| Create | `src/lib/domain/practice/{logs,stats,state}.ts` | pure calculations |
| Create | `src/lib/browser/{practice-storage,wake-lock,practice-audio,gestures}.ts` | APIs/lifecycle |
| Create | `tests/unit/practice/*`, `tests/e2e/tu-tap.spec.ts` | stats/state/flows |
| Preserve | `tu-tap.html` | behavior/visual oracle |

## Function / Interface Checklist

- [ ] Catalog only loads approved categories after visibility decision.
- [ ] Exit confirmation is idempotent across button/back/reload; confirm writes once, cancel writes zero.
- [ ] Wake lock/audio/autoscroll release on exit, navigation, hidden and error.
- [ ] Logs preserve `{id,date,type,count,note,created}` and sync merge.
- [ ] Streak/timezone boundaries use Vietnam-local calendar consistently.
- [ ] Rosary swipe/tap/keyboard/vibration/sound/108 milestone persist exact keys.

## Dependency Map

Phase 3 content/sync + Phase 4 shell → Tu Tập; Phase 8 consumes storage/lifecycle tests; Phase 10 validates real mobile.

## Implementation Steps

1. Write tests for the approved prefilled exit confirmation and its confirm/cancel/idempotency semantics.
2. Port catalog/preview/chapter cache and practice state machine.
3. Port reader controls, counter, autoscroll, wake lock and audio controllers.
4. Port tracker storage/statistics/manual CRUD and cloud sync.
5. Port rosary gesture/keyboard/sound/vibration/milestone/save flows.
6. Exercise back/reload/hidden/autoplay-denied/device failure paths.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | exit/back/reload around session | zero loss/double-log per policy |
| Critical | old `tt_practice_logs_v1` | exact restore/stats |
| High | wake lock/audio denied/released | graceful cleanup |
| High | day/week/month/streak boundaries | deterministic VN dates |
| High | rosary 107→108→109 | correct cycle/vibration/save |
| Medium | drag/swipe/keyboard mobile | parity, no scroll trap |

## Todo

- [ ] Exit confirmation policy encoded in tests and accessible UI.
- [ ] Four screens/state transitions complete.
- [ ] Storage/stats/sync parity complete.
- [ ] Real mobile lifecycle smoke passes.

## Success Criteria

- User never loses or double-counts practice through navigation/reload.
- Existing logs/settings/rosary restore unchanged.
- All wake lock/audio/gesture resources clean up reliably.

## Risk Assessment / Security

- Browser autoplay/wake-lock support varies; degrade without blocking practice.
- Sync owner derives from server session, never sessionStorage role.
- Gate: unit stats + component state + e2e/mobile lifecycle + storage fixture tests.

## Next Steps

- Phase 8 integrates final PWA upgrade and browser migration guarantees.
