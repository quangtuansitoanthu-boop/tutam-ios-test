# Practice Campaign Delete - Investigation Report

## Executive Summary

- **Issue:** Deleting an existing campaign after leaving it returned `campaign_not_found`.
- **Impact:** Admin campaign deletion falsely returned HTTP 404 even though D1 deleted the campaign.
- **Root cause:** D1 counted both the campaign and its cascaded membership deletion (`meta.changes: 2`); the repository required exactly one change.
- **Status:** Resolved.
- **Fix:** Treat any positive D1 change count as a successful parent delete and retain the not-found result for zero changes.

## Evidence

- Focused reproduction before fix: 1 failure at `serviceA.deleteCampaign('campaign-service')`.
- Instrumented D1 result: `changes: 2`, `rows_written: 2` for the campaign plus `ON DELETE CASCADE` member row.
- Regression now verifies the member row is cascaded and a repeated delete returns `campaign_not_found`.
- `npm run test:api -- tests/api/practice-community-repository.test.js`: 5/5 passed.
- `npm run test:api`: 39/39 passed across 3 files.

## Unresolved Questions

- None.
