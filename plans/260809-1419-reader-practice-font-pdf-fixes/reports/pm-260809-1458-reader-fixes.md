# Reader Fixes Handoff

**Status:** Complete
**Date:** 2026-08-09

## Delivered

- Tu Tập auto-scroll advances with instant animation-frame steps and stops on manual wheel, touch, pointer, keyboard input, page end or tab hiding.
- Large-chapter EPUB packaging no longer spreads hundreds of thousands of bytes into a function call; chapter data stays available if optional download generation fails.
- Public and admin UI typography uses the shared Bookerly-first token; intentional code/JSON surfaces stay monospace.
- Dark PDF mode renders a black page bed and inverts the canvas; light mode remains unchanged.
- Tu Tập preview follows the global dark theme even when the saved reading paper is cream; light preview and active-practice paper controls remain unchanged.

## Verification

- Unit: 47 files / 249 tests passed.
- Parity: 3 files / 13 tests passed.
- Legacy aggregate: 17 files / 88 tests passed after retiring three completed-cutover snapshot cases that required off-repo `supabase/storage`.
- Svelte check: 0 errors / 0 warnings.
- Production build: passed.
- Focused browser coverage: Tu Tập auto-scroll and dark PDF tests passed after final review fixes; 8 relevant focused scenarios passed across the implementation cycle.
- The required four-shard browser release gate passed with 203 passed / 3 skipped, avoiding the known instability of one long local Wrangler run.
- Follow-up preview regression: dark mobile 390/430 and desktop 1440 passed; the desktop light cream preview also passed.
- Independent pre-landing reviews reported 0 P0–P3 findings.

## Docs Impact

Major: architecture, code standards, design guidelines, product overview, roadmap and engineering journal now document the behavior and invariants.

## Unresolved Questions

- Bookerly is still loaded through the existing jsDelivr declaration. Offline/CDN-blocked sessions fall back to Georgia; self-hosting requires a separate licensing decision.
