---
title: "Practice log modal and button parity"
description: "Match the SvelteKit practice-log trigger and form modal to the legacy Tu Tap UI while preserving accessible form behavior."
status: completed
priority: P1
effort: medium
branch: "worktree/sveltekit-full-rewrite"
tags: [bugfix, frontend, sveltekit, visual-parity, accessibility]
blockedBy: []
blocks: [260731-2259-sveltekit-full-rewrite]
created: "2026-08-02"
createdBy: "ck:plan"
source: skill
---

# Practice Log Modal and Button Parity

## Outcome

Replace the rewrite's wide `480px` practice-log form with the legacy `380px` dialog anatomy and restore the legacy responsive trigger: labeled pill above `768px`, icon-only at `<=768px`. Keep Svelte storage/sync and edit/prefill behavior unchanged.

## Evidence

- Current rewrite: `src/lib/components/practice/tracker/PracticeLogModal.svelte:28-62`; `PracticeTracker.svelte:65-70`.
- Legacy shell/dialog CSS: `tutam-old/tu-tap.html:1245-1339`; form CSS `:2246-2288`.
- Legacy trigger HTML/CSS: `tutam-old/tu-tap.html:1885-1901`, `:1998-2021`, `:2635-2641`.
- Legacy modal HTML/flow: `tutam-old/tu-tap.html:2683-2722`, `:4270-4291`.
- Captures: `CleanShot 2026-08-02 at 12.01.09@2x.png` and `12.01.38@2x.png` show the labeled button and current oversized form.

## Scope

- Modify `src/lib/components/practice/tracker/PracticeLogModal.svelte`.
- Modify `src/lib/components/practice/tracker/PracticeTracker.svelte`.
- Extend `tests/e2e/tracker-visual.spec.ts` only; no route, domain, storage, sync, API, or docs changes.
- Store any comparison captures/notes under `plans/260802-1201-practice-log-modal-fix/reports/`.

## Phase

| Phase | Deliverable | Status |
|---|---|---|
| 1 | [Implement and verify legacy parity](./phase-01-implement-and-verify-legacy-parity.md) | Completed |

## Acceptance

- Dialog final state: `.65` black scrim, `z-index:10000`, `max-width:380px`, `28px 24px 22px`, `20px` radius, `40px` icon, centered Lora `18px` title.
- Fields: `14px`, `9px 12px`, `1.5px` border, `10px` radius; textarea `60px` minimum; equal-width legacy actions and copy.
- At `769px`, trigger shows `+ Ghi nhận`; at `698px` and every `<=768px` width, label is hidden and accessible icon trigger remains operable.
- Dialog traps Tab, closes on Escape/backdrop/cancel, restores trigger focus, and submits once through existing `onSave` without reintroducing legacy blocking alerts.
- Focused Playwright, `npm run check:sveltekit`, and `npm run build:sveltekit` pass; light/dark desktop/mobile comparison is within `±1 CSS px` for locked geometry.

## Risks

- Legacy compact form may exceed short mobile viewports; allow internal vertical scroll without changing fit-state geometry.
- `tests/e2e/tracker-visual.spec.ts` is also touched by nearby parity work; edit sequentially, never overwrite concurrent assertions.

## Unresolved Questions

None.
