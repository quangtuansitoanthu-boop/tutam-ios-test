# Guided meditation DeviceMotion support

## Outcome

Closed the optional DeviceMotion gap for guided meditation without changing the existing time-based acceptance rule.

## Implementation

- Added `src/lib/browser/practice-motion.ts` with explicit `disabled`, `requesting`, `sampling`, `unsupported`, `denied`, and `error` states.
- Permission is requested only by `requestAndStart()`, which the meditation Start click invokes synchronously before the first asynchronous boundary.
- Sampling accepts at most one valid acceleration sample per 250 ms and caps collection at 20,000 samples. The controller retains counters only; it never retains raw events, timestamps, or acceleration values.
- Evidence always reports the honest capability state. Sample count, low-motion percentage, and the sample-limit marker are emitted only after a real valid sample exists.
- Added a persisted, default-off optional toggle with an accessible explanation that raw motion is not stored and sensor data does not affect practice credit.
- Added visible reduced-capability messages and a screen-reader status announcement for unsupported, denied, error, requesting, disabled, and sampling states. Aggregate updates are not placed in a live region.
- Motion listeners stop on natural completion, early completion, screen close, pending-permission cancellation, and page teardown.
- Meditation evidence adds only optional motion metadata; server verification continues to use active/hidden/elapsed time and the 80% threshold.

## Verification

- `npx vitest run --config tests/unit/practice/vitest.config.ts`: 19 files, 89 tests passed.
- `npm run check`: 0 errors. It reports 26 existing unused-selector warnings in `ProfessionalRichTextEditor.svelte`, outside this scope.
- `git diff --check` on the touched tracked files: passed.

Tests cover safe default, unsupported browsers, denied permission, permission errors, permission-request timing, rate limiting, sample cap, aggregate-only evidence, listener cleanup, pending-permission cleanup, and proof that motion neither grants nor blocks meditation acceptance.

Status: DONE
Summary: Optional bounded DeviceMotion support, honest reduced-capability UI/evidence, and complete listener cleanup are implemented and verified.
Concerns/Blockers: No physical-device sensor E2E was available; browser API behavior is covered with deterministic unit fakes. Existing unrelated Svelte CSS warnings remain.
