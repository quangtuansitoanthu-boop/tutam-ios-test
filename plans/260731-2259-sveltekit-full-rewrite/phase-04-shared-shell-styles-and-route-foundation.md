---
phase: 4
title: "Shared shell, styles and route foundation"
status: completed
priority: P1
dependencies: [1, 3]
---

# Phase 4: Shared shell, styles and route foundation

## Overview

Xây layout, theme, session, navigation, homepage library, guide, lunar calendar, presence và shared browser services với visual parity.

## Requirements

- Giữ palette, typography, spacing, desktop/mobile nav, dark mode và 768px behavior.
- Public shell có SEO/OG/JSON-LD/PWA metadata và session không hydration flash.
- Presence heartbeat trên mọi route; chip chỉ homepage, lỗi/disabled ẩn.
- Preserve current homepage visibility for Kinh Phật/Nghi thức exactly; Tu Tập keeps its current catalog behavior.
- Use `src/routes/+layout.svelte` as the master layout for navigation, theme, session, footer, presence lifecycle and shared modals.

## Architecture

Master `+layout.svelte` composes shared shell once and exposes typed layout data/context. SSR loads public catalog and typed `PageSessionDTO`; client stores chỉ giữ UI state. Session-bearing HTML/data is `private, no-store`; offline uses an auth-neutral shell. Nested routes render content slots and may add nested layouts only for route-specific composition without re-owning shell/session/theme/presence.

## File Inventory

| Action | Path | Purpose / test impact |
|---|---|---|
| Create | `src/routes/+layout.{server.ts,svelte}`, `src/routes/+page.{server.ts,svelte}` | shell/home |
| Create | `src/routes/huong-dan/+page.svelte` | guide route |
| Create | `src/lib/components/{layout,auth,library,presence,lunar}/*` | shared UI |
| Create | `src/lib/stores/{session,theme}.svelte.ts` | session/theme state |
| Create | `src/lib/browser/{presence,notifications}.ts` | lifecycle-only services |
| Create | `src/lib/styles/{tokens,global,library}.css` | visual contract |
| Create | `tests/component/shell/*`, `tests/e2e/library.spec.ts` | UI parity |

## Function / Interface Checklist

- [ ] Session source of truth is server cookie; sessionStorage mirror is compatibility only.
- [ ] No route duplicates master navigation, footer, theme, auth modal, presence heartbeat or shared overlay roots.
- [ ] Rendered HTML/`__data` never contains raw-token/secret sentinels; logout/user-A→offline→user-B cannot reveal cached session data.
- [ ] Theme reads/writes `tutam_dark_mode` without SSR mismatch.
- [ ] Presence uses `quangtu_presence_visitor_v1`, visibility/pageshow/pagehide and server interval.
- [ ] Search/section/tag/featured/top-view sorting matches legacy.
- [ ] Lunar dates use Vietnam timezone and notification once/day keys.
- [ ] Modal/nav/focus/touch targets meet keyboard and reduced-motion requirements.

## Dependency Map

Phase 3 session/API → shared layout/stores → feature routes 5–7. Phase 8 owns final SW registration, not this phase.

## Implementation Steps

1. Write component/e2e assertions from current DOM behavior, screenshots and current category visibility.
2. Implement the master layout, design tokens, global responsive shell and accessible navigation.
3. Implement session/auth modals, profile/logout and download login prompt shell.
4. Implement catalog SSR/load, cache/update/retry, filters, sidebar/share and presence.
5. Port guide and lunar/notification UI; add legacy route aliases.

## Test Scenario Matrix

| Priority | Scenario | Gate |
|---|---|---|
| Critical | role/session hydration | no auth flash or privilege trust |
| Critical | shared device logout/offline/user switch | no cached PII/CSRF/session leak |
| High | catalog fresh/cache/error/update | parity |
| High | search/category/tag/featured | parity fixture |
| High | 390/430/1440 light/dark | visual threshold |
| Medium | keyboard/focus/reduced motion | WCAG smoke |

## Todo

- [ ] Shell/theme/session/nav implemented.
- [ ] Homepage and guide parity complete.
- [ ] Presence/lunar/notification lifecycles tested.
- [ ] Current homepage visibility is frozen by fixtures and catalog tests.
- [ ] Master layout renders exactly one shared shell across all routes.

## Success Criteria

- Public routes render meaningful SSR HTML and hydrate without drift.
- Shared shell matches approved visual baseline on mobile/desktop.
- No client-trusted role authorizes an action.

## Risk Assessment / Regression Gate

- Giant legacy CSS can hide specificity regressions; use route screenshots and computed-style assertions.
- Gate: component tests, e2e role/catalog flows, visual diffs, Svelte check/build.

## Next Steps

- Phase 5–7 rebuild feature domains on this shell.
