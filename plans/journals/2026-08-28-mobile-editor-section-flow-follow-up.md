---
title: Mobile editor section flow follow-up
date: 2026-08-28
summary: Fixed Safari flex shrink overlap and isolated the mobile article toolbar layout from chapter editing.
---

# Mobile editor section flow follow-up

## What happened

A production iPhone capture showed that the first responsive fix stopped the footer overlap but did not keep the modal's metadata and editor columns in vertical document flow. At the mobile breakpoint, both columns were flex items with the default shrink behavior and visible overflow. Safari compressed their boxes, then painted the editor over the cover field.

The toolbar had a separate allocation defect: five fixed-width view buttons shared one row with the formatting strip, leaving only about 110px for formatting controls.

## Decision

Set both mobile article sections to `flex: none`. Give article editors a two-row mobile toolbar: a full-width horizontally scrollable formatting strip and a full-width view-action row. Reduce only the article document minimum height from 520px to 360px so the canvas fits a phone better.

An initial selector changed chapter toolbar layout too. Independent review caught it, and every new two-row rule was scoped to `.professional-editor.article-editor`; chapter editing retains the prior one-row mobile toolbar.

## Verification

- Red component baseline captured the missing non-shrink contract.
- Focused editor/admin tests: 17 passed.
- Svelte check: 0 errors and 0 warnings.
- Production build and Playwright discovery passed.
- Geometry assertions now cover section order, cover-to-editor order, toolbar row allocation, viewport containment, footer separation, and touch targets at 320px and 375px.
- UI and code re-reviews found no remaining blockers.

## Next steps

Run the unrestricted browser matrix and production verification in CI after push.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
