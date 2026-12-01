# Phase 01 — Components and layout

Status: completed

## Context

- `src/lib/components/admin/analytics/AdminAnalytics.svelte`
- `src/lib/components/admin/analytics/AnalyticsBreakdownCard.svelte`
- `src/lib/styles/admin-analytics.css`

## Work

- Extract a reusable breakdown list so static and tabbed cards share row rendering.
- Add contextual, decorative row icons with text labels kept as the accessible name.
- Add keyboard-operable tabs with selected state and tabpanel relationships.
- Replace six separate environment cards with two equal-width tabbed cards.
- Keep a visually hidden section heading so anchor navigation retains semantic structure.

## Risks

- Long Vietnamese tab labels can overflow narrow cards; allow horizontal tab scrolling only inside the tab strip.
- Unknown analytics labels must fall back to a neutral icon instead of disappearing.
