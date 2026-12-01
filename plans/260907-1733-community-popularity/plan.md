---
title: "community-popularity"
description: ""
status: in-progress
priority: P1
effort: ""
tags: []
created: 2026-09-07
---

# community-popularity

## Overview

Deliver newest-first admin members, authenticated threaded comments with current account-role labels, public album playback totals/top ten, mobile Top 10 controls and mobile All ordering. User authorized autonomous implementation and production deployment.

Reuse existing SvelteKit/TypeScript services, D1, comment panel, player events, library view counts and native modal helper. No new dependencies. Preserve authentication, visibility, filters, desktop ordering, previous local Drive/halo work and private source artifacts.

Counting decision: one public album play per listener per rolling 30 minutes, recorded on actual audio playing. Guests use a salted, hashed network/browser identity; no raw IP storage. Counts start at deployment, not fabricated from historical personal progress. Failed counting must never block listening.

Replies use stable app-user IDs and one visible reply level; replying to a reply resolves to its root. Legacy comments remain readable without inferred elevated roles. Server owns author and role. No public email display for new comments.

Mobile All: promote top ten viewed library entries, preserving recency for the remainder and existing filtered views. Top lists use visible public entries and consistent ties. Preserve existing Library content definition rather than guessing a new book classification.

Review: additive schema, no destructive backfill; server checks parent/article match, identity and playback visibility. Production backup required before migrations. Do not reintroduce E2E CI shards. Existing Drive and badge plans have no code overlap with this implementation.

## Goals

| # | Goal | Priority |
|---|------|----------|
| 1 | Complete requested community and popularity behavior; verify and deploy safely | P1 |

## Phases

| # | Phase | Status |
|---|-------|--------|
| 1 | [Members and comments](./phase-01-start.md) | Complete |
| 2 | [Popularity](./phase-02-popularity.md) | Complete |
| 3 | [Verify and release](./phase-03-verify-release.md) | Local checks complete; release pending |

## Success Criteria

- [x] Member ordering, reply/role integrity, playback dedup, mobile Top 10/order covered by tests.
- [ ] Core checks and targeted browser checks green, reviewed PR merged, production deploy and smoke verification green.

<!-- slug: community-popularity -->

Local evidence: full `npm run test:core` passed (1,009 tests; check 0 errors, 26 existing editor CSS warnings; build passed), plus 3 focused browser tests. Review checked role spoofing, cross-article parents, deleted roots, public visibility, dedup transactions, modal focus and desktop/mobile ordering. No blocking finding remains. Initial API test placement polluted the migration-seal cache; moved the sealed scenario after existing unsealed checks, then reran all core gates successfully. Stats GET uses `/api/album-plays` to avoid the existing talk-resource route collision. No E2E CI shards added.
