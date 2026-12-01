# Homepage Search + Presence Parity Audit

## Verdict

- **Search: present and functional.** `src/routes/+page.svelte:16,22-28,51-55` binds the search input to `query` and filters title, summary, and tags using Vietnamese-aware lowercase matching. The filtered count and article grid update from the same derived collection.
- **Presence UI: present, not absent.** `src/routes/+page.svelte:20,35,55` subscribes to the shared presence stream and renders `PresenceChip` inside the search control.
- **Presence may be intentionally hidden.** `PresenceChip.svelte:13` emits no chip while `count === null`; the page explicitly passes `hidden={presenceCount === null}`. This avoids inventing `0` or another fake count.
- **Raw Vite missing-chip result is runtime state, not visual regression.** Port 4174 renders the search, but its `/api/presence` lacks the Cloudflare/D1 runtime and leaves the count unavailable. The production-like Playwright runtime returns HTTP 200 and renders a numeric `N đang xem` chip. Existing E2E coverage asserts both the 200 response and visible numeric chip (`tests/e2e/library.spec.ts:5-13`).
- **CSS already mirrors legacy production.** The Svelte declarations in `src/lib/styles/library.css:20-25` and `PresenceChip.svelte:21-44` reproduce the legacy rules in `src/styles/main.css:665-718`: dimensions, padding, border, pill radius, colors, placement, typography, dot, and pointer behavior.

## Screenshot Contract / Geometry

Source screenshot: 1176 × 106 physical pixels at `@2x` (588 × 53 CSS px crop).

| Element | Screenshot measurement | CSS contract |
|---|---:|---:|
| Search outer box | `1120 × 72 px`, origin about `(34,13)` | `560 × 36 px`; `max-width:560px`; `border:1.5px`; `border-radius:22px` |
| Search inner fill | `1114 × 66 px`, origin `(37,16)` | Confirms 1.5 CSS px border |
| Search icon | 15 × 15 CSS px box; 12px left inset | `width/height:15`; `left:12px`; vertically centered |
| Search text inset | about 36 CSS px from outer left | `padding-left:36px`; 13px desktop type |
| Presence chip | about `98 × 28 CSS px`; right edge 6px inside search | `min-height:28px`; `right:6px`; `padding:0 9px`; `gap:6px`; 1px border; pill radius |
| Chip fill | `191 × 52 physical px`, origin `(949,23)` | Interior of the ~98 × 28 CSS px chip |
| Presence dot | 7 × 7 CSS px plus 2px halo | `7px`; green token; 2px color-mix ring |
| Chip label | 11px / 700, tabular numerals | `1 đang xem` in screenshot; dynamic real count in code |

Observed screenshot colors align with the tokenized implementation: input `#FAFAF8`, border approximately `#E7E4DB`, chip fill approximately `#FAF4E7`, muted search text/icon approximately `#877C6A`, chip text approximately `#664D2F`, dot approximately `#577B5B`. Minor one-value differences from source tokens are expected rasterization/color-profile effects.

## State Flow

1. Shared layout waits for session/CSRF resolution, then starts `POST /api/presence` (`src/routes/+layout.svelte:35-56`).
2. Successful enabled payload is cached and broadcast (`src/lib/browser/presence.ts:39-52`).
3. Homepage listener immediately receives the cache or waits for the event (`presence.ts:77-81`).
4. `null`, disabled API state, or request failure hides the chip (`presence.ts:48-57`); a later successful heartbeat restores it.
5. Heartbeats pause while the document is hidden and refresh when visible (`presence.ts:40,62`). A displayed count can age while the tab is backgrounded, then is refreshed on return; this is expected heartbeat behavior, not an absent feature.

## Recommended Minimal Changes

1. **No product-code change for parity.** Current Svelte markup and CSS already match the production screenshot and legacy implementation.
2. **Do not add fallback/fake presence text or count.** Preserve `null → hidden` and only show API-backed values.
3. **Validate through the production-like Worker/Playwright runtime, not raw Vite**, whenever presence visibility is the acceptance criterion.
4. Optional test hardening only: keep the existing component assertion for hidden `null`, and the E2E assertion for HTTP 200 + numeric chip. No extra visual selector or duplicated state is needed.

## Concerns / Unresolved Questions

- No implementation blocker. Raw Vite cannot prove presence visibility without the Cloudflare/D1 API runtime.
- Screenshot crop does not expose responsive breakpoints; mobile rules remain source-derived (`42px` search height at `<=768px`, chip `30px` minimum height at `<=480px`).

Status: DONE

Summary: Search and live presence are already implemented and visually parity-matched; chip absence on raw Vite is an unavailable API state, while the production-like runtime shows a real numeric count.

Concerns/Blockers: None for product parity; use production-like runtime for presence verification.
