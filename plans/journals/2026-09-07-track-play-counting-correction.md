---
title: Track play counting correction
date: 2026-09-07
summary: Count each track start and completed replay; preserve prior totals; verified locally.
---

# Track play counting correction

## What happened
Album-wide 30-minute deduplication suppressed different tracks and completed replays. Replaced it with per-track browser cycles and UUID receipt deduplication in an additive D1 table, preserving aggregate totals.

## Verification
Core: 1,013 tests passed, build passed, typecheck 0 errors with 26 existing CSS warnings. Browser: 3 tests passed. Initial browser seeking stalled against local non-range MP3 delivery; accelerated native playback verified real completion and immediate replay without fabricated events.

## Decision and next step
Pause/resume retains the play ID; ended unlocks a fresh ID on the next actual start. API and rollout docs updated. Local-only change: production migration requires verified backup and a separate release. No production writes, commit or push. AgentWiki publish skipped.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
