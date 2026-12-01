---
title: "Phase 2: popularity"
status: completed
---

# Phase 2: popularity

## Overview

Public playback totals and shared top-ten display. Add isolated stats service/table, player reporter and reusable modal list. Keep existing catalog query contract.

## Requirements

- [x] Atomic rolling dedup with bounded visitor records and public-album validation.
- [x] Album totals, desktop/mobile top ten; mobile All library top-ten-first without duplicates.

## Implementation Steps

1. Add aggregate and dedup tables; public stats GET/POST with origin/rate limits.
2. Report playing, fetch counts without breaking catalog on stats failure, show ranked lists.

## Todo

- [x] Implement and test dedup, private albums, ties and remaining order.
- [x] Verify modal focus, mobile layout and desktop behavior.

## Success Criteria

Tests cover actual playing rather than page opens; UI never invents historical plays. Failure to fetch stats has explicit unavailable state. Rollback feature code, preserve totals.
