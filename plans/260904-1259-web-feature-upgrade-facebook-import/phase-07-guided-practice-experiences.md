---
title: "Phase 7: Meditation, rosary and practice recommendations"
status: completed_locally
---

# Phase 7: Meditation, rosary and practice recommendations

## Overview

Build the requested guided meditation and rosary experiences on the automatic session controller, plus reading resume and contextual practice recommendations.

## Requirements

- Wooden-fish tempo presets 40-50, 60-70 and 90-108 BPM with bell/bowl/khánh cues and drift-corrected scheduling.
- Meditation 15/30/45/60/custom minutes, 30-second preparation, three start bells, one end bell, fullscreen calm breathing/lotus visual and optional music/wooden fish.
- Rosary sizes 18/27/54/108, chant phrase selector/display, sound/haptic feedback and daily 1k/3k/10k circular progress.
- Resume practice chapter and scroll automatically.
- Lunar/holy-day recommendations plus morning/evening filters, implemented as deterministic metadata/service rather than hard-coded calendar UI.

## Files

- Modify `src/routes/tu-tap/+page.svelte`, `src/lib/components/practice/**`, especially `dialog/MeditationChooser.svelte`, `reader/PracticeSession.svelte`, `rosary/RosaryScreen.svelte`.
- Modify `src/lib/browser/practice-audio.ts`, `practice-auto-scroll.ts`, rosary controller owner under `src/lib/domain/practice/`.
- Reuse `src/lib/components/lunar/lunar-events.ts`; add recommendation metadata/service under practice domain/server owners.
- Add bundled, licensed audio/visual assets under the existing static asset conventions; do not hotlink.
- Update practice/lunar unit tests and `tests/e2e/tu-tap.spec.ts`, mobile/visual suites.

## State and accessibility contracts

- Timer state machine: preparing -> active <-> paused -> completed/cancelled; visibility and resume behavior are explicit.
- Audio cue scheduler derives from elapsed target time to avoid `setInterval` drift.
- Motion/animation honors reduced-motion; fullscreen is optional and keyboard/screen reader controls remain available.
- Haptic/sound failures do not block counting; only accepted interaction timing affects evidence.
- Recommendation rules are inspectable metadata with timezone/date tests.

## Implementation steps

1. Build/test meditation and cue state machine, timer presets/custom validation and audio scheduler.
2. Implement fullscreen responsive visuals, sound layers and reduced-motion alternative.
3. Refactor rosary into bounded sessions with size/mantra/goal selection and circular progress.
4. Persist and restore practice reader chapter/scroll through the reading-progress contract.
5. Add morning/evening and lunar/holy-day metadata/rules plus empty/fallback states.
6. Connect all completed experiences to Phase 6 evidence exactly once.

## Todo

- [x] Implement tempo/cue scheduler and meditation timer.
- [x] Implement accessible fullscreen visuals/audio controls.
- [x] Implement rosary sizes, phrase feedback and goals.
- [x] Implement practice resume and recommendations.
- [x] Verify all producers submit correct automatic evidence.

## Success criteria

All timer/rosary presets and cues behave deterministically after pause/background/resume; progress uses accepted counts; practice reading resumes precisely; time/lunar recommendations are correct and testable.

## Risks and rollback

- Mobile timer throttling and audio autoplay can desynchronize. Use monotonic elapsed reconciliation and user-gesture audio initialization.
- Each experience remains individually flaggable; evidence persistence is retained if presentation rolls back.
