---
title: "Phase 8: Heatmap, achievements and community campaigns"
status: completed_locally
---

# Phase 8: Heatmap, achievements and community campaigns

## Overview

Derive private progress and opt-in community features from accepted practice sessions: 365-day heatmap, streak/count badges, top ten, dedication cards, live practice presence and admin campaigns.

## Requirements

- 365-day heatmap in account timezone with accessible non-color representation.
- Badges for 7/21/100-day streaks and 10k counts; selected badge can decorate avatar.
- Top-ten leaderboard exposes only explicitly opted-in profiles and documented metric/window.
- Downloadable dedication card image uses bundled fonts/assets and cannot be CORS-tainted.
- Practice activity is an authenticated, opt-in projection on the existing short-lived presence heartbeat; it is distinct in meaning but not a second timer/table/cleanup stack.
- Admin can create/manage campaigns/shared goals; users join/leave/contribute through accepted sessions; aggregate and per-member list are idempotent and privacy-safe.

## Files

- Add achievement/campaign repositories/services/routes under `src/lib/server/`; reuse query patterns from `admin-community-repository.ts` without conflating public and admin DTOs.
- Modify/add account/practice/admin components under `src/lib/components/practice/`, `src/lib/components/admin/practice/` or community owners.
- Extend `src/lib/browser/presence.ts`, existing presence service/repository and heartbeat DTO with a minimal opt-in practice projection.
- Add dedication card renderer/export helper under practice components/domain and local assets.
- Update admin community/practice, API, E2E, accessibility and generated-file tests.

## Data/privacy contracts

- Achievement awards and daily aggregates are derived from accepted sessions and reproducible.
- Visibility opt-in defaults false; leave/disconnect stops public heartbeat and removes member identity from public output while preserving private history.
- Campaign contribution uniqueness prevents double counting the same accepted practice session.
- Presence payload exposes the minimum needed status with short TTL and no generic page history.

## Implementation steps

1. Add daily aggregation/achievement rules and timezone-boundary tests.
2. Build private heatmap/badge UI and avatar selection.
3. Add visibility controls and public top-ten DTO/query.
4. Implement dedication card rendering/download and verify output bytes visually/functionally.
5. Add campaign CRUD/RBAC, membership, goal aggregation and per-member privacy projection.
6. Extend the existing heartbeat/expiry with opt-in practice state and connect accepted sessions to campaigns idempotently.

## Todo

- [x] Implement aggregates, heatmap and badges.
- [x] Implement opt-in ranking and avatar decoration.
- [x] Implement downloadable dedication card.
- [x] Implement admin campaigns, membership and contributions.
- [x] Extend the existing heartbeat with practice presence and retention/privacy tests.

## Success criteria

Private progress is correct across timezone boundaries; public features reveal only opted-in data; retries cannot double contributions; expired presence disappears; exported dedication card is a valid downloadable image.

## Risks and rollback

- Practice data is sensitive behavioral data. Default private, minimize retention, test deletion/export paths and make public surfaces independently disableable.
- Rule changes can revoke/alter badges; version definitions and recompute deterministically rather than hand-editing awards.
