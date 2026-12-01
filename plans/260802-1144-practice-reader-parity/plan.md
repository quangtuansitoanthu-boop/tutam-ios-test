---
title: "Tu Tập practice reader pixel parity"
description: "Port the legacy full-viewport practice reader anatomy and interaction surface to SvelteKit."
status: pending
priority: P1
branch: "worktree/sveltekit-full-rewrite"
tags: [frontend, sveltekit, visual-parity, accessibility]
blockedBy: []
blocks: [260731-2259-sveltekit-full-rewrite]
created: "2026-08-02"
createdBy: "ck:plan"
source: skill
---

# Practice Reader Pixel-Parity Plan

Target: SvelteKit `/tu-tap` after “Bắt đầu tu tập”  
Oracle: `tu-tap.html` + CleanShot `3816×1724` (`1908×862` CSS px at 2×)

## Outcome

Replace the current card/popup treatment with the legacy full-viewport paper reader: fixed 58px practice header, fixed reader toolbar, 680px centered content, paper rules/glow, and expanded draggable counter/audio controls at left. Preserve Svelte state, storage, chapter loading, audio, wake lock, dialogs, and auto-scroll behavior.

## Evidence

- Screenshot: `/Users/chien/Library/Application Support/CleanShot/media/media_jvlVa55jr7/CleanShot 2026-08-02 at 11.44.42@2x.png`.
- Legacy markup: `tu-tap.html:2785`–`2904`.
- Legacy theme/background: `tu-tap.html:60`–`97`, `790`–`856`.
- Legacy session CSS: `tu-tap.html:910`–`1240`; FAB CSS: `1447`–`1710`.
- Legacy state/settings: `tu-tap.html:3081`–`3093`, `3539`–`3591`, `3699`–`3739`.
- Legacy badge/exit/screen/FAB flow: `tu-tap.html:3754`–`3783`, `3863`–`3943`.
- Legacy auto-scroll: `tu-tap.html:4341`–`4420`; drag persistence: `3956`–`4060`.
- Current UI/state owners: `PracticeSession.svelte`, `+page.svelte:137`–`181`, `391`–`420`, `495`–`514`, `714`–`748`.

## Current Gaps

- Session is a 920px dark rounded card; oracle is edge-to-edge paper with fixed header/toolbar.
- Controls live in a 340px black popup; oracle keeps reading controls always visible and FAB limited to count/mõ/music.
- Missing chapter-aware practice title, paper rules/glow, exact 680px measure, Bookerly/Lora hierarchy, circular swatches, and legacy badge anatomy.
- FAB defaults right/bottom and uses text/emoji controls; oracle defaults left-center with 46/58px circular SVG controls.
- Route practice state retains page padding; fixed-bar offsets and mobile toolbar overflow are not parity-tested.

## Phases

| Phase | Deliverable | Status |
|---|---|---|
| 1 | [Reader anatomy and ownership](./phase-01-reader-anatomy.md) | Pending |
| 2 | [State and interaction parity](./phase-02-state-interactions.md) | Pending |
| 3 | [Visual and regression validation](./phase-03-validation.md) | Pending |

## File Ownership

- Reader owner: `PracticeSession.svelte` and new reader-only toolbar/FAB components.
- Route owner: `src/routes/tu-tap/+page.svelte`; wiring only, no catalog/tracker/rosary redesign.
- Behavior owner: existing practice browser controllers; change only if a parity test proves a contract gap.
- Test owner: practice unit/E2E files and visual artifacts; no production code edits while tests are owned by tester.

## Acceptance

- Desktop `1908×862`: fixed bars, content measure/type/colors, title/divider, status badge, and left FAB align to the screenshot within stated geometry tolerances.
- Mobile `320×812` and `375×812`: no page overflow; header ellipsis, toolbar horizontal scroll/hints, readable content, safe FAB, bottom-nav/audio coexistence.
- Font size, bold, four backgrounds, auto-scroll/speed, badge count, FAB panel/count/audio/drag, chapter navigation, start/exit all work and retain legacy storage keys.
- Keyboard focus, labels/pressed states, 44px touch hit areas, contrast, and reduced motion remain valid.
- Focused unit/E2E tests pass, followed by `npm run check:sveltekit` and `npm run build:sveltekit`.

## Risks

- Screenshot uses a locally available Bookerly face/CDN fallback; compare after fonts settle.
- Shared route header and mobile/audio chrome can affect stacking; assert geometry with each present.
- Do not weaken `renderPracticeContent` sanitization for visual parity.

## Unresolved Questions

None.
