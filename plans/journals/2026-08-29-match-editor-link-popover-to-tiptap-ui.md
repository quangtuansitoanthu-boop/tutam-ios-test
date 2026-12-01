---
title: Match editor link popover to Tiptap UI
date: 2026-08-29
summary: Replaced the full-width link form with a responsive Tiptap-style URL popover and official icon set.
---

# Match editor link popover to Tiptap UI

## What happened
The editor link command used a full-width secondary form with separate display-text and URL fields. It looked and behaved unlike the Tiptap DOCX toolbar already adopted by the editor.

## Decision
Port the public MIT Tiptap Link Popover interaction to Svelte: one URL field, apply/open/remove icon actions, active-link state, Escape handling, safe URL validation, and a position clamped to the editor bounds. Reused exact Tiptap icon paths and kept internal relative links supported.

The first positioning pass anchored vertically to the link button and recalculated on every viewport resize. Mobile keyboards trigger resize events, while default input focus may also scroll the modal, so the popover could jump between toolbar rows. The corrected behavior anchors below the complete command bar, calculates once when opened, and focuses the URL input with `preventScroll`.

A later desktop check exposed a separate containing-block mismatch: the popover's `top` and `left` values were calculated relative to `.professional-editor`, but that element was not positioned, so the browser applied them relative to a modal ancestor. Making the editor root positioned keeps the popover anchored to the same coordinate system used by the calculation in normal, chapter, mobile, and expanded modes.

## Verification
- `npm run check`: 0 errors and 0 warnings.
- Focused editor unit tests: 9 passed.
- Parity tests: 13 passed.
- Follow-up containing-block regression: failed before the fix and passed afterward (14/14 focused tests).
- Production build: passed.
- Playwright test discovery: 275 tests listed.
- Runtime Playwright could not launch Chromium because the managed macOS sandbox denied its Mach rendezvous service; the temporary E2E server exited and port 8787 was clean.

## Next steps
Visually confirm the popover in the user's normal browser environment. No product documentation update is required for this UI-only change.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
