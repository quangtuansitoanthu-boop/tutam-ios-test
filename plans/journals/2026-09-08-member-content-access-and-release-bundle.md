---
title: Member content access and release bundle
date: 2026-09-08
summary: Implemented the accepted website login gate; verification and release remain pending.
---

# Member content access and release bundle

## What happened

Added a shared member-access guard to book, practice, album and audio playback entry points. Guests retain the full public catalog. Source review found that the album selection survived logout; the principal-change handler now clears it and all supported album URL parameters, allowing the dialog cleanup to restore scrolling and cancel pending resume work.

## Decision

The accepted boundary is website UI access only. Public read APIs and direct PDF/MP3 URLs remain accessible. Login is required to open books, practice items and albums, or start listening, meditation and rosary. Existing account-change cleanup stops active reading, audio and practice.

The planned release also includes the previously approved mobile reader tools/PDF page-input changes and per-track play counting. Migration 0023 adds playback event receipts without resetting existing totals. The API contract records the new playback request and UI access boundary.

## Verification and release

Browser verification caught a synchronous event-listener dependency that reopened the album login modal when canceled. Dispatch now uses Svelte untrack; cancellation also clears abandoned guest album intent so later searches stay closed. Source review passed. Member access, OAuth return targets, logout, public direct media, audio counting and mobile reader controls have browser coverage. Reader test fixtures now authenticate through real seeded sessions and explicitly select their PDF page/paper preconditions instead of relying on historical guest defaults.

Final core verification is running after the serial browser reruns. The execution plan and verification report own exact results. Deployment remains pending: retain a fresh verified private database backup before migration 0023, then deploy and verify production through the existing workflow. Parent session owns plan finalization.

AgentWiki publish skipped. No social publishing.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
