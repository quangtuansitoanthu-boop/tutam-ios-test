---
title: "Phase 5: PDF text-to-speech and offline storage"
status: in-progress
---

# Phase 5: PDF text-to-speech and offline storage

## Overview

Add per-page speech for text PDFs and explicit, quota-aware offline PDF downloads without weakening the service worker's API-cache policy.

## Requirements

- Extract and normalize the current page's PDF text, feed it to reusable speech orchestration and cancel on page/document change.
- Show unsupported/empty-text status for scan-only or malformed PDFs; no implied OCR.
- Save/remove PDFs in versioned IndexedDB with progress, cancel, checksum/source-version and quota/error recovery.
- Resolve downloaded content offline without caching authenticated `/api/*` responses broadly.
- Reconcile the proposal's up-to-80MB expectation with actual Worker/R2/browser limits through measured validation and an explicit UI limit.

## Files

- Modify `src/lib/components/reader/PdfCanvasReader.svelte`, `src/lib/components/reader/reader-text-to-speech.ts`.
- Add PDF text adapter and offline controller/database under `src/lib/components/reader/` and `src/lib/browser/`, following `src/lib/browser/offline-audio-database.ts` and `audio-downloads.ts`.
- Modify `src/service-worker.ts` and `src/lib/pwa/service-worker-policy.ts` only for an explicit offline-PDF resolver/message contract.
- Update media/download policy in server code if range/CORS/signed access requires it.
- Tests: PDF unit/component tests, `tests/unit/pwa/**`, `tests/e2e/library.spec.ts`, browser compatibility tests.

## Implementation steps

1. Test PDF text item ordering and build a page adapter for common Vietnamese/single-column documents.
2. Decouple speech source from DOM spans while preserving existing HTML reader behavior.
3. Design versioned IndexedDB schema, quota preflight, streaming/progress/cancel and atomic completion.
4. Add offline URL/content resolver and stale-version update/remove flows.
5. Measure representative 50-80MB downloads on supported browsers; set/document the enforceable limit.
6. Verify storage eviction, partial downloads, checksum mismatch and logout/account transitions.

## Todo

- [x] Implement page TTS and no-text fallback.
- [x] Implement versioned PDF IndexedDB and controls.
- [x] Implement offline resolver without generic API response caching.
- [x] Validate/document the configured 80 MB ceiling and quota-preflight policy (unit-verified policy, not measured browser capacity).
- [ ] Measure representative 50–80 MB downloads in supported browsers and record actual storage/quota behavior and the enforceable limit, as required by implementation step 5.
- [x] Test cancellation, eviction, update and cleanup.

## Success criteria

### Verification reconciliation — 2026-09-05

Implementation and policy tests retain their historical evidence, but this phase
is pending verification: no actual representative 50–80 MB browser measurement
has been performed. The checked policy item proves the configured ceiling and
quota checks only; it does not prove large-file download, storage or memory
behavior. The new unchecked entry makes an original requirement/step-5 criterion
visible in checklist accounting; it adds no feature scope. This is unfinished
local/manual browser validation, not a Meta dependency or permission blocker.
See [review adjudication](./reports/code-review-ui-remediation-260905.md#requirements-adjudication--required-local-checks-versus-deeper-matrix-coverage).

Phase 12's actual partial-download cancellation/retry and no-text speech paths
passed in the [expanded focused run](./reports/required-paths-final-expanded-260905.log),
alongside its reading checks. Those small-document journeys do not satisfy this
original large-PDF measurement; phase 12's aggregate and independent review are
now accepted without promoting this measurement to verified.

Text PDFs speak the selected page predictably; scan PDFs fail honestly; a completed download opens offline, partial/corrupt copies never masquerade as complete, and users can see/reclaim storage.

## Risks and rollback

- Multi-column/encoded text may read poorly; use deterministic normalization and allow stop, never add unrequested OCR.
- Browser storage is evictable. Report durability honestly and make recovery/removal idempotent.
