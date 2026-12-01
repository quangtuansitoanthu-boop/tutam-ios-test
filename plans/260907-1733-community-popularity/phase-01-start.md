---
title: "Phase 1: Start"
status: completed
---

# Phase 1: Start

## Overview

Member ordering and comment threads. Owners: admin-members service, worker views-and-comments helper, CommentsPanel and additive migration.

## Requirements

- [x] Newest created_at first with ID tie break; editing does not reorder by updated time.
- [x] Authenticated replies, current server-owned role, no cross-article parent, readable legacy comments.

## Implementation Steps

1. Add nullable author_user_id and parent_id with safe foreign keys; no identity backfill.
2. Join current author name/role, validate root parent, add reply UI and role labels.

## Todo

- [x] Implement and cover server/frontend behavior.
- [x] Review spoofing, parent integrity and legacy compatibility.

## Success Criteria

Focused real D1 tests and component/browser tests pass. No production mutations in this phase. Rollback code; additive columns can remain.
