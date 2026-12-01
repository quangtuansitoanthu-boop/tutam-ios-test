---
title: Community popularity release verification
date: 2026-09-07
summary: "Verified authenticated replies, album plays and mobile ranking before production shipping."
---

# Community popularity release verification

## What happened

Implemented stable comment authors and one-level replies, current server-owned role labels, newest-first members, transactional album-play deduplication and mobile Top 10 presentation. Full core passed 1,009 tests; three focused browser journeys passed. Typecheck has zero errors and 26 pre-existing editor CSS warnings.

## Failures and decisions

The first stats GET path collided with the existing talk-resource route; moved it to /api/album-plays and verified actual browser playback. An API fixture sealed the migration cache before unsealed-route checks, causing seven failures. Moved that scenario after the unsealed cases and reran the whole core successfully, without weakening checks. Plays are recorded on actual playing and deduplicated for 30 minutes; no historical or offline counts are fabricated. Public comment identity no longer falls back to email.

## Release boundary

User authorized production delivery. Preserve and include earlier requested Drive speaker defaults and achievement/halo work. Exclude the large private source DOCX and unrelated content-migration report. Additive migration requires the existing verified private D1 backup and archive gate before deployment. Local tests do not prove production deployment; PR, CI and live checks remain pending at this entry.

AgentWiki publish skipped. No social publishing requested.

## Post-merge correction

The first production run 34114179270 failed before backup/migration/deployment: versioning happened after the passing local core, and the release-safety test still pinned 1.2.6 while the manifests had 1.2.7. Correct the exact expected version on a new branch from merged main, keep the lockfile and migration assertions intact, and rerun all core checks after the final mutation. Do not increment the version again for this correction. The earlier passing run did not cover the version-bumped tree; CI caught that omission before any production mutation.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
