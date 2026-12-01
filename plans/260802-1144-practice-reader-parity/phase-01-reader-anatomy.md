---
phase: 1
title: "Reader anatomy and ownership"
status: pending
priority: P1
dependencies: []
---

# Phase 01 — Reader Anatomy And Ownership

## Overview

Port the legacy practice-screen DOM/CSS to small Svelte components without changing domain behavior.

## Requirements

- Functional: reproduce the fixed header, toolbar, paper reader, chapter navigation, and floating controls.
- Non-functional: preserve Svelte state, semantic controls, reduced motion, responsive safety, and sanitizer boundary.

## Architecture

`+page.svelte` retains state; `PracticeSession.svelte` composes reader-only toolbar and floating-controls components through callback props.

## Oracle Contract

| Surface | Exact source | Required result |
|---|---|---|
| Header | `tu-tap.html:2787`–`2791`, `916`–`977` | fixed `58px`, back arrow, centered truncated article title, right gold practice badge |
| Toolbar | `2793`–`2832`, `980`–`1110` | fixed below header; font/B/background/scroll controls in one horizontally scrollable warm row |
| Paper body | `2834`–`2842`, `1112`–`1238` | body offset by header + toolbar; cream surface, 29px ruled texture, subtle top radial glow |
| Reading column | `1154`–`1200` | `max-width:680px`, `32px 24px 180px`; Lora title/divider; Bookerly/Lora content, `2.1` leading |
| Floating tools | `2849`–`2904`, `1451`–`1709` | left-center, expanded on entry; 46px toggle/minus/audio, 58px plus, count between; active dots |
| Backgrounds | `790`–`856` | exact white/cream/gray/dark body, content, and title pairs |

## Implementation Steps

1. `src/lib/components/practice/reader/PracticeSession.svelte`
   - Own full-screen section, fixed header, paper body, chapter nav, semantic region labels.
   - Accept `contentTitle` separately from `article.title`; header keeps article title while body uses active chapter title.
   - Keep rendered HTML and chapter behavior unchanged; style existing `.tt-content__*` output, never bypass sanitizer.
2. New `PracticeReaderToolbar.svelte`
   - Own font display/buttons, bold toggle, four visual swatches, auto-scroll toggle, speed select, overflow hints.
   - Preserve visible legacy dimensions while giving buttons/swatches semantic labels, pressed/selected state, focus-visible, and at least 44px effective mobile hit areas.
3. New `PracticeFloatingControls.svelte`
   - Own legacy SVG hand/mõ/music visuals and panel/counter markup.
   - Move `createPracticeFabController` binding here; retain `.tt-practice__panel` as the drag exclusion hook.
   - Default to `left:12px; top:50%; translateY(-50%)`, `left:6px` at `<=600px`; stored position overrides default.
4. `src/routes/tu-tap/+page.svelte`
   - Add practice root modifier removing `.tt-page` padding only for practice/rosary states.
   - Derive `contentTitle = currentChapterContent?.title ?? currentArticle.title` and pass it down.
   - Remove practice-session-only rosary control/prop; catalog rosary entry and full rosary screen remain untouched, matching legacy surface ownership.

## Related Code Files

- Modify: `src/lib/components/practice/reader/PracticeSession.svelte`, `src/routes/tu-tap/+page.svelte`.
- Create: `src/lib/components/practice/reader/PracticeReaderToolbar.svelte`, `PracticeFloatingControls.svelte`.
- Delete: none.

## Additional Constraints

- Port values, not legacy global selectors or inline handlers; keep Svelte callbacks and tokens.
- Use native `<button>` and `<select>`; swatches are buttons with Vietnamese accessible names, not clickable spans.
- `aria-live="polite"` on the badge/count status; `aria-expanded` on FAB toggle; `aria-pressed` on bold, background, scroll, and audio toggles.
- Fixed header should overlay the shared route topbar at the same visual position; do not duplicate/remove shell code. Retain mobile bottom navigation because legacy `showScreen()` only switches the three content screens/topbar/FAB.
- Scope all paper/background rules to the practice section so preview/catalog remain unchanged.
- Avoid `transition: all`; add reduced-motion rules for pulse, panel reveal, press, and FAB snap.

## Success Criteria

- [ ] Initial practice view visually matches screenshot before any interaction.
- [ ] No new global selectors, shell duplication, unsafe HTML path, or catalog/preview/rosary drift.
- [ ] No reader file exceeds 200 lines unless splitting would make state/markup harder to follow.

## Risk Assessment

- Stacking conflict: raise only practice header/toolbar within existing z-index scale; revert route modifier if it affects preview.
- Font-load shift: wait for `document.fonts.ready` in visual tests; keep existing Bookerly fallback chain.
