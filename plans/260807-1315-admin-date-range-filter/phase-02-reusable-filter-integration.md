---
phase: 2
title: "Reusable Filter Integration"
status: completed
priority: P1
dependencies: [1]
---

# Phase 2: Reusable Filter Integration

## Context Links

- [Plan](./plan.md)
- [Shared Range Contract](./phase-01-shared-range-contract.md)
- `/Users/chien/.codex/worktrees/3d16/tutam/docs/design-guidelines.md`

## Overview

Build a compact preset trigger/menu once, then replace analytics pills and add the same control to the dashboard header. Preserve Plausible's clarity, not its blue branding.

## Requirements

- Trigger: inline calendar SVG, current Vietnamese label, chevron; secondary warm card treatment; 44px minimum height.
- Placement: immediately left of primary `Làm mới`; timestamp remains above the grouped action row.
- Selected item: check icon + gold-light surface + accent text; never color alone.
- Native links use `?range=` for progressive enhancement and preserve unrelated query params. Dashboard analytics deep link carries current range.
- Selecting/back-forward/SSR updates `initialData`; manual and 60-second dashboard refresh request the current range; abort stale requests.

## Desktop, Mobile & Menu Behavior

- Desktop: right-aligned anchored menu below trigger, ~250px width, warm card/border/shadow, grouped preset list, above sticky analytics anchors without competing with drawer/modal layers.
- `<=700px`: timestamp spans row; filter flexes beside Refresh; menu fits `calc(100vw - 28px)`, max-height `60dvh`, scrolls internally, and uses `overscroll-behavior: contain`.
- `<=380px` or 200% zoom: allow the grouped controls to stack full-width rather than truncate labels or create horizontal scroll.
- Open by click/tap, Enter, Space, or ArrowDown; focus selected option. Arrow keys/Home/End move, Enter activates, Escape/outside closes, and focus returns to trigger. Tab exits and closes; non-modal menu does not trap focus.
- Close on selection/navigation and route/session change. Disabled/busy states remain announced and non-interactive.

## Visual & Accessibility Contract

- Reuse `--card`, `--border2`, `--gold-light`, `--admin-accent-text`, `--text`, `--text2`, existing radius/shadow, and Be Vietnam Pro.
- Use inline SVG calendar/chevron/check icons with `aria-hidden`; trigger has `aria-haspopup`, `aria-expanded`, `aria-controls`, and a full accessible name.
- Menu exposes one selected state (`aria-current` or equivalent radio semantics); visible `:focus-visible` ring; contrast WCAG 2.1 AA.
- Animate only opacity/transform for 150–180ms; disable transition under `prefers-reduced-motion`.
- Preserve admin drawer inert/focus behavior, sticky anchors, mobile bottom nav, empty/stale notices, and shell scroll.

## Related Code Files

- Create: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/shared/AdminDateRangeFilter.svelte`.
- Create: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/styles/admin-date-range-filter.css`; import from the component to avoid growing current 200+ line styles.
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/dashboard/AdminDashboard.svelte`.
- Modify: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/components/admin/analytics/AdminAnalytics.svelte`.
- Modify only for header integration hooks: `/Users/chien/.codex/worktrees/3d16/tutam/src/lib/styles/admin-dashboard.css` and `admin-analytics.css`.
- Modify after approval: `/Users/chien/.codex/worktrees/3d16/tutam/docs/design-guidelines.md` — reusable admin filter pattern.

## Implementation Steps

1. Implement component props around canonical value, disabled state, and URL generation; avoid page-specific fetch logic.
2. Add semantic trigger/menu markup, focus lifecycle, outside/Escape dismissal, and route-change cleanup.
3. Style with existing tokens and inline icons; verify light/dark themes, target sizes, z-index, zoom, and reduced motion.
4. Reshape both header action areas so filter and Refresh share a row; keep Refresh visually primary.
5. Remove analytics pill row; use the filter label for chart period copy; sync both components when `initialData` changes.
6. Keep range in analytics deep links and every refresh URL. Preserve last good data and current stale/unauthorized behavior on failure.

## Success Criteria

- [ ] One component renders on both pages with identical options and state semantics.
- [ ] The current preset is obvious visually and to assistive technology.
- [ ] Keyboard, pointer, touch, outside-click, Escape, focus restoration, and Back/Forward work.
- [ ] No clipping, layout shift, or horizontal scroll at 320/375/768/1024/1440 widths and 200% zoom.
- [ ] Date filter changes only documented date-bound values; real data/empty states stay truthful.

## Risks & Mitigations

- Stale response after rapid selection: abort in-flight refresh and let URL-loaded canonical data win.
- Popover collision with sticky anchors/drawer: use existing layer ownership and browser-test both drawer states.
- Misleading global scope: keep traffic copy/period visible; do not mutate inventory/presence/system totals.

## Unresolved Questions

None.
