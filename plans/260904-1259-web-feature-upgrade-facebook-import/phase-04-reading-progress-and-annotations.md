---
title: "Phase 4: Synced reading progress, highlights and My Quotes"
status: completed_locally
---

# Phase 4: Synced reading progress, highlights and My Quotes

## Overview

Create one synchronized reading-activity model for text/PDF resume, the homepage continue-reading shelf, yellow/green highlights, notes and an aggregated “My Quotes” view.

## Requirements

- Automatically persist text/chapter and PDF progress locally and to the authenticated account with throttled writes.
- Merge cross-device progress deterministically and ignore deleted/inaccessible content.
- Highlight selected text in yellow/green, attach/edit/delete a personal note and restore anchors after reload.
- Aggregate all user highlights into a private “Trích dẫn của tôi” screen with source navigation.
- Mark orphaned anchors after content revision rather than silently attaching to wrong text.

## Files

- Modify `src/lib/components/library/ReaderBoundary.svelte`, `src/lib/components/reader/PdfCanvasReader.svelte`, `src/routes/+page.svelte` and relevant library/home components.
- Convert `src/lib/browser/reader-bookmarks.ts` into the compatibility adapter for the single typed reading owner; add principal-scoped reading/annotation clients and queues under `src/lib/browser/`.
- Add server repositories/services and routes through `src/lib/server/http/api-handler.ts` using Phase 1 tables.
- Add route/components for My Quotes following existing route and design conventions.
- Tests: `tests/unit/reader/**`, `tests/component/library/library-components.test.ts`, `tests/e2e/library.spec.ts` and API/repository tests.

## Anchor and merge contracts

- Text anchor combines content version, selected quote, context and offsets; PDF anchor adds page and PDF text/geometry coordinates.
- Progress merge uses per-device sequence/high-water marks and explicit restart/completion epoch, not receipt time, untrusted wall-clock or maximum percent.
- Anonymous progress stays local and merges only through an explicit authenticated reconciliation policy.
- Logout/account change cancels in-flight sends and swaps namespaces before any read or upload.
- All notes/quotes are private and owner-scoped; HTML is sanitized/escaped.

## Implementation steps

1. Add automatic progress writers/readers to both reader types and a conflict-tested sync service.
2. Migrate existing bookmark envelopes once and retire parallel `/api/sync` bookmark writes after compatibility reads converge.
3. Build continue-reading query/card states: loading, empty, unavailable, completed and remove.
4. Implement text and PDF selection adapters against one annotation contract.
5. Render, edit and delete highlights/notes; handle content version/orphan states.
6. Add My Quotes list, filters/source links and accessible keyboard interactions.
7. Verify delayed offline replay, clock skew, epochs, account switching and cross-device convergence.

## Todo

- [x] Implement progress API, local queue and merge policy.
- [x] Add homepage/library continue-reading shelf.
- [x] Implement text/PDF highlights and notes.
- [x] Add My Quotes route and source navigation.
- [x] Test revisions, deletion, offline replay and privacy isolation.

## Success criteria

Resume and shelf reflect the latest valid position on another signed-in device; annotations survive reload/offline replay, never leak across accounts and expose explicit orphan recovery.

## Risks and rollback

- DOM/PDF anchors can drift. Store redundant context/version and prefer explicit orphaning over false matches.
- Disable cloud writes while retaining local progress/annotations if sync has an incident; never discard queued user data.
