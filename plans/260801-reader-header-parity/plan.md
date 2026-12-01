---
title: "Reader header production parity"
status: completed
date: 2026-08-01
---

# Reader header production parity

## Goal

Restore the SvelteKit text/EPUB reader header to live `quangtu.vn` visual and functional parity. Production markup, computed styles, and the supplied screenshot are the source of truth; keep the master layout, Svelte 5 state ownership, API contracts, and download gate unchanged.

## Verified gaps

| Area | Production contract | Rewrite gap / required change |
|---|---|---|
| Top anatomy | Back row `43px`; toolbar renders `78px` (`min-height:68px`, `10px 14px`, `10px` gap) | Preserve current geometry exactly; no merged or sticky replacement header. |
| Bold | `36×36px`, radius `8px`; button Georgia `18px/900`, inner `B` Georgia `20px/900` | Current shared square style is radius `10px`, inherited UI font, inner `B` `13px`; add a dedicated bold class. |
| EPUB | `Tải về` group appears only for a non-PDF multi-chapter book; guest still sees `EPUB` and opens shared login | Keep the existing conditional `hasTableOfContents` gate; do not show EPUB for ordinary text or PDF and do not add a visible lock. |
| TTS | `Nghe` → `Đang tải…` → `Dừng`; second click cancels; natural completion/error resets to `Nghe` | Current callback starts a new utterance each click and exposes no loading/playing state. Add explicit idle/loading/playing state and lifecycle cleanup. |
| Mobile overflow | At `≤768px`, 32px left/right gradient arrows overlay a horizontally scrollable toolbar; arrows hide at start/end; tap scrolls `150px` smoothly | Current toolbar scrolls but has no visible affordance. Add wrapper/arrows and sync on scroll, resize, and content changes. |
| Close | Desktop terminal `Đóng` group, `32×32px` circle; at `≤700px` group hidden and persistent back row is exit | Preserve this breakpoint behavior; arrows must not cover the last reachable control. |

## Responsive anatomy

- Desktop `>768px`: back row full width; toolbar `78px`; groups aligned to bottom; separators `1×18px`; flexible spacer pushes `Đóng` to far right.
- Mobile `≤768px`: back row remains; toolbar uses `8px 12px`, `12px` gaps, `9px` labels, `32px` font/bold/action targets, `30px` swatches; action text hidden; separators/spacer hidden; native horizontal scrolling retained.
- Narrow mobile `≤700px`: desktop close group hidden; both overflow arrows are keyboard-labelled buttons with effective `44×44px` hit areas even when the visible rail is `32px`.

## Implementation

1. Update `src/lib/components/reader/ReaderToolbar.svelte`: dedicated bold markup/style; scroll wrapper and arrow controls; measured scroll-state sync; TTS icon/label/pressed/busy presentation; preserve conditional `DownloadGate` and desktop close.
2. Update `src/lib/components/library/ReaderBoundary.svelte`: own TTS state, Vietnamese voice selection, cancel/restart rules, end/error cleanup, article/chapter/close cleanup; pass state into toolbar. Keep PDF on its separate toolbar.
3. Avoid `transition: all`; keep `:focus-visible`, semantic buttons, `aria-label`, `aria-pressed`, and an `aria-live="polite"` announcement for TTS state changes; honor reduced motion for smooth arrow scrolling/press feedback.
4. Update `docs/design-guidelines.md` only after implementation is verified: conditional EPUB, stateful TTS, desktop close, and mobile overflow affordance.

## Tests

- `tests/component/reader/reader-phase5.test.ts`: assert dedicated bold contract, conditional EPUB, TTS state props, arrow markup, desktop/mobile close rules.
- `tests/e2e/reader-admin-books.spec.ts`: at desktop assert back `43px`, toolbar `78px`, bold `36×36/r8/Georgia 20px`, close visible, EPUB visible only for the multi-chapter fixture, guest EPUB opens the single shared login modal.
- Add mocked `speechSynthesis` coverage: idle → loading → playing/`Dừng`; second click cancels; `onend`, `onerror`, article switch, chapter switch, Escape, and close reset to `Nghe` without orphan utterances.
- At `390×844`, `375×812`, and `320×812`: toolbar overflows without page overflow; right arrow initially visible, left hidden; each arrow moves about `150px`; terminal state flips; EPUB/auto-scroll remain reachable; close group hidden and back remains visible.
- Run focused component/E2E, then `npm run check:sveltekit` and `npm run build:sveltekit`.

## Acceptance

- Production/local overlay has no header drift beyond `±1 CSS px` at desktop.
- Bold control, EPUB visibility, TTS states, overflow arrows, and close behavior match the verified contracts above.
- Keyboard/focus/touch access works at all target widths; no hidden control, horizontal page scroll, layout shift, API change, or reader-content regression.

## Risks / rollback

- Browser TTS voice availability is asynchronous; guard duplicate `voiceschanged`/timeout completion with a request token.
- Arrow visibility depends on post-layout widths; measure after mount/update and disconnect listeners/observers on destroy.
- Rollback is limited to the two reader components, their tests, and the approved design-guideline note.

## Verification completed

- `reader-phase5.test.ts`: 19/19 passed.
- `reader-admin-books.spec.ts` desktop suite: 8/8 passed.
- `npm run check:sveltekit`: 0 errors, 0 warnings.
- `npm run build` and the Cloudflare-adapter SvelteKit build used by the E2E runtime completed successfully.
- Live local measurement: back row `43px`, toolbar `78px`, bold `36×36px` / radius `8px` / Georgia `20px 900`; EPUB and desktop close visible for the multi-chapter fixture.

Unresolved questions: none.
