---
phase: 2
title: "State and interaction parity"
status: pending
priority: P1
dependencies: [1]
---

# Phase 02 — State And Interaction Parity

## Overview

Wire the new anatomy to the existing Svelte state while preserving legacy storage and lifecycle contracts.

## Requirements

- Functional: all reader controls, count/audio FAB, chapters, start, and exit keep their existing behavior and legacy keys.
- Non-functional: no duplicate state owner, listener leak, drag/click conflict, layout jump, or mobile obstruction.

## Architecture

Route state stays authoritative. Presentational components receive values/callbacks; browser controllers remain lifecycle owners for scroll, FAB drag, storage, audio, and wake lock.

## Related Code Files

- Modify: `src/routes/tu-tap/+page.svelte`, reader components, and only proven-gap browser controllers.
- Create/Delete: none beyond Phase 01 components.

## State Source Map

| Interaction | Legacy source | Current source to retain |
|---|---|---|
| Font `12..26`, default `15` | `tu-tap.html:3086`, `3539`–`3545` | `practice-storage.ts:68`, `+page.svelte:504`–`508`; key `tt_fs` |
| Practice background | `3087`–`3088`, `3699`–`3721` | `practice-storage.ts:69`, `99`–`102`; key `tt_practice_bg`, fallback `tt_bg` |
| Bold | `3723`–`3739` | `practice-storage.ts:70`, `102`; key `tt_practice_bold` |
| Auto-scroll | `4341`–`4420` | `practice-auto-scroll.ts`; speeds `.25/.5/1/2`, manual/hidden/bottom stop |
| Count/badge | `3566`–`3567`, `3770`–`3783` | `+page.svelte:162`, `552`–`554`; reset on start, clamp at zero |
| FAB open/drag | `3891`–`3918`, `3937`–`3943`, `3956`–`4060` | `panelOpen`, `practice-fab-controller.ts`, key `ttr_fab_pos` |
| Mõ/music | `3785`–`3852` | `practice-audio.ts`, confirmation/chooser state in `+page.svelte` |
| Start/exit | `3555`–`3591`, `3754`–`3768` | confirmation, wake lock, cleanup in `+page.svelte:391`–`431` |

## Implementation Steps

1. Keep `startPractice()` reset-to-zero, panel-open, chapter load, history guard, wake lock, and toast order.
2. Toolbar callbacks update live content without layout jump and persist through `getPracticeStorage()`.
3. Bold affects all rendered descendants exactly as legacy; active visual and `aria-pressed` derive from the same state.
4. Background changes recolor the full paper viewport, title, content, toolbar-compatible controls, and FAB contrast; dark mode remains token-compatible.
5. Auto-scroll button alternates `⬇️ Cuộn` / `⏸️ Dừng`; speed changes during an active run without restarting it. Stop on wheel/touch outside controls, page hidden, bottom, exit, and component destroy.
6. Badge announces `🙏 Đang tu tập` at zero and `Đã tụng N biến 🙏` after count changes; use tabular numerals to avoid width jitter.
7. FAB toggle only expands/collapses tools. Minus clamps zero; plus is primary 58px target. Mõ/music preserve dialogs, active dots, stop/cleanup, and audio feedback.
8. Drag excludes toolbar/panel controls, clamps/snaps to viewport, persists, restores after resize, and does not convert a drag into a click.
9. Chapter prev/next remains after content; title changes to chapter title, next chapter preloads silently, and auto-scroll is stopped before a chapter jump if a test proves legacy/current ambiguity unsafe.

## Accessibility / Mobile

- Back, toolbar, select, FAB, counter, and audio controls have explicit Vietnamese labels and visible focus.
- Keep toolbar one line with native horizontal scrolling; hints must not block pointer events and must reflect left/right scroll position.
- At `320/375px`, header title uses `min-width:0` + ellipsis; badge/back never shrink below usable targets.
- Ensure fixed mobile bottom nav and persistent mini-player do not cover the FAB or final content; use existing shell offsets rather than a second navigation layer.
- Pulse/reveal/snap transitions are disabled under `prefers-reduced-motion`.

## Success Criteria

- [ ] Reload restores font/background/bold/FAB position; count still resets per new session.
- [ ] All four speed choices and both audio flows work with the new visible anatomy.
- [ ] Cancel/confirm exit behavior, chapter preload, wake lock, and no-auto-log contract stay unchanged.

## Risk Assessment

- Shared fixed chrome may cover controls; verify with bottom nav and mini-player active.
- Do not alter storage keys or audio/scroll cleanup order while moving markup.

## Unresolved Questions

None.
