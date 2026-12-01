---
title: Self-hosted web fonts
status: completed
priority: P1
effort: small
branch: main
tags: [sveltekit, fonts, performance]
created: 2026-08-06
completed: 2026-08-06
---

# Self-hosted web fonts

## Goal

Bundle the exact Be Vietnam Pro and Lora variants used by the SvelteKit application and serve them from `quangtu.vn` instead of Google Fonts.

## Steps

1. Add OFL-licensed Fontsource packages for Be Vietnam Pro and Lora.
2. Import only Be Vietnam Pro 300/400/500/600 and Lora 400/600/400 italic in the root layout.
3. Remove Google Fonts stylesheet and preconnect tags.
4. Verify typecheck, build output, font asset coverage and absence of external font URLs.

## Acceptance criteria

- No SvelteKit HTML or production bundle references `fonts.googleapis.com` or `fonts.gstatic.com`.
- Existing family names, weights, styles and `font-display: swap` behavior remain unchanged.
- Built font files are emitted as same-origin WOFF2 assets with content hashes.
- No UI, API, database, authentication or routing behavior changes.

## Validation

- `npm run check:sveltekit` — passed, 0 errors and 0 warnings.
- `npm run test:parity` — passed, 13/13.
- `npm run build:sveltekit` — passed; 14 content-hashed WOFF2 variants emitted.
- Focused desktop font/layout E2E — passed, 2/2.
- PWA suite — passed, 15/15.
- Deployment suite — passed, 14/14.
- Production output scan and local browser request capture — no Google Fonts URLs; only same-origin WOFF2 requests.
