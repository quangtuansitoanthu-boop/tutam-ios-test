---
title: Reader, Practice, Font And PDF Fixes
status: completed
priority: P1
effort: medium
branch: worktree/fix-reader-practice-font-pdf
tags: [reader, practice, typography, pdf]
created: 2026-08-09
---

# Reader, Practice, Font And PDF Fixes

## Overview

Fix four production regressions/requests: Tu Tập auto-scroll, large ebook loading, app-wide Bookerly typography, and dark PDF paper rendering.

## Phases

| Phase | Status | Scope |
|---|---|---|
| Scout and diagnose | Complete | Architecture, live public content shape, reproduction and blast radius |
| Implement | Complete | Scroll behavior, EPUB ZIP assembly, typography tokens/usages, PDF and Tu Tập preview dark CSS |
| Verify | Complete | 88 legacy tests, production core gate, 203 release E2E passes, 3 dark-preview baselines, Svelte check and build |
| Review and docs | Complete | Independent review, evergreen docs, journal and handoff report |

## Dependencies

- SvelteKit reader and practice browser controllers
- Same-origin public article/chapter APIs
- Existing Bookerly `@font-face`
- Self-hosted PDF.js 6.2.108

## Acceptance Criteria

- Tu Tập scroll advances continuously despite global smooth scrolling and still stops on manual input/end.
- EPUB generation succeeds for a chapter at least as large as the 347,123-character production chapter in “BÁO ỨNG HIỆN ĐỜI - Tập 8”.
- User-facing app typography requests Bookerly while code/monospace surfaces remain intentionally monospace; offline/CDN-blocked sessions use the documented Georgia fallback.
- Dark mode inverts PDF canvases to dark paper and themes surrounding PDF surfaces without affecting light mode.
- Dark global theme overrides saved light paper in the Tu Tập preview without changing light-mode or active-practice background choices.
- Focused tests, Svelte check and build pass.

## Unresolved Questions

- Bookerly distribution licensing remains outside this change; implementation reuses the pre-existing jsDelivr-hosted font declaration and documents the Georgia fallback.
